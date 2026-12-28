import { formatInt } from "@/lib/offers";
import { formatMoney, type TileOffer } from "@/lib/minely";
import { cn } from "@/lib/utils";

export function OfferTile({ offer, fresh }: { offer: TileOffer; fresh?: boolean }) {
  const price = formatMoney(offer.verified_price, offer.currency);
  const heat = offer.hot_score == null ? null : Math.max(0, Math.min(100, offer.hot_score));

  return (
    <article
      className={cn(
        "offer-tile rounded-lg border border-hairline bg-surface-1 p-4 shadow-card",
        fresh && "offer-tile-fresh",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="type-eyebrow truncate">{offer.niche || "Nicho em aberto"}</p>
          <h3 className="mt-1 text-lg font-semibold leading-snug text-fg">{offer.offer_name}</h3>
          <p className="mt-1 truncate text-sm text-fg-secondary">
            {offer.advertiser || "Anunciante não informado"}
          </p>
        </div>
        {offer.status === "provisional" && (
          <span className="shrink-0 rounded-full bg-warning-soft px-2 py-1 type-caption text-warning">
            provisória
          </span>
        )}
        {offer.status === "final" && (
          <span className="shrink-0 rounded-full bg-success-soft px-2 py-1 type-caption text-success">
            confirmada
          </span>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {price && (
          <span className="inline-flex h-7 items-center rounded-full bg-success-soft px-2.5 type-caption text-success">
            {price}
          </span>
        )}
        {offer.distinct_searches != null && (
          <span className="inline-flex h-7 items-center rounded-full bg-surface-2 px-2.5 type-caption text-fg-secondary">
            em alta · {formatInt(offer.distinct_searches)} buscas
          </span>
        )}
        {offer.active_ads != null && (
          <span className="inline-flex h-7 items-center rounded-full bg-surface-2 px-2.5 type-caption text-fg-secondary">
            {formatInt(offer.active_ads)} anúncios ativos
          </span>
        )}
        {offer.months_running != null && (
          <span className="inline-flex h-7 items-center rounded-full bg-surface-2 px-2.5 type-caption text-fg-secondary">
            {formatInt(offer.months_running)} meses no ar
          </span>
        )}
      </div>

      {heat != null && (
        <div className="mt-4">
          <div className="flex items-center justify-between text-xs text-fg-muted">
            <span>Índice de calor</span>
            <span className="type-num text-fg">{formatInt(Math.round(heat))}</span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-3">
            <div className="h-full rounded-full bg-accent" style={{ width: `${heat}%` }} />
          </div>
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-3 text-sm">
        {offer.landing_url && (
          <a
            href={offer.landing_url}
            target="_blank"
            rel="noreferrer"
            className="text-accent hover:text-accent-hover"
          >
            Abrir página
          </a>
        )}
        {offer.ad_library_url && (
          <a
            href={offer.ad_library_url}
            target="_blank"
            rel="noreferrer"
            className="text-fg-secondary hover:text-fg"
          >
            Ver anúncios
          </a>
        )}
      </div>
    </article>
  );
}
