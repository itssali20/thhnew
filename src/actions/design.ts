"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { addToCart } from "@/actions/cart";
import { storeUpload } from "@/lib/upload";
import { analyzeSpace } from "@/lib/design/analyzer";
import { recommendProducts } from "@/lib/design/recommender";
import { renderWithAI } from "@/lib/design/ai-render";
import { buildBudgetTiers, type BudgetTier } from "@/lib/design/budget";
import { DESIGN_DIRECTIONS } from "@/lib/design/constants";
import {
  answerQuestion,
  type AssistantReply,
  type ChatMessage,
} from "@/lib/design/assistant";

async function getUserId(): Promise<string | null> {
  const session = await auth();
  return session?.user?.id ?? null;
}

export type PhotoInput = { url: string; angle: string | null };

export type GenerateInput = {
  spaceType: string | null;
  photos: PhotoInput[];
  projectType: string | null;
  propertyType: string | null;
  projectSize: string | null;
  budgetRange: string | null;
  style: string | null;
  goals: string[];
};

export type GenerateResult =
  | {
      ok: true;
      projectId: string;
      analysis: Awaited<ReturnType<typeof analyzeSpace>>;
      designOptions: typeof DESIGN_DIRECTIONS;
      tiers: BudgetTier[];
    }
  | { ok: false; error: string };

/** Upload a single design photo, returning its stored URL. */
export async function uploadDesignPhoto(
  formData: FormData
): Promise<{ ok: boolean; url?: string; angle?: string | null; error?: string }> {
  const file = formData.get("file");
  const angle = (formData.get("angle") as string) || null;
  if (!(file instanceof File)) return { ok: false, error: "No file provided." };

  const res = await storeUpload(file, `dz-${Date.now()}`);
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, url: res.url, angle };
}

/**
 * The core engine (Steps 5 to 9): analyze the space, recommend products with
 * quantities, and build Good/Better/Best budgets. Persists a DesignProject.
 *
 * Requires a signed-in customer. The wizard's UI already gates the "Generate"
 * button behind sign-in/registration (both to capture every visitor as a
 * lead and so every AI render is tied to a real account), this is the
 * server-side backstop, the action itself must refuse a guest request too,
 * not just rely on the client never sending one.
 */
export async function generateDesign(input: GenerateInput): Promise<GenerateResult> {
  if (!input.spaceType) return { ok: false, error: "Select a space type." };

  const userId = await getUserId();
  if (!userId) {
    return { ok: false, error: "Sign in or create an account to generate your design." };
  }

  const analysis = await analyzeSpace({
    spaceType: input.spaceType,
    style: input.style,
    goals: input.goals,
    projectSize: input.projectSize,
    photoUrls: input.photos.map((p) => p.url),
  });

  const needs = await recommendProducts(analysis, {
    projectSize: input.projectSize,
    style: input.style,
    goals: input.goals,
  });

  if (needs.length === 0) {
    return {
      ok: false,
      error: "No matching products are available for this space yet.",
    };
  }

  const tiers = buildBudgetTiers(needs);
  const recommendations = tiers.find((t) => t.key === "better")?.lines ?? [];

  const project = await db.designProject.create({
    data: {
      userId,
      status: "ANALYZED",
      spaceType: input.spaceType,
      projectType: input.projectType,
      propertyType: input.propertyType,
      projectSize: input.projectSize,
      budgetRange: input.budgetRange,
      style: input.style,
      goals: input.goals,
      selectedTier: "better",
      analysis: analysis as object,
      designOptions: DESIGN_DIRECTIONS as unknown as object,
      recommendations: recommendations as unknown as object,
      budgetTiers: tiers as unknown as object,
      photos: {
        create: input.photos.map((p) => ({ url: p.url, angle: p.angle })),
      },
    },
  });

  return { ok: true, projectId: project.id, analysis, designOptions: DESIGN_DIRECTIONS, tiers };
}

/** Step 10, add an entire budget tier to the cart. */
export async function addDesignToCart(
  projectId: string,
  tierKey: string
): Promise<{ ok?: boolean; error?: string; count?: number }> {
  const project = await db.designProject.findUnique({
    where: { id: projectId },
    select: { budgetTiers: true },
  });
  if (!project?.budgetTiers) return { error: "Design not found." };

  const tiers = project.budgetTiers as unknown as BudgetTier[];
  const tier = tiers.find((t) => t.key === tierKey) ?? tiers.find((t) => t.key === "better");
  if (!tier) return { error: "Budget option not found." };

  let count = 0;
  for (const line of tier.lines) {
    const res = await addToCart(line.slug, line.finish ?? undefined, line.quantity);
    if (res.ok) count += line.quantity;
  }

  await db.designProject.update({
    where: { id: projectId },
    data: { status: "CONVERTED", selectedTier: tierKey },
  });

  revalidatePath("/cart");
  return { ok: true, count };
}

/** Step 11, save the project to the customer's account. */
export async function saveDesign(
  projectId: string
): Promise<{ ok?: boolean; needsAuth?: boolean; error?: string }> {
  const userId = await getUserId();
  if (!userId) return { needsAuth: true };

  await db.designProject.update({
    where: { id: projectId },
    data: { userId, status: "SAVED" },
  });

  revalidatePath("/account/designs");
  return { ok: true };
}

export type RenderResult = { imageUrl: string | null; source: "ai" | "simulated" };

/**
 * Phase 2, render a design direction onto the customer's photo with a real
 * image model (OpenAI gpt-image-1). Each direction is generated at most once
 * per project and cached on `DesignProject.renders`, so re-opening a design or
 * toggling back to a direction is instant and free. With no `OPENAI_API_KEY`
 * (or on any failure) we return null and the client falls back to the live CSS
 * night-lighting simulation (see render-specs.ts), the flow never breaks.
 */
export async function renderDesignPhoto(
  projectId: string,
  photoUrl: string | null,
  directionKey: string
): Promise<RenderResult> {
  if (!photoUrl || !process.env.OPENAI_API_KEY) {
    return { imageUrl: null, source: "simulated" };
  }

  // Cache hit? (generated once per direction, per project)
  const project = await db.designProject.findUnique({
    where: { id: projectId },
    select: { renders: true },
  });
  const cache = (project?.renders as Record<string, string> | null) ?? {};
  if (cache[directionKey]) {
    return { imageUrl: cache[directionKey], source: "ai" };
  }

  const url = await renderWithAI(photoUrl, directionKey);
  if (!url) return { imageUrl: null, source: "simulated" };

  await db.designProject.update({
    where: { id: projectId },
    data: { renders: { ...cache, [directionKey]: url } },
  });

  return { imageUrl: url, source: "ai" };
}

/** Step 17, AI Sales Assistant. Routes to the engine (rules today, AI-ready). */
export async function askAssistant(
  message: string,
  history: ChatMessage[] = []
): Promise<AssistantReply> {
  const trimmed = message.slice(0, 500);
  return answerQuestion(trimmed, history.slice(-8));
}

const LIKES_COOKIE = "dz_likes";

async function readLikedIds(): Promise<string[]> {
  const jar = await cookies();
  const raw = jar.get(LIKES_COOKIE)?.value;
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as string[]) : [];
  } catch {
    return [];
  }
}

/**
 * Step 15, like / unlike a published design. Deduped per browser via a cookie
 * so a visitor can only contribute one like to a given project.
 */
export async function toggleLike(
  projectId: string
): Promise<{ liked: boolean; likes: number }> {
  const liked = await readLikedIds();
  const already = liked.includes(projectId);

  const project = await db.designProject.update({
    where: { id: projectId },
    data: { likes: { increment: already ? -1 : 1 } },
    select: { likes: true },
  });

  const next = already
    ? liked.filter((id) => id !== projectId)
    : [...liked, projectId];

  const jar = await cookies();
  jar.set(LIKES_COOKIE, JSON.stringify(next), {
    httpOnly: false,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
  });

  const likes = Math.max(0, project.likes);
  revalidatePath("/design/gallery");
  return { liked: !already, likes };
}

/** Server-side helper: which of these projects has the current browser liked. */
export async function getLikedSet(ids: string[]): Promise<Record<string, boolean>> {
  const liked = await readLikedIds();
  const set: Record<string, boolean> = {};
  for (const id of ids) set[id] = liked.includes(id);
  return set;
}

/** Step 16, capture a lead (CRM) for a design, even from guests. */
export async function captureDesignLead(
  projectId: string,
  lead: { name: string; email: string; phone: string }
): Promise<{ ok?: boolean; error?: string }> {
  if (!lead.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email)) {
    return { error: "Enter a valid email address." };
  }

  await db.designProject.update({
    where: { id: projectId },
    data: {
      leadName: lead.name || null,
      leadEmail: lead.email,
      leadPhone: lead.phone || null,
    },
  });

  return { ok: true };
}
