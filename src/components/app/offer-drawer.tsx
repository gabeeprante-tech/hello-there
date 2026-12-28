import { useEffect } from "react";

import { SheetClose } from "@/components/app/sheet-close";
import { useScrollLock } from "@/hooks/use-scroll-lock";
import { formatDateBR, formatInt } from "@/lib/offers";
import {
  formatMoney,
  isVerifiedPrice,
  monthsRunningLabel,
  watchUrl,
  type TileOffer,
} from "@/lib/minely";

export function OfferDrawer({ offer, onClose }: { offer: TileOffer; onClose: () => void }) {
  useScrollLock(true);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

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
          </div>
          <SheetClose onClose={onClose} />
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
                {offer.sample_creatives.map((creative, index) => (
                  <figure
                    key={`${creative.thumb_url ?? "copy"}-${index}`}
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
