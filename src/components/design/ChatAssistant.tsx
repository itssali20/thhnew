"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { AssistantProduct, AssistantCta, ChatMessage } from "@/lib/design/assistant";
import { formatPrice } from "@/lib/utils";
import {
  startChatSession,
  sendCustomerMessage,
  requestRepresentative,
  pollSupportMessages,
  logBotMessage,
  type SupportMessageDTO,
} from "@/actions/support";

type Turn = {
  role: "user" | "assistant";
  text: string;
  products?: AssistantProduct[];
  cta?: AssistantCta | null;
  chips?: string[] | null;
  streaming?: boolean;
};

type Mode = "bot" | "form" | "live";

const CONVO_KEY = "thh-support-convo";

const GREETING_TEXT =
  "Hi, I'm your THH Living concierge. I can recommend products, estimate a budget, design your space from a photo, or answer any question. How can I help?";

const GREETING: Turn = {
  role: "assistant",
  text: GREETING_TEXT,
  cta: { label: "Start My Design", href: "/design/new" },
  chips: [
    "Recommend products for my patio",
    "Where is my order?",
    "What's your return policy?",
    "How does Design My Space work?",
  ],
};

/** Loosely detects a typed request to speak with a human, so a customer doesn't have to find the button. */
const HUMAN_REQUEST_PATTERN =
  /\b(talk|speak|chat)\s+(to|with)\s+(a\s+)?(human|person|agent|representative|rep|someone|somebody)\b|\b(human|real person|live agent|live rep|live support|live chat)\b(?:\s+(please|now))?|\bcustomer service (rep|agent)\b/i;

function pageContext(): { currentPage: string; productSlug?: string; productName?: string } {
  if (typeof window === "undefined") return { currentPage: "" };
  const currentPage = window.location.pathname;
  const match = currentPage.match(/^\/products\/([^/?]+)/);
  if (!match) return { currentPage };
  const productSlug = match[1];
  const productName = document.title.split(",")[0]?.trim() || undefined;
  return { currentPage, productSlug, productName };
}

export default function ChatAssistant() {
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([GREETING]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // ── Live support state ──
  const [mode, setMode] = useState<Mode>("bot");
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [liveMsgs, setLiveMsgs] = useState<SupportMessageDTO[]>([]);
  const [agentJoined, setAgentJoined] = useState(false);
  const [agentName, setAgentName] = useState<string | null>(null);
  const [convoClosed, setConvoClosed] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const lastIdRef = useRef<string | null>(null);
  const conversationIdRef = useRef<string | null>(null);

  useEffect(() => {
    conversationIdRef.current = conversationId;
  }, [conversationId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [turns, liveMsgs, open, mode]);

  useEffect(() => {
    if (open && mode === "bot") inputRef.current?.focus();
  }, [open, mode]);

  // Restore an in-progress conversation across page loads (bot-stage or live).
  useEffect(() => {
    const saved = typeof window !== "undefined" ? localStorage.getItem(CONVO_KEY) : null;
    if (!saved) return;
    (async () => {
      const res = await pollSupportMessages(saved);
      if (!res || res.status === "CLOSED") {
        localStorage.removeItem(CONVO_KEY);
        return;
      }
      setConversationId(saved);
      setLiveMsgs(res.messages);
      lastIdRef.current = res.messages.at(-1)?.id ?? null;
      setAgentName(res.assignedEmployeeName);
      if (res.status !== "NEW" && res.status !== "UNREAD") {
        setAgentJoined(!["WAITING_FOR_REP"].includes(res.status));
        setMode("live");
      }
    })();
  }, []);

  // Poll for agent replies / status changes while in a live conversation.
  useEffect(() => {
    if (mode !== "live" || !conversationId || convoClosed) return;
    const iv = setInterval(async () => {
      const res = await pollSupportMessages(conversationId, lastIdRef.current ?? undefined);
      if (!res) return;
      if (res.messages.length) {
        setLiveMsgs((prev) => [...prev, ...res.messages]);
        lastIdRef.current = res.messages[res.messages.length - 1].id;
      }
      setAgentName(res.assignedEmployeeName);
      if (res.status === "AGENT_ASSIGNED" || res.status === "IN_PROGRESS" || res.status === "WAITING_FOR_CUSTOMER" || res.status === "RESOLVED") {
        setAgentJoined(true);
      }
      if (res.status === "CLOSED") setConvoClosed(true);
    }, 3500);
    return () => clearInterval(iv);
  }, [mode, conversationId, convoClosed]);

  function patchLast(fn: (t: Turn) => Turn) {
    setTurns((prev) => {
      const next = [...prev];
      for (let i = next.length - 1; i >= 0; i--) {
        if (next[i].role === "assistant") {
          next[i] = fn(next[i]);
          break;
        }
      }
      return next;
    });
  }

  async function send(message: string) {
    const msg = message.trim();
    if (!msg || busy) return;
    setInput("");

    // Typed "talk to a human" request, escalate instead of asking the bot.
    if (HUMAN_REQUEST_PATTERN.test(msg)) {
      setTurns((prev) => [...prev, { role: "user", text: msg }]);
      await requestHuman();
      return;
    }

    setBusy(true);

    // Create (or continue) the conversation record so admin sees this from message one.
    const ctx = pageContext();
    if (!conversationIdRef.current) {
      const res = await startChatSession({ message: msg, ...ctx });
      if (res.ok) {
        setConversationId(res.conversationId);
        localStorage.setItem(CONVO_KEY, res.conversationId);
      }
    } else {
      void sendCustomerMessage(conversationIdRef.current, msg);
    }

    const history: ChatMessage[] = turns.filter((t) => t.text).map((t) => ({ role: t.role, content: t.text }));
    setTurns((prev) => [...prev, { role: "user", text: msg }, { role: "assistant", text: "", streaming: true }]);

    let fullReply = "";
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: msg, history }),
      });
      if (!res.body) throw new Error("no stream");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const raw of lines) {
          if (!raw.trim()) continue;
          let frame: { type: string; text?: string; products?: AssistantProduct[]; cta?: AssistantCta | null; chips?: string[] | null };
          try {
            frame = JSON.parse(raw);
          } catch {
            continue;
          }
          if (frame.type === "meta") {
            patchLast((t) => ({
              ...t,
              products: frame.products?.length ? frame.products : undefined,
              cta: frame.cta ?? null,
              chips: frame.chips ?? undefined,
            }));
          } else if (frame.type === "delta" && frame.text) {
            fullReply += frame.text;
            patchLast((t) => ({ ...t, text: t.text + frame.text }));
          } else if (frame.type === "done") {
            patchLast((t) => ({ ...t, streaming: false }));
          }
        }
      }
      patchLast((t) => ({ ...t, streaming: false }));
    } catch {
      fullReply = fullReply || "Sorry, I had trouble responding. Please try again.";
      patchLast((t) => ({ ...t, streaming: false, text: t.text || fullReply }));
    } finally {
      setBusy(false);
      if (conversationIdRef.current && fullReply.trim()) {
        void logBotMessage(conversationIdRef.current, fullReply);
      }
    }
  }

  // Request a human. Signed-in users (or anyone with an existing conversation
  // that already has name/email) are connected instantly; guests starting
  // fresh get bounced to a small name/email form via the server's response.
  async function requestHuman(withName?: string, withEmail?: string) {
    const transcript = turns.filter((t) => t.text).map((t) => ({ role: t.role, content: t.text }));
    const ctx = pageContext();
    const res = await requestRepresentative({
      conversationId: conversationIdRef.current ?? undefined,
      name: withName,
      email: withEmail,
      transcript,
      ...ctx,
    });
    if (!res.ok) {
      setMode("form");
      if (withName !== undefined) setFormError(res.error);
      return;
    }
    setFormError(null);
    setConversationId(res.conversationId);
    localStorage.setItem(CONVO_KEY, res.conversationId);
    const poll = await pollSupportMessages(res.conversationId);
    if (poll) {
      setLiveMsgs(poll.messages);
      lastIdRef.current = poll.messages.at(-1)?.id ?? null;
    }
    setMode("live");
  }

  async function sendLive(message: string) {
    const msg = message.trim();
    if (!msg || sending || !conversationId || convoClosed) return;
    setInput("");
    setSending(true);
    await sendCustomerMessage(conversationId, msg);
    const res = await pollSupportMessages(conversationId, lastIdRef.current ?? undefined);
    if (res?.messages.length) {
      setLiveMsgs((prev) => [...prev, ...res.messages]);
      lastIdRef.current = res.messages[res.messages.length - 1].id;
    }
    setSending(false);
  }

  const headerStatus =
    mode === "live"
      ? convoClosed
        ? "Chat closed"
        : agentJoined
          ? agentName
            ? `Connected · ${agentName} is here`
            : "Connected · a representative is here"
          : "Connecting you to a representative…"
      : busy
        ? "Typing…"
        : "Online · THH Living";

  return (
    <>
      {/* Launcher */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Close assistant" : "Open assistant"}
        className="fixed bottom-6 right-6 z-50 flex h-12 w-12 items-center justify-center gap-2.5 rounded-full bg-gold-soft text-night shadow-[0_10px_40px_rgba(201,169,106,0.4)] transition-transform duration-300 hover:scale-105 sm:h-auto sm:w-auto sm:px-5 sm:py-3.5"
      >
        {open ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        ) : (
          <>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
            <span className="hidden text-[12px] tracking-[0.16em] uppercase font-semibold sm:inline">Chat with us</span>
          </>
        )}
      </button>

      {/* Panel */}
      {open && (
        <div className="fixed bottom-24 right-6 z-50 flex w-[calc(100vw-3rem)] max-w-[400px] flex-col overflow-hidden rounded-2xl border border-hairline bg-night shadow-[0_30px_80px_rgba(0,0,0,0.6)] animate-fade-in">
          {/* Header */}
          <div className="flex items-center gap-3 border-b border-hairline bg-night-soft px-5 py-4">
            <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-gold-soft/15 text-gold-soft">
              {mode === "live" ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z" />
                  <path d="M12 12 4 7.5M12 12l8-4.5M12 12v9" />
                </svg>
              )}
              <span className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-night-soft ${mode === "live" && !agentJoined && !convoClosed ? "bg-amber-400" : "bg-emerald-400"}`} />
            </span>
            <div className="flex-1">
              <p className="text-[13px] font-normal text-warm-white">
                {mode === "live" ? "THH Living Support" : "THH Living Concierge"}
              </p>
              <p className="text-[10px] tracking-[0.16em] uppercase text-gold-soft/80">{headerStatus}</p>
            </div>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-5 max-h-[52vh] min-h-[300px]">
            {mode === "live" ? (
              <LiveThread messages={liveMsgs} agentJoined={agentJoined} />
            ) : (
              turns.map((t, i) => (
                <div key={i} className={t.role === "user" ? "flex justify-end" : "flex justify-start"}>
                  <div className={t.role === "user" ? "max-w-[80%]" : "w-full"}>
                    {t.role === "assistant" && t.streaming && t.text === "" ? (
                      <div className="inline-flex rounded-2xl rounded-bl-sm bg-night-soft px-4 py-3">
                        <span className="flex gap-1">
                          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-gold-soft [animation-delay:-0.3s]" />
                          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-gold-soft [animation-delay:-0.15s]" />
                          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-gold-soft" />
                        </span>
                      </div>
                    ) : (
                      <div
                        className={
                          t.role === "user"
                            ? "rounded-2xl rounded-br-sm bg-gold-soft px-4 py-2.5 text-[13px] font-light text-night"
                            : "rounded-2xl rounded-bl-sm bg-night-soft px-4 py-3 text-[13px] font-light leading-[1.6] text-warm-white whitespace-pre-line"
                        }
                      >
                        {t.text}
                        {t.role === "assistant" && t.streaming && (
                          <span className="ml-0.5 inline-block h-3.5 w-[2px] -mb-0.5 animate-pulse bg-gold-soft align-middle" />
                        )}
                      </div>
                    )}

                    {t.products && t.products.length > 0 && (
                      <div className="mt-2.5 grid grid-cols-2 gap-2">
                        {t.products.map((p) => (
                          <Link key={p.slug} href={`/products/${p.slug}`} className="group overflow-hidden rounded-lg border border-hairline bg-night-card transition-colors hover:border-gold-soft/50">
                            <div className="relative aspect-square">
                              <Image src={p.image} alt={p.name} fill className="object-cover" sizes="160px" />
                            </div>
                            <div className="p-2">
                              <p className="truncate text-[11px] font-light text-warm-white">{p.name}</p>
                              <p className="text-[11px] text-gold-soft">{formatPrice(p.price)}</p>
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}

                    {t.cta && !t.streaming && (
                      <Link href={t.cta.href} className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-warm-white px-4 py-2 text-[11px] tracking-[0.14em] uppercase font-medium text-night transition-colors hover:bg-gold-soft">
                        {t.cta.label} →
                      </Link>
                    )}

                    {t.chips && t.chips.length > 0 && !t.streaming && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {t.chips.map((c) => (
                          <button key={c} type="button" onClick={() => send(c)} disabled={busy} className="rounded-full border border-hairline px-3 py-1.5 text-[11px] font-light text-warm-muted transition-colors hover:border-gold-soft hover:text-gold-soft disabled:opacity-50">
                            {c}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Handoff prompt (bot mode) */}
          {mode === "bot" && (
            <button
              type="button"
              onClick={() => requestHuman()}
              className="flex items-center justify-center gap-2 border-t border-hairline bg-night px-4 py-2.5 text-[11px] font-light text-warm-muted transition-colors hover:text-gold-soft"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
              </svg>
              Talk to a representative
            </button>
          )}

          {/* Composer */}
          {mode === "form" ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                requestHuman(name.trim(), email.trim());
              }}
              className="space-y-2 border-t border-hairline bg-night-soft px-3 py-3"
            >
              <p className="px-1 text-[11px] font-light text-warm-muted">
                Leave your name and email, a representative will join this chat.
              </p>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" className="w-full rounded-lg bg-night px-3 py-2 text-[13px] font-light text-warm-white placeholder:text-warm-dim focus:outline-none" />
              <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="Your email" className="w-full rounded-lg bg-night px-3 py-2 text-[13px] font-light text-warm-white placeholder:text-warm-dim focus:outline-none" />
              {formError && <p className="px-1 text-[11px] text-red-400">{formError}</p>}
              <div className="flex gap-2">
                <button type="button" onClick={() => setMode("bot")} className="flex-1 rounded-lg border border-hairline px-3 py-2 text-[11px] tracking-[0.12em] uppercase font-medium text-warm-muted transition-colors hover:text-warm-white">
                  Back
                </button>
                <button type="submit" className="flex-1 rounded-lg bg-gold-soft px-3 py-2 text-[11px] tracking-[0.12em] uppercase font-semibold text-night transition-colors hover:bg-warm-white">
                  Start chat
                </button>
              </div>
            </form>
          ) : mode === "live" ? (
            convoClosed ? (
              <div className="border-t border-hairline bg-night-soft px-4 py-4 text-center text-[12px] font-light text-warm-muted">
                This chat has been closed.{" "}
                <button
                  type="button"
                  onClick={() => {
                    localStorage.removeItem(CONVO_KEY);
                    setMode("bot");
                    setConversationId(null);
                    setLiveMsgs([]);
                    setConvoClosed(false);
                    setAgentJoined(false);
                    setAgentName(null);
                  }}
                  className="text-gold-soft underline underline-offset-2"
                >
                  Start a new chat
                </button>
              </div>
            ) : (
              <form onSubmit={(e) => { e.preventDefault(); sendLive(input); }} className="flex items-center gap-2 border-t border-hairline bg-night-soft px-3 py-3">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Message our team…"
                  className="flex-1 bg-transparent px-2 text-[13px] font-light text-warm-white placeholder:text-warm-dim focus:outline-none"
                />
                <button type="submit" disabled={sending || !input.trim()} aria-label="Send" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold-soft text-night transition-opacity disabled:opacity-40">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z" />
                  </svg>
                </button>
              </form>
            )
          ) : (
            <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex items-center gap-2 border-t border-hairline bg-night-soft px-3 py-3">
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about products, orders, returns…"
                className="flex-1 bg-transparent px-2 text-[13px] font-light text-warm-white placeholder:text-warm-dim focus:outline-none"
              />
              <button type="submit" disabled={busy || !input.trim()} aria-label="Send" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold-soft text-night transition-opacity disabled:opacity-40">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z" />
                </svg>
              </button>
            </form>
          )}
        </div>
      )}
    </>
  );
}

function LiveThread({ messages, agentJoined }: { messages: SupportMessageDTO[]; agentJoined: boolean }) {
  return (
    <>
      {messages.map((m) => {
        if (m.role === "SYSTEM") {
          return (
            <p key={m.id} className="text-center text-[11px] font-light text-warm-dim">
              {m.content}
            </p>
          );
        }
        const isUser = m.role === "USER";
        return (
          <div key={m.id} className={isUser ? "flex justify-end" : "flex justify-start"}>
            <div className="max-w-[82%]">
              {m.role === "AGENT" && (
                <p className="mb-1 pl-1 text-[10px] tracking-[0.14em] uppercase text-gold-soft/80">Representative</p>
              )}
              <div
                className={
                  isUser
                    ? "rounded-2xl rounded-br-sm bg-gold-soft px-4 py-2.5 text-[13px] font-light text-night"
                    : "rounded-2xl rounded-bl-sm bg-night-soft px-4 py-3 text-[13px] font-light leading-[1.6] text-warm-white whitespace-pre-line"
                }
              >
                {m.content}
              </div>
            </div>
          </div>
        );
      })}
      {!agentJoined && (
        <div className="flex justify-center">
          <span className="rounded-full border border-hairline px-4 py-1.5 text-[11px] font-light text-warm-muted">
            A representative will be with you shortly…
          </span>
        </div>
      )}
    </>
  );
}
