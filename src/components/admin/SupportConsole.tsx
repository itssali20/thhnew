"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  listSupportConversations,
  getSupportConversation,
  sendAgentMessage,
  acceptChat,
  resolveConversation,
  closeSupportConversation,
  type ConversationSummary,
  type SupportMessageDTO,
} from "@/actions/support";

const STATUS_META: Record<string, { label: string; badge: string; dot: string }> = {
  NEW: { label: "New", badge: "bg-blue-50 text-blue-700", dot: "bg-blue-500" },
  UNREAD: { label: "Unread", badge: "bg-amber-100 text-amber-800", dot: "bg-amber-500" },
  WAITING_FOR_REP: { label: "Waiting for Rep", badge: "bg-red-600 text-white", dot: "bg-white" },
  AGENT_ASSIGNED: { label: "Agent Assigned", badge: "bg-indigo-50 text-indigo-700", dot: "bg-indigo-500" },
  IN_PROGRESS: { label: "In Progress", badge: "bg-blue-50 text-blue-700", dot: "bg-blue-500" },
  WAITING_FOR_CUSTOMER: { label: "Waiting for Customer", badge: "bg-stone-100 text-stone-600", dot: "bg-stone-400" },
  RESOLVED: { label: "Resolved", badge: "bg-emerald-50 text-emerald-700", dot: "bg-emerald-500" },
  CLOSED: { label: "Closed", badge: "bg-stone-100 text-stone-500", dot: "bg-stone-300" },
};

const STATUS_FILTERS = [
  { value: "", label: "All" },
  { value: "WAITING_FOR_REP", label: "Waiting for Rep" },
  { value: "NEW", label: "New" },
  { value: "UNREAD", label: "Unread" },
  { value: "AGENT_ASSIGNED", label: "Agent Assigned" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "WAITING_FOR_CUSTOMER", label: "Waiting for Customer" },
  { value: "RESOLVED", label: "Resolved" },
  { value: "CLOSED", label: "Closed" },
];

const SOUND_KEY = "thh-admin-chat-sound";

function fmtTime(iso: string) {
  return new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

/** A short two-tone chime, synthesized so no audio asset needs to be hosted. */
function playChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    [880, 1320].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      const start = ctx.currentTime + i * 0.11;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.15, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  } catch {
    // Audio isn't available (e.g. autoplay policy), silently skip.
  }
}

export default function SupportConsole({
  initial,
  initialOpenId,
}: {
  initial: ConversationSummary[];
  initialOpenId?: string;
}) {
  const [list, setList] = useState<ConversationSummary[]>(initial);
  const [statusFilter, setStatusFilter] = useState("");
  const [activeId, setActiveId] = useState<string | null>(initialOpenId ?? null);
  const [thread, setThread] = useState<SupportMessageDTO[]>([]);
  const [convo, setConvo] = useState<{
    customerName: string | null;
    email: string | null;
    status: string;
    currentPage: string | null;
    productName: string | null;
    orderNumber: string | null;
    assignedEmployeeId: string | null;
    assignedEmployeeName: string | null;
  } | null>(null);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [soundOn, setSoundOn] = useState(true);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | "unsupported">("default");
  const scrollRef = useRef<HTMLDivElement>(null);
  const knownIdsRef = useRef<Set<string>>(new Set(initial.map((c) => c.id)));
  const knownWaitingRef = useRef<Set<string>>(new Set(initial.filter((c) => c.status === "WAITING_FOR_REP").map((c) => c.id)));

  useEffect(() => {
    const saved = localStorage.getItem(SOUND_KEY);
    if (saved !== null) setSoundOn(saved === "1");
    setNotifPermission(typeof Notification !== "undefined" ? Notification.permission : "unsupported");
  }, []);

  function toggleSound() {
    setSoundOn((prev) => {
      localStorage.setItem(SOUND_KEY, prev ? "0" : "1");
      return !prev;
    });
  }

  async function enableBrowserNotifications() {
    if (typeof Notification === "undefined") return;
    const perm = await Notification.requestPermission();
    setNotifPermission(perm);
  }

  // Poll the conversation list, this is the real-time layer (see engineering
  // note in the PR: fast polling rather than WebSockets/Pusher, so no new
  // paid service or infra is required).
  useEffect(() => {
    const iv = setInterval(async () => {
      const rows = await listSupportConversations(statusFilter ? (statusFilter as never) : undefined);
      setList(rows);

      // Diff against what we've already seen to raise sound/browser alerts
      // exactly once per new event, never on every poll tick.
      for (const row of rows) {
        const isNewConvo = !knownIdsRef.current.has(row.id);
        const isNewEscalation = row.status === "WAITING_FOR_REP" && !knownWaitingRef.current.has(row.id);

        if (isNewEscalation) {
          if (soundOn) playChime();
          if (Notification.permission === "granted") {
            new Notification("Customer is requesting a live representative", {
              body: row.customerName ?? row.email ?? "Guest",
              tag: `rep-${row.id}`,
            });
          }
          knownWaitingRef.current.add(row.id);
        } else if (isNewConvo || (row.unread && activeId !== row.id)) {
          if (isNewConvo && soundOn) playChime();
          if (isNewConvo && Notification.permission === "granted" && document.hidden) {
            new Notification("New live chat", { body: row.customerName ?? row.email ?? "Guest", tag: `new-${row.id}` });
          }
        }
        knownIdsRef.current.add(row.id);
      }
    }, 4000);
    return () => clearInterval(iv);
  }, [statusFilter, activeId, soundOn]);

  // Poll the open conversation's thread.
  useEffect(() => {
    if (!activeId) return;
    let active = true;
    async function load() {
      const c = await getSupportConversation(activeId!);
      if (!active || !c) return;
      setThread(c.messages);
      setConvo({
        customerName: c.customerName,
        email: c.email,
        status: c.status,
        currentPage: c.currentPage,
        productName: c.productName,
        orderNumber: c.orderNumber,
        assignedEmployeeId: c.assignedEmployeeId,
        assignedEmployeeName: c.assignedEmployeeName,
      });
      // Opening it just marked it read server-side, reflect that locally too.
      setList((prev) => prev.map((row) => (row.id === activeId ? { ...row, unread: false } : row)));
    }
    load();
    const iv = setInterval(load, 3500);
    return () => {
      active = false;
      clearInterval(iv);
    };
  }, [activeId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [thread]);

  const filteredList = useMemo(
    () => (statusFilter ? list.filter((c) => c.status === statusFilter) : list),
    [list, statusFilter]
  );

  function run(fn: () => Promise<{ ok?: boolean; error?: string }>) {
    setError(null);
    return fn().then((res) => {
      if (res.error) setError(res.error);
      return res;
    });
  }

  async function refreshActive() {
    if (!activeId) return;
    const c = await getSupportConversation(activeId);
    if (c) {
      setThread(c.messages);
      setConvo({
        customerName: c.customerName,
        email: c.email,
        status: c.status,
        currentPage: c.currentPage,
        productName: c.productName,
        orderNumber: c.orderNumber,
        assignedEmployeeId: c.assignedEmployeeId,
        assignedEmployeeName: c.assignedEmployeeName,
      });
    }
    setList(await listSupportConversations());
  }

  async function submitReply(e: React.FormEvent) {
    e.preventDefault();
    const text = reply.trim();
    if (!text || !activeId || sending) return;
    setReply("");
    setSending(true);
    await run(() => sendAgentMessage(activeId, text));
    await refreshActive();
    setSending(false);
  }

  async function accept() {
    if (!activeId) return;
    await run(() => acceptChat(activeId));
    await refreshActive();
  }
  async function resolve() {
    if (!activeId) return;
    await run(() => resolveConversation(activeId));
    await refreshActive();
  }
  async function close() {
    if (!activeId) return;
    await run(() => closeSupportConversation(activeId));
    await refreshActive();
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setStatusFilter(f.value)}
              className={`text-[11px] tracking-[0.08em] uppercase font-semibold px-3 py-1.5 rounded-full border transition-colors ${
                statusFilter === f.value
                  ? "bg-stone-900 text-white border-stone-900"
                  : "bg-white text-stone-500 border-stone-200 hover:border-stone-400"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggleSound}
            className={`text-[11px] tracking-[0.1em] uppercase font-semibold px-3 py-1.5 rounded-full border transition-colors ${soundOn ? "bg-amber-50 text-amber-800 border-amber-200" : "bg-white text-stone-400 border-stone-200"}`}
          >
            {soundOn ? "🔔 Sound On" : "🔕 Sound Off"}
          </button>
          {notifPermission !== "granted" && notifPermission !== "unsupported" && (
            <button
              type="button"
              onClick={enableBrowserNotifications}
              className="text-[11px] tracking-[0.1em] uppercase font-semibold px-3 py-1.5 rounded-full border border-stone-200 bg-white text-stone-500 hover:border-stone-400 transition-colors"
            >
              Enable Desktop Alerts
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-6 h-[calc(100vh-260px)] min-h-[520px]">
        {/* Conversation list */}
        <div className="bg-white border border-stone-200 rounded-xl overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-stone-100 text-[11px] tracking-[0.15em] uppercase font-semibold text-stone-500">
            Conversations ({filteredList.length})
          </div>
          <div className="overflow-y-auto flex-1">
            {filteredList.length === 0 ? (
              <p className="p-6 text-center text-[13px] text-stone-400">No conversations.</p>
            ) : (
              filteredList.map((c) => {
                const meta = STATUS_META[c.status] ?? STATUS_META.NEW;
                const isWaiting = c.status === "WAITING_FOR_REP";
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setActiveId(c.id)}
                    className={`w-full text-left px-4 py-3 border-b border-stone-50 transition-colors ${activeId === c.id ? "bg-amber-50" : "hover:bg-stone-50"} ${isWaiting ? "bg-red-50/50" : ""}`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className={`text-[13.5px] truncate ${c.unread ? "font-bold text-stone-900" : "font-medium text-stone-700"}`}>
                        {c.unread && <span className="inline-block w-2 h-2 rounded-full bg-red-500 mr-1.5 align-middle" />}
                        {c.customerName ?? "Guest"}
                        {c.isGuest && <span className="ml-1.5 text-[10px] font-normal text-stone-400">(guest)</span>}
                      </span>
                      <span className={`shrink-0 text-[9px] tracking-widest uppercase font-semibold px-2 py-0.5 rounded-full ${meta.badge} ${isWaiting ? "animate-pulse" : ""}`}>
                        {meta.label}
                      </span>
                    </div>
                    <p className="text-[12px] text-stone-500 truncate">{c.preview || "N/A"}</p>
                    <div className="flex items-center justify-between mt-1">
                      <p className="text-[10px] text-stone-400">{fmtTime(c.lastMessageAt)}</p>
                      {c.assignedEmployeeName && (
                        <p className="text-[10px] text-indigo-600 font-medium truncate max-w-[120px]">{c.assignedEmployeeName}</p>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Thread */}
        <div className="bg-white border border-stone-200 rounded-xl overflow-hidden flex flex-col">
          {!activeId || !convo ? (
            <div className="flex-1 flex items-center justify-center text-[14px] text-stone-400">
              Select a conversation to reply.
            </div>
          ) : (
            <>
              <div className="px-5 py-3.5 border-b border-stone-100">
                <div className="flex items-center justify-between gap-4 mb-2">
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-stone-900 truncate">{convo.customerName ?? "Guest"}</p>
                    <p className="text-[12px] text-stone-400 truncate">{convo.email ?? "no email"}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`text-[9px] tracking-widest uppercase font-semibold px-2.5 py-1 rounded-full ${STATUS_META[convo.status]?.badge ?? ""}`}>
                      {STATUS_META[convo.status]?.label ?? convo.status}
                    </span>
                  </div>
                </div>

                {(convo.currentPage || convo.productName || convo.orderNumber) && (
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-stone-500 mb-2">
                    {convo.currentPage && <span>Page: <span className="font-mono text-stone-600">{convo.currentPage}</span></span>}
                    {convo.productName && <span>Product: <span className="text-stone-600">{convo.productName}</span></span>}
                    {convo.orderNumber && <span>Order: <span className="font-mono text-stone-600">{convo.orderNumber}</span></span>}
                  </div>
                )}

                {error && <p className="text-[11px] text-red-600 mb-2">{error}</p>}

                <div className="flex items-center gap-2 flex-wrap">
                  {!convo.assignedEmployeeId && !["RESOLVED", "CLOSED"].includes(convo.status) && (
                    <button type="button" onClick={accept} className="text-[10px] tracking-[0.1em] uppercase font-semibold px-3 py-1.5 rounded-full bg-amber-700 text-white hover:bg-amber-800">
                      Accept Chat
                    </button>
                  )}
                  {convo.assignedEmployeeName && (
                    <span className="text-[11px] text-indigo-700 font-medium">Assigned to {convo.assignedEmployeeName}</span>
                  )}
                  {!["RESOLVED", "CLOSED"].includes(convo.status) && (
                    <button type="button" onClick={resolve} className="text-[10px] tracking-[0.1em] uppercase font-semibold px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 hover:bg-emerald-100">
                      Mark Resolved
                    </button>
                  )}
                  {convo.status !== "CLOSED" && (
                    <button type="button" onClick={close} className="text-[10px] tracking-[0.1em] uppercase font-semibold px-3 py-1.5 rounded-full bg-stone-100 text-stone-600 hover:bg-stone-200">
                      Close
                    </button>
                  )}
                </div>
              </div>

              <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-5 space-y-3 bg-stone-50/40">
                {thread.map((m) => {
                  if (m.role === "SYSTEM") {
                    return <p key={m.id} className="text-center text-[11px] text-stone-400">{m.content}</p>;
                  }
                  const isAgent = m.role === "AGENT";
                  return (
                    <div key={m.id} className={isAgent ? "flex justify-end" : "flex justify-start"}>
                      <div className="max-w-[75%]">
                        <p className={`mb-1 text-[10px] tracking-[0.12em] uppercase ${isAgent ? "text-right text-amber-700" : "text-stone-400"}`}>
                          {m.role === "AGENT" ? "You" : m.role === "BOT" ? "Bot" : convo.customerName ?? "Customer"}
                        </p>
                        <div className={`rounded-2xl px-4 py-2.5 text-[13px] leading-relaxed whitespace-pre-line ${isAgent ? "bg-amber-700 text-white rounded-br-sm" : "bg-white border border-stone-200 text-stone-700 rounded-bl-sm"}`}>
                          {m.content}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {convo.status === "CLOSED" ? (
                <div className="border-t border-stone-100 px-5 py-4 text-center text-[13px] text-stone-400">This conversation is closed.</div>
              ) : (
                <form onSubmit={submitReply} className="border-t border-stone-100 px-4 py-3 flex items-center gap-2">
                  <input
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    placeholder="Type your reply…"
                    className="flex-1 rounded-lg border border-stone-200 px-4 py-2.5 text-[13px] text-stone-900 focus:outline-none focus:border-amber-600"
                  />
                  <button type="submit" disabled={sending || !reply.trim()} className="bg-amber-700 text-white text-[11px] tracking-[0.14em] uppercase font-semibold px-5 py-2.5 rounded-lg hover:bg-amber-800 disabled:opacity-50">
                    {sending ? "Sending…" : "Send"}
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
