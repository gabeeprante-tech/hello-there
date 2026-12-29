import { useEffect } from "react";
import { Bookmark, ChevronLeft, ChevronRight } from "lucide-react";

import { SheetClose } from "@/components/app/sheet-close";
import { useSavedOffers } from "@/hooks/use-saved-offers";
import { useScrollLock } from "@/hooks/use-scroll-lock";
import { ScaleTierBadge } from "@/components/app/scale-tier-badge";
import { formatDateBR, formatInt } from "@/lib/offers";
import { activeAdsLabel } from "@/lib/scale-tier";
import {
  formatMoney,
  isVerifiedPrice,
  monthsRunningLabel,
  watchUrl,
  type TileOffer,
} from "@/lib/minely";
import { cn } from "@/lib/utils";

export function OfferDrawer({
  offer,
  offers,
  onOfferChange,
  onClose,
}: {
  offer: TileOffer;
  offers?: TileOffer[];
  onOfferChange?: (offer: TileOffer) => void;
  onClose: () => void;
}) {
  useScrollLock(true);
  const saved = useSavedOffers();
  const list = offers && offers.length > 0 ? offers : [offer];
  const index = Math.max(
    0,
    list.findIndex((item) => item.page_id === offer.page_id),
  );
  const canBrowse = list.length > 1 && onOfferChange != null;
  const bookmarked = saved.has(offer.page_id);

  function move(delta: number) {
    if (!canBrowse || !onOfferChange) return;
    const next = list[(index + delta + list.length) % list.length];
    if (next) onOfferChange(next);
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)
      ) {
        return;
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        move(-1);
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        move(1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const price = isVerifiedPrice(offer.price_status)
    ? formatMoney(offer.verified_price ?? offer.price, offer.currency)
    : null;
  const adUrl = watchUrl(offer);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Fechar janela"
        data-backdrop="true"
        className="absolute inset-0 bg-black/60"
        onClick={onClose}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={offer.offer_name}
        className="relative flex h-full max-h-[100dvh] w-[calc(100%-3rem)] min-w-0 max-w-[460px] flex-col overflow-hidden border-l border-hairline bg-bg shadow-card"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex shrink-0 items-start justify-between gap-3 px-5 pb-3 pt-5">
          <div className="min-w-0">
            <p className="type-eyebrow">{offer.niche || "Nicho em aberto"}</p>
            <h2 className="mt-1 text-2xl font-semibold leading-tight text-fg">
              {offer.offer_name}
            </h2>
            <p className="mt-1 text-sm text-fg-secondary">{offer.advertiser || "Anunciante"}</p>
            {offer.active_ads != null && (
              <div className="mt-3 flex items-center gap-2">
                <p>
                  <span className="text-lg font-semibold tabular-nums text-fg">
                    {formatInt(offer.active_ads)}
                  </span>{" "}
                  <span className="text-xs text-fg-muted">{activeAdsLabel(offer.active_ads)}</span>
                </p>
                <ScaleTierBadge activeAds={offer.active_ads} />
              </div>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {canBrowse && (
              <>
                <button
                  type="button"
                  aria-label="Oferta anterior"
                  className="grid size-10 place-items-center rounded-full text-fg-secondary hover:bg-surface-2 hover:text-fg"
                  onClick={() => move(-1)}
                >
                  <ChevronLeft aria-hidden="true" className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label="Próxima oferta"
                  className="grid size-10 place-items-center rounded-full text-fg-secondary hover:bg-surface-2 hover:text-fg"
                  onClick={() => move(1)}
                >
                  <ChevronRight aria-hidden="true" className="size-4" />
                </button>
              </>
            )}
            <button
              type="button"
              aria-label={bookmarked ? "Remover das salvas" : "Salvar oferta"}
              aria-pressed={bookmarked}
              className={cn(
                "inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm",
                bookmarked ? "bg-accent text-on-accent" : "text-fg-secondary hover:bg-surface-2",
              )}
              onClick={() => saved.toggle(offer.page_id)}
            >
              <Bookmark
                aria-hidden="true"
                className="size-3.5"
                fill={bookmarked ? "currentColor" : "none"}
              />
              {bookmarked ? "Salva" : "Salvar"}
            </button>
            <SheetClose onClose={onClose} />
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          {offer.ad_copy && (
            <p className="mt-5 whitespace-pre-wrap text-base leading-relaxed text-fg">
              {offer.ad_copy}
            </p>
          )}

          <dl className="mt-6 grid grid-cols-2 gap-3 text-sm">
            <Meta label="Anúncios ativos" value={formatInt(offer.active_ads)} />
            <Meta label="Tempo no ar" value={monthsRunningLabel(offer.months_running)} />
            <Meta label="No ar desde" value={formatDateBR(offer.earliest_start)} />
            <Meta label="Funil" value={offer.funnel || "—"} />
            <Meta label="Checkout" value={offer.checkout_platform || "—"} />
            <Meta label="Preço" value={price || "Sem preço conferido"} />
            <Meta label="Visto em buscas" value={formatInt(offer.distinct_searches)} />
            <Meta
              label="Índice de calor"
              value={offer.hot_score == null ? "—" : formatInt(Math.round(offer.hot_score))}
            />
          </dl>

          {offer.face_dependent && (
            <p className="mt-4 text-sm text-fg-secondary">
              Rosto no criativo: {offer.face_dependent}
            </p>
          )}

          {offer.sample_creatives.length > 0 && (
            <div className="mt-6">
              <p className="type-eyebrow">Criativos</p>
              <div className="mt-3 grid gap-3">
                {offer.sample_creatives.map((creative, creativeIndex) => (
                  <figure
                    key={`${creative.thumb_url ?? "copy"}-${creativeIndex}`}
                    className="overflow-hidden rounded-lg border border-hairline"
                  >
                    {creative.thumb_url && (
                      <img
                        src={creative.thumb_url}
                        alt=""
                        className="max-h-[280px] w-full object-cover"
                        onError={(event) => {
                          event.currentTarget.style.display = "none";
                        }}
                      />
                    )}
                    {creative.copy && (
                      <figcaption className="p-3 text-sm text-fg-secondary">
                        {creative.copy}
                      </figcaption>
                    )}
                  </figure>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-col gap-2">
            {adUrl && (
              <a
                href={adUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-11 items-center justify-center rounded-full bg-accent px-4 text-sm font-medium text-on-accent"
              >
                Ver anúncio
              </a>
            )}
            {offer.landing_url && (
              <a
                href={offer.landing_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-11 items-center justify-center rounded-full border border-hairline px-4 text-sm text-fg"
              >
                Página de vendas
              </a>
            )}
            {offer.checkout_url && (
              <a
                href={offer.checkout_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-11 items-center justify-center rounded-full border border-hairline px-4 text-sm text-fg-secondary"
              >
                Abrir checkout
              </a>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-surface-1 px-3 py-2">
      <dt className="text-xs text-fg-muted">{label}</dt>
      <dd className="mt-1 text-fg">{value}</dd>
    </div>
  );
}
