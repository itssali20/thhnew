"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import type { SupportRole, SupportStatus } from "@prisma/client";
import { requireEmployee, requirePermission, hasModuleAccess, RbacError } from "@/lib/rbac/permissions";
import { notifyModule } from "@/lib/rbac/notifications";
import { logAudit } from "@/lib/rbac/audit";

export type SupportMessageDTO = {
  id: string;
  role: SupportRole;
  content: string;
  createdAt: string;
};

function customerLabel(name: string | null, email: string | null): string {
  if (name) return name;
  if (email) return email;
  return "Guest";
}

/** States where the customer is mid-conversation with the bot, not yet escalated. */
const BOT_STAGE_STATUSES: SupportStatus[] = ["NEW", "UNREAD"];
/** States where the conversation is "at rest", a customer message should wake it back up and notify. */
const RESTING_STATUSES: SupportStatus[] = ["WAITING_FOR_CUSTOMER", "RESOLVED"];

/* ──────────────────────── Customer side ──────────────────────── */

export type StartChatResult = { ok: true; conversationId: string } | { ok: false; error: string };

/**
 * Called on the customer's FIRST sent message (bot or human), so a
 * conversation, and therefore admin visibility, exists from message one,
 * not only once a human is requested.
 */
export async function startChatSession(input: {
  name?: string;
  email?: string;
  message: string;
  currentPage?: string;
  productSlug?: string;
  productName?: string;
}): Promise<StartChatResult> {
  const session = await auth();
  const name = (input.name ?? session?.user?.name ?? "").trim() || null;
  const email = (input.email ?? session?.user?.email ?? "").trim() || null;
  const text = input.message.trim().slice(0, 4000);
  if (!text) return { ok: false, error: "Empty message." };

  const conversation = await db.supportConversation.create({
    data: {
      userId: session?.user?.id ?? null,
      customerName: name,
      email,
      status: "NEW",
      currentPage: input.currentPage?.slice(0, 300) ?? null,
      productSlug: input.productSlug ?? null,
      productName: input.productName ?? null,
      lastMessageAt: new Date(),
      lastMessageFrom: "USER",
      messages: { create: [{ role: "USER", content: text }] },
    },
  });

  void notifyModule("LIVE_CHAT", {
    title: "New live chat",
    body: `${customerLabel(name, email)}: ${text.slice(0, 100)}`,
    link: `/admin/support?c=${conversation.id}`,
  });

  revalidatePath("/admin/support");
  return { ok: true, conversationId: conversation.id };
}

/** Append a bot reply once the streamed response completes, keeps the admin's transcript complete. */
export async function logBotMessage(conversationId: string, content: string): Promise<void> {
  const text = content.trim().slice(0, 4000);
  if (!text) return;
  await db.supportMessage.create({ data: { conversationId, role: "BOT", content: text } }).catch(() => {});
}

/**
 * Customer sends a message, works at any stage (bot-only, waiting, assigned).
 * Drives the status state machine and (re)notifies when a resting/new
 * conversation needs an employee's attention again.
 */
export async function sendCustomerMessage(
  conversationId: string,
  content: string
): Promise<{ ok: boolean; error?: string }> {
  const text = content.trim();
  if (!text) return { ok: false, error: "Empty message." };

  const convo = await db.supportConversation.findUnique({
    where: { id: conversationId },
    select: { id: true, status: true, customerName: true, email: true },
  });
  if (!convo) return { ok: false, error: "Conversation not found." };
  if (convo.status === "CLOSED") return { ok: false, error: "This chat has been closed." };

  await db.supportMessage.create({
    data: { conversationId, role: "USER", content: text.slice(0, 4000) },
  });

  const nextStatus: SupportStatus = BOT_STAGE_STATUSES.includes(convo.status)
    ? "UNREAD"
    : convo.status === "WAITING_FOR_REP" || convo.status === "AGENT_ASSIGNED"
      ? convo.status // already flagged/owned, message still lands, status unchanged
      : "IN_PROGRESS"; // was WAITING_FOR_CUSTOMER or RESOLVED, wakes back up

  await db.supportConversation.update({
    where: { id: conversationId },
    data: { status: nextStatus, lastMessageAt: new Date(), lastMessageFrom: "USER" },
  });

  if (RESTING_STATUSES.includes(convo.status)) {
    void notifyModule("LIVE_CHAT", {
      title: "New message from customer",
      body: `${customerLabel(convo.customerName, convo.email)}: ${text.slice(0, 100)}`,
      link: `/admin/support?c=${conversationId}`,
    });
  }

  revalidatePath("/admin/support");
  return { ok: true };
}

/**
 * Escalate to a human, the "Talk to a Representative" button, or a typed
 * request detected client-side. Creates the conversation if none exists yet
 * (e.g. the very first thing the customer does is ask for a person).
 */
export async function requestRepresentative(input: {
  conversationId?: string;
  name?: string;
  email?: string;
  transcript?: { role: "user" | "assistant"; content: string }[];
  currentPage?: string;
  productSlug?: string;
  productName?: string;
}): Promise<StartChatResult> {
  const session = await auth();
  const name = (input.name ?? session?.user?.name ?? "").trim() || null;
  const email = (input.email ?? session?.user?.email ?? "").trim() || null;

  if (!input.conversationId && (!name || !email)) {
    return { ok: false, error: "Please enter your name and email so we can reach you." };
  }

  let conversationId = input.conversationId;

  if (!conversationId) {
    const history = (input.transcript ?? [])
      .filter((t) => t.content?.trim())
      .slice(-20)
      .map((t) => ({
        role: (t.role === "assistant" ? "BOT" : "USER") as SupportRole,
        content: t.content.slice(0, 4000),
      }));

    const conversation = await db.supportConversation.create({
      data: {
        userId: session?.user?.id ?? null,
        customerName: name,
        email,
        status: "WAITING_FOR_REP",
        requestedRepAt: new Date(),
        currentPage: input.currentPage?.slice(0, 300) ?? null,
        productSlug: input.productSlug ?? null,
        productName: input.productName ?? null,
        lastMessageAt: new Date(),
        lastMessageFrom: "SYSTEM",
        messages: {
          create: [...history, { role: "SYSTEM", content: `${customerLabel(name, email)} requested to speak with a representative.` }],
        },
      },
    });
    conversationId = conversation.id;
  } else {
    const existing = await db.supportConversation.findUnique({ where: { id: conversationId } });
    if (!existing) return { ok: false, error: "Conversation not found." };
    await db.supportConversation.update({
      where: { id: conversationId },
      data: {
        status: "WAITING_FOR_REP",
        requestedRepAt: new Date(),
        lastMessageAt: new Date(),
        lastMessageFrom: "SYSTEM",
        messages: {
          create: { role: "SYSTEM", content: `${customerLabel(existing.customerName, existing.email)} requested to speak with a representative.` },
        },
      },
    });
  }

  void notifyModule("LIVE_CHAT", {
    title: "Customer is requesting a live representative",
    body: customerLabel(name, email),
    link: `/admin/support?c=${conversationId}`,
    priority: "HIGH",
  });

  revalidatePath("/admin/support");
  return { ok: true, conversationId };
}

/** Poll new messages + status for a conversation (customer widget). */
export async function pollSupportMessages(
  conversationId: string,
  afterId?: string
): Promise<{ status: string; assignedEmployeeName: string | null; messages: SupportMessageDTO[] } | null> {
  const convo = await db.supportConversation.findUnique({
    where: { id: conversationId },
    select: { status: true, assignedEmployee: { select: { user: { select: { name: true } } } } },
  });
  if (!convo) return null;

  const assignedEmployeeName = convo.assignedEmployee?.user.name ?? null;

  if (afterId) {
    const anchor = await db.supportMessage.findUnique({ where: { id: afterId }, select: { createdAt: true } });
    if (anchor) {
      const newer = await db.supportMessage.findMany({
        where: { conversationId, createdAt: { gt: anchor.createdAt } },
        orderBy: { createdAt: "asc" },
      });
      return {
        status: convo.status,
        assignedEmployeeName,
        messages: newer.map((m) => ({ id: m.id, role: m.role, content: m.content, createdAt: m.createdAt.toISOString() })),
      };
    }
  }

  const all = await db.supportMessage.findMany({ where: { conversationId }, orderBy: { createdAt: "asc" } });
  return {
    status: convo.status,
    assignedEmployeeName,
    messages: all.map((m) => ({ id: m.id, role: m.role, content: m.content, createdAt: m.createdAt.toISOString() })),
  };
}

/* ──────────────────────── Agent side ──────────────────────── */

export type ConversationSummary = {
  id: string;
  customerName: string | null;
  email: string | null;
  isGuest: boolean;
  status: string;
  lastMessageAt: string;
  lastMessageFrom: string | null;
  preview: string;
  unread: boolean;
  currentPage: string | null;
  productName: string | null;
  orderNumber: string | null;
  requestedRepAt: string | null;
  assignedEmployeeId: string | null;
  assignedEmployeeName: string | null;
};

function isUnread(agentReadAt: Date | null, lastMessageAt: Date, lastMessageFrom: SupportRole | null): boolean {
  if (lastMessageFrom === "AGENT") return false; // we sent the last message, nothing new to read
  if (!agentReadAt) return true;
  return agentReadAt < lastMessageAt;
}

/** List conversations for the admin console. Optionally filter by status. */
export async function listSupportConversations(statusFilter?: SupportStatus): Promise<ConversationSummary[]> {
  await requirePermission("LIVE_CHAT", "VIEW");
  const rows = await db.supportConversation.findMany({
    where: statusFilter ? { status: statusFilter } : undefined,
    orderBy: [{ lastMessageAt: "desc" }],
    take: 150,
    include: {
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
      assignedEmployee: { select: { id: true, user: { select: { name: true, email: true } } } },
    },
  });
  return rows.map((c) => ({
    id: c.id,
    customerName: c.customerName,
    email: c.email,
    isGuest: !c.userId,
    status: c.status,
    lastMessageAt: c.lastMessageAt.toISOString(),
    lastMessageFrom: c.lastMessageFrom,
    preview: c.messages[0]?.content.slice(0, 80) ?? "",
    unread: isUnread(c.agentReadAt, c.lastMessageAt, c.lastMessageFrom),
    currentPage: c.currentPage,
    productName: c.productName,
    orderNumber: c.orderNumber,
    requestedRepAt: c.requestedRepAt?.toISOString() ?? null,
    assignedEmployeeId: c.assignedEmployeeId,
    assignedEmployeeName: c.assignedEmployee?.user.name ?? c.assignedEmployee?.user.email ?? null,
  }));
}

/** Lightweight unread-conversation count for the sidebar badge. Never throws, returns 0 if unauthorized. */
export async function getUnreadConversationCount(): Promise<number> {
  const ctx = await requireEmployee().catch(() => null);
  if (!ctx || !hasModuleAccess(ctx, "LIVE_CHAT")) return 0;

  const rows = await db.supportConversation.findMany({
    where: { status: { not: "CLOSED" } },
    select: { agentReadAt: true, lastMessageAt: true, lastMessageFrom: true },
  });
  return rows.filter((c) => isUnread(c.agentReadAt, c.lastMessageAt, c.lastMessageFrom)).length;
}

/** Full message thread for one conversation (agent view). Opening it is the ONLY thing that marks it read. */
export async function getSupportConversation(conversationId: string): Promise<
  | {
      id: string;
      customerName: string | null;
      email: string | null;
      status: string;
      currentPage: string | null;
      productName: string | null;
      orderNumber: string | null;
      assignedEmployeeId: string | null;
      assignedEmployeeName: string | null;
      messages: SupportMessageDTO[];
    }
  | null
> {
  await requirePermission("LIVE_CHAT", "VIEW");
  const convo = await db.supportConversation.findUnique({
    where: { id: conversationId },
    include: {
      messages: { orderBy: { createdAt: "asc" } },
      assignedEmployee: { select: { id: true, user: { select: { name: true, email: true } } } },
    },
  });
  if (!convo) return null;

  // Mark read, the single place this happens, exactly once per open.
  await db.supportConversation.update({ where: { id: conversationId }, data: { agentReadAt: new Date() } });

  return {
    id: convo.id,
    customerName: convo.customerName,
    email: convo.email,
    status: convo.status,
    currentPage: convo.currentPage,
    productName: convo.productName,
    orderNumber: convo.orderNumber,
    assignedEmployeeId: convo.assignedEmployeeId,
    assignedEmployeeName: convo.assignedEmployee?.user.name ?? convo.assignedEmployee?.user.email ?? null,
    messages: convo.messages.map((m) => ({ id: m.id, role: m.role, content: m.content, createdAt: m.createdAt.toISOString() })),
  };
}

/** "Accept Chat", assigns the conversation to the current employee. */
export async function acceptChat(conversationId: string): Promise<{ ok: boolean; error?: string }> {
  let ctx;
  try {
    ctx = await requirePermission("LIVE_CHAT", "ASSIGN");
  } catch (err) {
    return { ok: false, error: err instanceof RbacError ? err.message : "Unauthorized" };
  }
  if (!ctx.employeeId) return { ok: false, error: "Set up your employee profile first." };

  const convo = await db.supportConversation.findUnique({ where: { id: conversationId } });
  if (!convo) return { ok: false, error: "Conversation not found." };
  if (convo.assignedEmployeeId) return { ok: false, error: "This chat has already been accepted." };

  const employee = await db.employee.findUnique({ where: { id: ctx.employeeId }, include: { user: { select: { name: true } } } });
  const agentName = employee?.user.name?.split(" ")[0];

  await db.supportConversation.update({
    where: { id: conversationId },
    data: {
      assignedEmployeeId: ctx.employeeId,
      assignedAt: new Date(),
      status: "AGENT_ASSIGNED",
      agentReadAt: new Date(),
      messages: {
        create: {
          role: "SYSTEM",
          content: agentName
            ? `A THH Living representative (${agentName}) has joined the conversation.`
            : "A THH Living representative has joined the conversation.",
        },
      },
    },
  });

  await logAudit(ctx, { action: "Live chat accepted", module: "LIVE_CHAT", recordId: conversationId });
  revalidatePath("/admin/support");
  return { ok: true };
}

/** Agent replies, appends the message and flips to WAITING_FOR_CUSTOMER (we're waiting on them now). */
export async function sendAgentMessage(conversationId: string, content: string): Promise<{ ok: boolean; error?: string }> {
  const text = content.trim();
  if (!text) return { ok: false, error: "Empty message." };
  try {
    await requirePermission("LIVE_CHAT", "EDIT");
  } catch (err) {
    return { ok: false, error: err instanceof RbacError ? err.message : "Unauthorized" };
  }

  const convo = await db.supportConversation.findUnique({ where: { id: conversationId }, select: { id: true } });
  if (!convo) return { ok: false, error: "Conversation not found." };

  await db.supportMessage.create({ data: { conversationId, role: "AGENT", content: text.slice(0, 4000) } });
  await db.supportConversation.update({
    where: { id: conversationId },
    data: { status: "WAITING_FOR_CUSTOMER", lastMessageAt: new Date(), lastMessageFrom: "AGENT", agentReadAt: new Date() },
  });

  revalidatePath("/admin/support");
  return { ok: true };
}

/** Mark resolved, reopens automatically to IN_PROGRESS if the customer messages again. */
export async function resolveConversation(conversationId: string): Promise<{ ok: boolean; error?: string }> {
  let ctx;
  try {
    ctx = await requirePermission("LIVE_CHAT", "CHANGE_STATUS");
  } catch (err) {
    return { ok: false, error: err instanceof RbacError ? err.message : "Unauthorized" };
  }
  await db.supportConversation.update({ where: { id: conversationId }, data: { status: "RESOLVED" } });
  await logAudit(ctx, { action: "Live chat resolved", module: "LIVE_CHAT", recordId: conversationId });
  revalidatePath("/admin/support");
  return { ok: true };
}

/** Close a conversation, terminal, the customer can no longer send messages. */
export async function closeSupportConversation(conversationId: string): Promise<{ ok: boolean; error?: string }> {
  let ctx;
  try {
    ctx = await requirePermission("LIVE_CHAT", "CHANGE_STATUS");
  } catch (err) {
    return { ok: false, error: err instanceof RbacError ? err.message : "Unauthorized" };
  }
  await db.supportConversation.update({ where: { id: conversationId }, data: { status: "CLOSED" } });
  await logAudit(ctx, { action: "Live chat closed", module: "LIVE_CHAT", recordId: conversationId });
  revalidatePath("/admin/support");
  return { ok: true };
}
