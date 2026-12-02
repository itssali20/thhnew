"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { ReturnStatus } from "@prisma/client";
import {
  approveReturn,
  markReturnInTransit,
  markReturnReceived,
  completeReturn,
  rejectReturn,
  type ReturnAdminState,
} from "@/actions/admin-returns";

export default function AdminReturnActions({
  id,
  status,
}: {
  id: string;
  status: ReturnStatus;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");

  function run(fn: () => Promise<ReturnAdminState>) {
    setError(null);
    startTransition(async () => {
      const res = await fn();
      if (res?.error) return setError(res.error);
      router.refresh();
    });
  }

  const closed = ["COMPLETED", "REJECTED", "CANCELLED"].includes(status);

  return (
    <div className="space-y-4">
      {error && <div className="bg-red-50 border border-red-200 text-red-700 text-[13px] px-4 py-2.5 rounded-lg">{error}</div>}

      {!closed && (
        <div className="flex flex-wrap gap-3">
          {status === "REQUESTED" && (
            <ActionBtn primary disabled={pending} onClick={() => run(() => approveReturn(id))}>
              Approve &amp; Issue Label
            </ActionBtn>
          )}
          {status === "APPROVED" && (
            <ActionBtn disabled={pending} onClick={() => run(() => markReturnInTransit(id))}>
              Mark In Transit
            </ActionBtn>
          )}
          {(status === "APPROVED" || status === "IN_TRANSIT") && (
            <ActionBtn disabled={pending} onClick={() => run(() => markReturnReceived(id))}>
              Mark Received
            </ActionBtn>
          )}
          {(status === "RECEIVED" || status === "INSPECTING") && (
            <ActionBtn primary disabled={pending} onClick={() => run(() => completeReturn(id))}>
              Complete &amp; Process Resolution
            </ActionBtn>
          )}
          <ActionBtn danger disabled={pending} onClick={() => setRejecting((v) => !v)}>
            Reject
          </ActionBtn>
        </div>
      )}

      {rejecting && !closed && (
        <div className="border border-stone-200 rounded-lg p-4 space-y-3 bg-stone-50">
          <label className="block text-[12px] tracking-[0.14em] uppercase font-semibold text-stone-500">
            Reason (shown to customer)
          </label>
          <textarea
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Outside the return window / item not eligible."
            className="w-full border border-stone-200 rounded-lg px-3 py-2 text-[14px] text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-700/20 focus:border-amber-700 resize-none"
          />
          <div className="flex gap-3">
            <ActionBtn danger disabled={pending} onClick={() => run(() => rejectReturn(id, reason))}>
              {pending ? "Rejecting…" : "Confirm Reject"}
            </ActionBtn>
            <button type="button" onClick={() => setRejecting(false)} className="text-[12px] tracking-[0.14em] uppercase font-medium text-stone-500 hover:text-stone-800">
              Cancel
            </button>
          </div>
        </div>
      )}

      {closed && <p className="text-[13px] text-stone-400">This return is closed, no further actions.</p>}
    </div>
  );
}

function ActionBtn({
  children,
  onClick,
  disabled,
  primary,
  danger,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  primary?: boolean;
  danger?: boolean;
}) {
  const cls = danger
    ? "border border-red-200 text-red-600 hover:bg-red-50"
    : primary
    ? "bg-amber-700 text-white hover:bg-amber-800"
    : "bg-stone-900 text-white hover:bg-stone-700";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`text-[11px] tracking-[0.15em] uppercase font-semibold px-5 py-2.5 rounded-lg transition-colors disabled:opacity-50 ${cls}`}
    >
      {children}
    </button>
  );
}
