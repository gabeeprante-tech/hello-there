import { useEffect, useState } from "react";
import { X } from "lucide-react";

import { daysSeenLabel, formatDateBR, formatInt, monthsLabel, type Offer } from "@/lib/offers";
import { cn } from "@/lib/utils";

import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { PlatformBadge, PriceRow } from "./offer-card";
import { ghostClass, primaryClass } from "./ui";

function vista(offer: Offer): string {
  const label = daysSeenLabel(offer.days_seen, offer.days_total);
  if (label === "—") return "—";
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function scoreLabel(score: number | null): string {
  if (score == null || !Number.isFinite(score)) return "—";
  return new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(score);
}

function DetailBody({ offer }: { offer: Offer }) {
  const [expanded, setExpanded] = useState(false);
  const hook = offer.hook?.trim() ?? "";
  const longHook = hook.length > 220;

  return (
    <div className="min-w-0">
      <div className="flex items-center justify-between gap-3 pr-10">
        <span className="type-caption text-fg-muted">#{String(offer.rank).padStart(2, "0")}</span>
        <span className="type-eyebrow truncate">{offer.niche}</span>
      </div>
      <h2 className="type-h1 mt-4 break-words text-fg">{offer.advertiser}</h2>
      <p className="mt-3 text-base text-fg-secondary">{offer.product?.trim() || "—"}</p>

      <div className="mt-8 grid grid-cols-2 gap-x-6 gap-y-8">
        <Metric label="Anúncios ativos" value={formatInt(offer.active_ads)} />
        <Metric label="Meses no ar" value={monthsLabel(offer.months_running)} />
        <Metric label="Coleta" value={vista(offer)} small />
        <Metric label="Score" value={scoreLabel(offer.score)} />
      </div>

      <div className="mt-8 h-px w-full bg-hairline" />

      <div className="mt-6">
        <p className="type-eyebrow">Preço</p>
        <div className="mt-2">
          <PriceRow offer={offer} />
        </div>
      </div>

      {offer.checkout_platform?.trim() && (
        <div className="mt-6">
          <p className="type-eyebrow">Checkout</p>
          <div className="mt-2">
            <PlatformBadge name={offer.checkout_platform} />
          </div>
        </div>
      )}

      <dl className="mt-6 space-y-5">
        <div>
          <dt className="type-eyebrow">Funil</dt>
          <dd className="mt-1 break-words text-base text-fg">{offer.funnel?.trim() || "—"}</dd>
        </div>
        <div>
          <dt className="type-eyebrow">Início</dt>
          <dd className="mt-1 type-caption text-fg">{formatDateBR(offer.earliest_start)}</dd>
        </div>
      </dl>

      {hook && (
        <div className="mt-6">
          <p className="type-eyebrow">Gancho do anúncio</p>
          <p
            className={cn(
              "mt-2 whitespace-pre-wrap break-words text-base text-fg-secondary",
              !expanded && longHook && "line-clamp-8",
            )}
          >
            {hook}
          </p>
          {longHook && !expanded && (
            <button
              type="button"
              className="mt-2 min-h-11 text-sm text-fg hover:text-accent"
              onClick={() => setExpanded(true)}
            >
              Ver mais
            </button>
          )}
        </div>
      )}

      <div className="mt-8 flex flex-col gap-3">
        {offer.ad_library_url && (
          <a
            href={offer.ad_library_url}
            target="_blank"
            rel="noopener noreferrer"
            className={primaryClass}
          >
            Ver na Biblioteca de Anúncios
          </a>
        )}
        {offer.landing_url && (
          <a
            href={offer.landing_url}
            target="_blank"
            rel="noopener noreferrer"
            className={ghostClass}
          >
            Abrir página de vendas
          </a>
        )}
        {offer.checkout_url && (
          <a
            href={offer.checkout_url}
            target="_blank"
            rel="noopener noreferrer"
            className={ghostClass}
          >
            Abrir checkout
          </a>
        )}
      </div>
    </div>
  );
}

function Metric({
  label,
  value,
  small = false,
}: {
  label: string;
  value: string;
  small?: boolean;
}) {
  return (
    <div className="min-w-0">
      <p className="type-eyebrow">{label}</p>
      <p className={cn("mt-2 break-words text-fg", small ? "text-base" : "type-num text-2xl")}>
        {value}
      </p>
    </div>
  );
}

export function OfferDetail({
  offer,
  mobile,
  onClose,
}: {
  offer: Offer | null;
  mobile: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!offer || mobile) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [offer, mobile, onClose]);

  if (!offer) return null;

  if (mobile) {
    return (
      <Drawer open shouldScaleBackground={false} onOpenChange={(open) => !open && onClose()}>
        <DrawerContent className="max-h-[92svh] rounded-t-[28px] border-hairline bg-surface-1 px-5 pb-[calc(24px+env(safe-area-inset-bottom))]">
          <button
            type="button"
            aria-label="Fechar"
            onClick={onClose}
            className="absolute right-3 top-3 z-10 grid size-11 place-items-center rounded-full text-fg-muted hover:bg-surface-2 hover:text-fg"
          >
            <X className="size-5" />
          </button>
          <div className="overflow-y-auto overflow-x-hidden pt-2">
            <DetailBody offer={offer} />
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <div className="fixed inset-0 z-50">
      <button
        type="button"
        className="absolute inset-0 bg-black/60"
        aria-label="Fechar"
        onClick={onClose}
      />
      <aside className="absolute inset-y-0 right-0 flex w-[min(460px,100%)] flex-col border-l border-hairline bg-surface-1 shadow-card">
        <div className="flex justify-end p-3">
          <button
            type="button"
            aria-label="Fechar"
            onClick={onClose}
            className="grid size-11 place-items-center rounded-full text-fg-muted hover:bg-surface-2 hover:text-fg"
          >
            <X className="size-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-6 pb-12">
          <DetailBody offer={offer} />
        </div>
      </aside>
    </div>
  );
}
