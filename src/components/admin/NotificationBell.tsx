"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  markNotificationRead,
  markAllNotificationsRead,
  listMyNotifications,
  type EmployeeNotificationDTO,
} from "@/actions/rbac-notifications";

function timeAgo(iso: string) {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function playAlert() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = 660;
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.25);
  } catch {
    // Autoplay policy or unsupported, skip silently.
  }
}

export default function NotificationBell({ notifications: initial }: { notifications: EmployeeNotificationDTO[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState(initial);
  const [, startTransition] = useTransition();
  const knownIds = useRef<Set<string>>(new Set(initial.map((n) => n.id)));
  const unread = notifications.filter((n) => !n.read).length;
  const hasUnreadHigh = notifications.some((n) => !n.read && n.priority === "HIGH");

  // Polling-based real-time layer, matches the Live Chat console's approach
  // (no WebSocket/Pusher infra), so any new notification (including the
  // HIGH-priority "customer wants a representative" ones) appears without a
  // page navigation.
  useEffect(() => {
    const iv = setInterval(async () => {
      const fresh = await listMyNotifications();
      const newOnes = fresh.filter((n) => !knownIds.current.has(n.id));
      if (newOnes.some((n) => n.priority === "HIGH")) playAlert();
      fresh.forEach((n) => knownIds.current.add(n.id));
      setNotifications(fresh);
    }, 6000);
    return () => clearInterval(iv);
  }, []);

  function openNotification(n: EmployeeNotificationDTO) {
    if (!n.read) {
      setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
      startTransition(async () => {
        await markNotificationRead(n.id);
        router.refresh();
      });
    }
    if (n.link) window.location.href = n.link;
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="relative flex items-center justify-center w-9 h-9 rounded-full hover:bg-stone-100 transition-colors"
        aria-label="Notifications"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="text-stone-500">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {unread > 0 && (
          <span
            className={`absolute top-0.5 right-0.5 min-w-4 h-4 px-1 rounded-full text-white text-[9px] font-bold flex items-center justify-center ${hasUnreadHigh ? "bg-red-600 animate-pulse" : "bg-amber-700"}`}
          >
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-11 z-30 w-80 bg-white border border-stone-200 rounded-xl shadow-lg overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-stone-100">
            <p className="text-[12px] tracking-[0.1em] uppercase font-semibold text-stone-700">Notifications</p>
            {unread > 0 && (
              <button
                type="button"
                onClick={() => {
                  setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
                  startTransition(async () => { await markAllNotificationsRead(); router.refresh(); });
                }}
                className="text-[11px] text-amber-700 hover:text-amber-800 font-medium"
              >
                Mark all read
              </button>
            )}
          </div>
          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <p className="text-[13px] text-stone-400 text-center py-8">No notifications yet.</p>
            ) : (
              notifications.map((n) => {
                const isHigh = n.priority === "HIGH";
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => openNotification(n)}
                    className={`w-full text-left px-4 py-3 border-b border-stone-50 hover:bg-stone-50 transition-colors ${
                      !n.read && isHigh ? "bg-red-50" : !n.read ? "bg-amber-50/40" : ""
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {!n.read && (
                        <span className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${isHigh ? "bg-red-600" : "bg-amber-700"}`} />
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          {isHigh && (
                            <span className="text-[8px] tracking-widest uppercase font-bold text-white bg-red-600 px-1.5 py-0.5 rounded-full shrink-0">
                              Urgent
                            </span>
                          )}
                          <p className="text-[13px] font-medium text-stone-900 truncate">{n.title}</p>
                        </div>
                        {n.body && <p className="text-[12px] text-stone-500 mt-0.5 line-clamp-2">{n.body}</p>}
                        <p className="text-[10px] text-stone-400 mt-1">{timeAgo(n.createdAt)}</p>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
