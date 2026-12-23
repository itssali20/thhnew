import { OPEN_BOX_CONDITION_LABEL, LAST_CALL_MESSAGE, type OpenBoxConditionValue } from "@/lib/special-offers";

/** Badge + explanatory copy shown on the product page for Open Box / Last Call items. */
export default function SpecialOfferNotice({
  isOpenBox,
  openBoxCondition,
  isLastCall,
  note,
}: {
  isOpenBox: boolean;
  openBoxCondition: OpenBoxConditionValue | null;
  isLastCall: boolean;
  note: string | null;
}) {
  if (!isOpenBox && !isLastCall) return null;

  return (
    <div
      className={`mb-6 rounded-2xl px-5 py-4 ring-1 ${
        isLastCall ? "bg-rose-50 ring-rose-900/20" : "bg-ivory-soft ring-gold-ink/25"
      }`}
    >
      <div className="flex flex-wrap items-center gap-2.5 mb-1.5">
        <span
          className={`rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] ${
            isLastCall ? "bg-rose-900 text-rose-50" : "bg-ink text-warm-white"
          }`}
        >
          {isLastCall ? "Last Call" : "Open Box"}
        </span>
        {isOpenBox && openBoxCondition && (
          <span className="text-[11px] tracking-[0.14em] uppercase font-medium text-ink-muted">
            Condition: {OPEN_BOX_CONDITION_LABEL[openBoxCondition]}
          </span>
        )}
      </div>
      <p className="text-[13.5px] text-ink-muted leading-relaxed">
        {isLastCall ? LAST_CALL_MESSAGE : "Showroom, photography, demo or a customer return, inspected and fully functional."}
      </p>
      {note && <p className="text-[13px] text-ink-dim leading-relaxed mt-1.5">{note}</p>}
    </div>
  );
}
