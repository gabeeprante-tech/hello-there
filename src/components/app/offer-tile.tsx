import { useMemo, useState } from "react";

import { OfferDrawer } from "@/components/app/offer-drawer";
import { platformDot } from "@/components/product/offer-card";
import { formatInt } from "@/lib/offers";
import {
  formatMoney,
  isTrending,
  isVerifiedPrice,
  monthsRunningLabel,
  watchUrl,
  type SampleCreative,
  type TileOffer,
} from "@/lib/minely";
import { cn } from "@/lib/utils";

function initials(name: string | null): string {
  const parts = (name ?? "A").trim().split(/\s+/).slice(0, 2);
  return parts.map((part) => part[0]?.toUpperCase() ?? "").join("") || "A";
}

function slidesFor(offer: TileOffer): SampleCreative[] {
  if (offer.sample_creatives.length > 0) return offer.sample_creatives;
  if (!offer.creative_thumb_url) return [];
  return [
    {
      thumb_url: offer.creative_thumb_url,
      media_type: offer.creative_type,
      ad_url: watchUrl(offer),
      copy: offer.ad_copy,
    },
  ];
}

export function OfferTile({ offer, fresh }: { offer: TileOffer; fresh?: boolean }) {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [slide, setSlide] = useState(0);
  const [failed, setFailed] = useState<Record<number, boolean>>({});
  const [loaded, setLoaded] = useState<Record<number, boolean>>({});
  const slides = useMemo(() => slidesFor(offer), [offer]);
  const current = slides[slide] ?? null;
  const thumb = current?.thumb_url && !failed[slide] ? current.thumb_url : null;
  const media = current?.media_type ?? offer.creative_type;
  const price = isVerifiedPrice(offer.price_status)
    ? formatMoney(offer.verified_price ?? offer.price, offer.currency)
    : null;
  const adUrl = current?.ad_url ?? watchUrl(offer);
  const copy = offer.ad_copy;

  function step(delta: number) {
    if (slides.length < 2) return;
    setSlide((index) => (index + delta + slides.length) % slides.length);
  }

  return (
    <article
      className={cn(
        "offer-tile flex min-w-0 max-w-full cursor-pointer flex-col overflow-hidden rounded-xl border border-hairline bg-surface-1 shadow-card",
        fresh && "offer-tile-fresh",
      )}
      onClick={() => setOpen(true)}
    >
      <header className="flex items-start gap-3 px-4 pb-3 pt-4">
        <Avatar name={offer.advertiser} src={offer.page_avatar_url} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="truncate text-[15px] font-semibold text-fg">
              {offer.advertiser || "Anunciante"}
            </h3>
            {fresh && (
              <span className="shrink-0 rounded-full bg-accent/15 px-2 py-0.5 type-caption text-accent">
                Encontrada agora
              </span>
            )}
            {offer.status === "provisional" && !fresh && (
              <span className="shrink-0 rounded-full bg-warning-soft px-2 py-0.5 type-caption text-warning">
                provisória
              </span>
            )}
          </div>
          <p className="mt-0.5 truncate text-xs text-fg-muted">
            {offer.niche || "Nicho em aberto"} · Patrocinado · Biblioteca
          </p>
        </div>
      </header>

      <div className="flex flex-wrap gap-1.5 px-4 pb-3">
        {offer.active_ads != null && (
          <span className="rounded-full bg-fg px-2.5 py-1 text-xs font-medium text-bg">
            {formatInt(offer.active_ads)} ativos
          </span>
        )}
        <span className="rounded-full bg-surface-3 px-2.5 py-1 text-xs text-fg">
          {monthsRunningLabel(offer.months_running)}
        </span>
        {isTrending(offer) && (
          <span className="rounded-full bg-warning-soft px-2.5 py-1 text-xs text-warning">
            Em alta
            {offer.distinct_searches != null
              ? ` · ${formatInt(offer.distinct_searches)} buscas`
              : ""}
          </span>
        )}
      </div>

      {copy && (
        <div className="px-4 pb-3">
          <p
            className={cn("text-sm leading-relaxed text-fg-secondary", !expanded && "line-clamp-3")}
          >
            {copy}
          </p>
          {copy.length > 140 && (
            <button
              type="button"
              className="mt-1 text-sm font-medium text-fg"
              onClick={(event) => {
                event.stopPropagation();
                setExpanded((value) => !value);
              }}
            >
              {expanded ? "Ver menos" : "Ver mais"}
            </button>
          )}
        </div>
      )}

      <div className="relative bg-[#0c0c0e]">
        {thumb ? (
          <button
            type="button"
            className="relative block w-full"
            onClick={(event) => {
              event.stopPropagation();
              setOpen(true);
            }}
            aria-label="Abrir detalhes do criativo"
          >
            {!loaded[slide] && <span className="absolute inset-0 animate-pulse bg-surface-2" />}
            <img
              src={thumb}
              alt=""
              className="aspect-[4/5] max-h-[420px] w-full object-cover"
              onLoad={() => setLoaded((prev) => ({ ...prev, [slide]: true }))}
              onError={() => setFailed((prev) => ({ ...prev, [slide]: true }))}
            />
            {media === "video" && (
              <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-md bg-black/75 px-2 py-1 text-xs text-white">
                <span aria-hidden="true">▶</span>
                Vídeo
              </span>
            )}
          </button>
        ) : (
          <FallbackStage offer={offer} adUrl={adUrl} />
        )}

        {slides.length > 1 && (
          <div className="absolute inset-x-0 bottom-3 flex items-center justify-center gap-2">
            <button
              type="button"
              aria-label="Criativo anterior"
              className="grid min-h-10 min-w-10 place-items-center rounded-full bg-black/65 text-white"
              onClick={(event) => {
                event.stopPropagation();
                step(-1);
              }}
            >
              ‹
            </button>
            <div className="flex gap-1.5">
              {slides.map((item, index) => (
                <button
                  key={`${item.thumb_url ?? "slide"}-${index}`}
                  type="button"
                  aria-label={`Criativo ${index + 1}`}
                  className="grid min-h-10 min-w-10 place-items-center"
                  onClick={(event) => {
                    event.stopPropagation();
                    setSlide(index);
                  }}
                >
                  <span
                    className={cn(
                      "size-2 rounded-full",
                      index === slide ? "bg-white" : "bg-white/40",
                    )}
                  />
                </button>
              ))}
            </div>
            <button
              type="button"
              aria-label="Próximo criativo"
              className="grid min-h-10 min-w-10 place-items-center rounded-full bg-black/65 text-white"
              onClick={(event) => {
                event.stopPropagation();
                step(1);
              }}
            >
              ›
            </button>
          </div>
        )}
      </div>

      <footer className="mt-auto border-t border-hairline px-4 py-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-fg">{offer.offer_name}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {price && (
                <span className="rounded-full bg-success-soft px-2 py-0.5 text-xs text-success">
                  {price}
                </span>
              )}
              {offer.checkout_platform && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-2 py-0.5 text-xs text-fg-secondary">
                  <span
                    className="size-1.5 rounded-full"
                    style={{ background: platformDot(offer.checkout_platform) }}
                  />
                  {offer.checkout_platform}
                </span>
              )}
            </div>
          </div>
          {offer.cta_text && (
            <span className="shrink-0 rounded-md bg-surface-3 px-2 py-1 text-xs text-fg">
              {offer.cta_text}
            </span>
          )}
        </div>
        {(adUrl || offer.landing_url) && (
          <div className="mt-3 grid grid-cols-2 gap-2">
            {adUrl && (
              <a
                href={adUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 items-center justify-center rounded-lg bg-accent text-sm font-medium text-on-accent"
                onClick={(event) => event.stopPropagation()}
              >
                Ver anúncio
              </a>
            )}
            {offer.landing_url && (
              <a
                href={offer.landing_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 items-center justify-center rounded-lg border border-hairline text-sm text-fg"
                onClick={(event) => event.stopPropagation()}
              >
                Página de vendas
              </a>
            )}
          </div>
        )}
      </footer>

      {open && <OfferDrawer offer={offer} onClose={() => setOpen(false)} />}
    </article>
  );
}

function Avatar({ name, src }: { name: string | null; src: string | null }) {
  const [failed, setFailed] = useState(false);
  if (src && !failed) {
    return (
      <img
        src={src}
        alt=""
        className="size-10 shrink-0 rounded-full object-cover"
        onError={() => setFailed(true)}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="grid size-10 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,#5b8cff,#f0c36a)] text-xs font-semibold text-[#0a0a0b]"
    >
      {initials(name)}
    </span>
  );
}

function FallbackStage({ offer, adUrl }: { offer: TileOffer; adUrl: string | null }) {
  return (
    <div className="flex aspect-[4/5] max-h-[420px] flex-col justify-end bg-[radial-gradient(circle_at_20%_0%,rgba(91,140,255,0.28),transparent_46%),linear-gradient(180deg,#17171c,#0c0c0e)] p-5">
      <p className="type-eyebrow text-fg-muted">{offer.funnel || "Criativo ainda sem prévia"}</p>
      <p className="mt-2 text-2xl font-semibold leading-tight text-fg">{offer.offer_name}</p>
      {offer.checkout_platform && (
        <p className="mt-2 text-sm text-fg-secondary">Checkout · {offer.checkout_platform}</p>
      )}
      {offer.ad_copy && (
        <p className="mt-4 line-clamp-4 text-sm leading-relaxed text-fg-secondary">
          “{offer.ad_copy}”
        </p>
      )}
      {adUrl && (
        <a
          href={adUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-5 inline-flex h-10 items-center justify-center rounded-lg bg-white px-4 text-sm font-medium text-black"
          onClick={(event) => event.stopPropagation()}
        >
          Abrir criativo na Biblioteca
        </a>
      )}
    </div>
  );
}
