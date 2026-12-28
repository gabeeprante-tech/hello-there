import { formatInt } from "@/lib/offers";
import { type MySearch } from "@/lib/minely";
import { deliveredOffers, refundedTokens, reservedTokens, usedTokens } from "@/lib/job-tokens";
import { receiptLabel } from "@/lib/metered-tokens";

export function TokenMeter({ job }: { job: MySearch }) {
  const reserved = reservedTokens(job);
  const used = usedTokens(job);
  const pages = job.pages_audited ?? 0;
  const offers = job.offers_delivered ?? 0;
  const ratio = reserved > 0 ? Math.max(0, Math.min(1, used / reserved)) : 0;

  return (
    <div className="mt-3 max-w-md rounded-2xl border border-white/[0.08] bg-white/[0.025] px-3 py-2">
      <div className="flex items-baseline justify-between gap-3">
        <p className="type-num text-sm text-fg">
          {formatInt(used)} / {formatInt(reserved)} tokens
        </p>
        <p className="text-[11px] text-fg-muted">
          {formatInt(pages)} páginas · {formatInt(offers)} ofertas
        </p>
      </div>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-accent transition-[width] duration-500"
          style={{ width: `${Math.round(ratio * 100)}%` }}
        />
      </div>
    </div>
  );
}

export function TokenReceipt({ job, offers }: { job: MySearch; offers?: number }) {
  const refunded = refundedTokens(job);
  if (refunded == null) return null;
  const label = receiptLabel({
    used: usedTokens(job),
    refunded,
    offers: deliveredOffers(job, offers ?? 0),
  });
  return (
    <p className="mt-2 inline-flex rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-xs text-fg-secondary">
      {label}
    </p>
  );
}
