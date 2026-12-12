import { Link } from "@tanstack/react-router";

import {
  formatInt,
  normalize,
  priceBadgeKind,
  priceDisplay,
  type OfferCardData,
  type PriceKind,
} from "@/lib/offers";
import { cn } from "@/lib/utils";

const DOTS: Record<string, string> = {
  hotmart: "var(--dot-hotmart)",
  kiwify: "var(--dot-kiwify)",
  payt: "var(--dot-payt)",
  whatsapp: "var(--dot-whatsapp)",
  hubla: "var(--dot-hubla)",
  eduzz: "var(--dot-eduzz)",
  kirvano: "var(--dot-kirvano)",
  monetizze: "var(--dot-monetizze)",
};

export function platformDot(name: string): string {
  return DOTS[normalize(name)] ?? "var(--dot-default)";
}

export function PriceStatusBadge({ kind }: { kind: PriceKind }) {
  if (kind === "none") return null;
  const verified = kind === "verified";
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-full px-2 type-caption",
        verified ? "bg-success-soft text-success" : "bg-warning-soft text-warning",
      )}
    >
      {verified ? "Preço conferido" : "ver na página"}
    </span>
  );
}

export function PlatformBadge({ name }: { name: string | null | undefined }) {
  const label = name?.trim();
  if (!label) return null;
  return (
    <span className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border border-hairline px-2.5 type-caption text-fg-secondary">
      <span
        className="size-1.5 rounded-full"
        style={{ background: platformDot(label) }}
        aria-hidden
      />
      {label}
    </span>
  );
}

export function PriceRow({ offer }: { offer: { price: string | null; price_status: string } }) {
  const kind = priceBadgeKind(offer);
  if (kind === "verified") {
    return (
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <span className="type-num text-[15px] text-fg">{priceDisplay(offer)}</span>
        <PriceStatusBadge kind="verified" />
      </div>
    );
  }
  if (kind === "unverified") return <PriceStatusBadge kind="unverified" />;
  return <span className="text-fg-muted">—</span>;
}

const cardClass =
  "block w-full min-w-0 rounded-lg border border-hairline bg-surface-1 p-5 text-left shadow-card transition duration-200 hover:-translate-y-0.5 hover:border-line-strong md:p-6";

function CardBody({ offer }: { offer: OfferCardData }) {
  const months = offer.months_running;
  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <span className="type-caption text-fg-muted">#{String(offer.rank).padStart(2, "0")}</span>
        <span className="type-eyebrow truncate text-right">{offer.niche}</span>
      </div>
      <h3 className="type-h3 mt-3 truncate text-fg">{offer.advertiser}</h3>
      <p className="mt-1 line-clamp-2 min-h-[3.1em] text-base text-fg-secondary">
        {offer.product?.trim() || "—"}
      </p>
      <p className="mt-4 flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="type-num text-[22px] text-fg md:text-2xl">
          {formatInt(offer.active_ads)}
        </span>
        <span className="text-sm text-fg-muted">anúncios ativos</span>
        {months != null && (
          <span className="type-caption text-fg-muted">· ≥ {months} meses no ar</span>
        )}
      </p>
      <div className="my-4 h-px w-full bg-hairline" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PriceRow offer={offer} />
        <PlatformBadge name={offer.checkout_platform} />
      </div>
    </>
  );
}

export function OfferCard({
  offer,
  to,
  nicho,
  onClick,
  className,
}: {
  offer: OfferCardData;
  to?: "/auth" | "/app";
  nicho?: string;
  onClick?: () => void;
  className?: string;
}) {
  if (to) {
    return (
      <Link to={to} search={nicho ? { nicho } : {}} className={cn(cardClass, className)}>
        <CardBody offer={offer} />
      </Link>
    );
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cn(cardClass, className)}>
        <CardBody offer={offer} />
      </button>
    );
  }
  return (
    <article className={cn(cardClass, "hover:translate-y-0", className)}>
      <CardBody offer={offer} />
    </article>
  );
}

export function SkeletonCard() {
  return (
    <div
      className="rounded-lg border border-hairline bg-surface-1 p-5 shadow-card md:p-6"
      aria-hidden="true"
    >
      <div className="flex justify-between">
        <div className="scan h-3 w-12 rounded-full" />
        <div className="scan h-3 w-24 rounded-full" />
      </div>
      <div className="scan mt-4 h-5 w-2/3 rounded-full" />
      <div className="scan mt-3 h-4 w-full rounded-full" />
      <div className="scan mt-2 h-4 w-4/5 rounded-full" />
      <div className="scan mt-5 h-7 w-24 rounded-full" />
      <div className="my-4 h-px w-full bg-hairline" />
      <div className="flex justify-between">
        <div className="scan h-6 w-28 rounded-full" />
        <div className="scan h-6 w-20 rounded-full" />
      </div>
    </div>
  );
}
