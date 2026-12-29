import { useEffect, useMemo, useRef, useState } from "react";
import { Bookmark, ChevronLeft, ChevronRight } from "lucide-react";

import { OfferDrawer } from "@/components/app/offer-drawer";
import { platformDot } from "@/components/product/offer-card";
import { useSavedOffers } from "@/hooks/use-saved-offers";
import { ScaleTierBadge } from "@/components/app/scale-tier-badge";
import { formatInt } from "@/lib/offers";
import { activeAdsLabel, getScaleTier } from "@/lib/scale-tier";
import {
  formatMoney,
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

function mediaLabel(media: string | null | undefined): string | null {
  if (media === "video") return "▶ Vídeo";
  if (media === "carousel") return "Carrossel";
  if (media === "image") return "Imagem";
  return null;
}

export function OfferTile({
  offer,
  fresh,
  siblings,
}: {
  offer: TileOffer;
  fresh?: boolean;
  siblings?: TileOffer[];
}) {
  const [open, setOpen] = useState(false);
  const [activeId, setActiveId] = useState(offer.page_id);
  const [slide, setSlide] = useState(0);
  const [failed, setFailed] = useState<Record<number, boolean>>({});
  const [loaded, setLoaded] = useState<Record<number, boolean>>({});
  const saved = useSavedOffers();
  const imageRef = useRef<HTMLImageElement>(null);
  const slides = useMemo(() => slidesFor(offer), [offer]);
  const current = slides[slide] ?? null;
  const thumb = current?.thumb_url && !failed[slide] ? current.thumb_url : null;
  const media = current?.media_type ?? offer.creative_type;
  const price = isVerifiedPrice(offer.price_status)
    ? formatMoney(offer.verified_price ?? offer.price, offer.currency)
    : null;
  const adUrl = current?.ad_url ?? watchUrl(offer);
  const tier = getScaleTier(offer.active_ads);
  const bookmarked = saved.has(offer.page_id);
  const drawerOffers = siblings && siblings.length > 0 ? siblings : [offer];
  const drawerOffer = drawerOffers.find((item) => item.page_id === activeId) ?? offer;
  useEffect(() => {
    const node = imageRef.current;
    if (node?.complete && node.naturalWidth > 0) {
      setLoaded((prev) => (prev[slide] ? prev : { ...prev, [slide]: true }));
    }
  }, [slide, thumb]);
  const intel = [offer.checkout_platform, price, monthsRunningLabel(offer.months_running)].filter(
    (value): value is string => Boolean(value),
  );

  function step(delta: number) {
    if (slides.length < 2) return;
    setSlide((index) => (index + delta + slides.length) % slides.length);
  }

  function openDrawer() {
    setActiveId(offer.page_id);
    setOpen(true);
  }

  return (
    <article
      className={cn(
        "offer-tile group flex min-w-0 max-w-full cursor-pointer flex-col overflow-hidden rounded-xl border border-hairline bg-surface-1 shadow-card transition-[border-color,box-shadow]",
        tier?.id === "hot" && "offer-tile-hot hover:border-[#fb923c]/40",
        fresh && "offer-tile-fresh",
      )}
      onClick={openDrawer}
    >
      <div className="relative bg-[#0c0c0e]">
        {thumb ? (
          <button
            type="button"
            className="relative block w-full"
            onClick={(event) => {
              event.stopPropagation();
              openDrawer();
            }}
            aria-label="Abrir detalhes do criativo"
          >
            {!loaded[slide] && <span className="offer-tile-shimmer absolute inset-0" />}
            <img
              ref={imageRef}
              src={thumb}
              alt=""
              className="aspect-[4/5] max-h-[340px] w-full object-cover"
              onLoad={() => setLoaded((prev) => ({ ...prev, [slide]: true }))}
              onError={() => setFailed((prev) => ({ ...prev, [slide]: true }))}
            />
          </button>
        ) : (
          <FallbackStage offer={offer} adUrl={adUrl} />
        )}

        {slides.length > 1 && (
          <div className="pointer-events-none absolute inset-x-2 top-2 flex gap-1">
            {slides.map((item, index) => (
              <span
                key={`${item.thumb_url ?? "slide"}-${index}`}
                className={cn(
                  "h-0.5 flex-1 rounded-full",
                  index === slide ? "bg-white" : "bg-white/35",
                )}
              />
            ))}
          </div>
        )}

        <div className="absolute right-2 top-4 flex items-center gap-1.5">
          {mediaLabel(media) && (
            <span className="inline-flex h-7 items-center rounded-full bg-black/55 px-2.5 text-xs text-white backdrop-blur-md">
              {mediaLabel(media)}
            </span>
          )}
          <button
            type="button"
            aria-label={bookmarked ? "Remover das salvas" : "Salvar oferta"}
            aria-pressed={bookmarked}
            className={cn(
              "grid size-8 place-items-center rounded-full backdrop-blur-md",
              bookmarked ? "bg-accent text-on-accent" : "bg-black/55 text-white",
            )}
            onClick={(event) => {
              event.stopPropagation();
              saved.toggle(offer.page_id);
            }}
          >
            <Bookmark
              aria-hidden="true"
              className="size-3.5"
              fill={bookmarked ? "currentColor" : "none"}
            />
          </button>
        </div>

        {slides.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Criativo anterior"
              className="absolute left-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white opacity-100 backdrop-blur-md md:opacity-0 md:group-hover:opacity-100"
              onClick={(event) => {
                event.stopPropagation();
                step(-1);
              }}
            >
              <ChevronLeft aria-hidden="true" className="size-4" />
            </button>
            <button
              type="button"
              aria-label="Próximo criativo"
              className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white opacity-100 backdrop-blur-md md:opacity-0 md:group-hover:opacity-100"
              onClick={(event) => {
                event.stopPropagation();
                step(1);
              }}
            >
              <ChevronRight aria-hidden="true" className="size-4" />
            </button>
          </>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col px-3.5 py-3">
        {offer.active_ads != null && (
          <div className="mb-2.5 flex items-end justify-between gap-2 border-b border-white/[0.06] pb-2.5">
            <p className="min-w-0 leading-none">
              <span className="block text-[17px] font-semibold tabular-nums text-fg">
                {formatInt(offer.active_ads)}
              </span>
              <span className="mt-1 block text-xs text-fg-muted">
                {activeAdsLabel(offer.active_ads)}
              </span>
            </p>
            <ScaleTierBadge activeAds={offer.active_ads} />
          </div>
        )}
        <div className="flex min-w-0 items-center gap-2">
          <Avatar name={offer.advertiser} src={offer.page_avatar_url} />
          <p className="min-w-0 truncate text-sm text-fg">{offer.advertiser || "Anunciante"}</p>
          {offer.niche && (
            <span className="ml-auto max-w-[42%] truncate rounded-full bg-surface-2 px-2 py-0.5 text-[11px] text-fg-secondary">
              {offer.niche}
            </span>
          )}
        </div>
        <div className="mt-2 flex items-start justify-between gap-2">
          <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug text-fg">
            {offer.offer_name}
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
        <p className="mt-1.5 flex min-w-0 flex-wrap items-center gap-x-1.5 text-xs text-fg-secondary">
          {offer.checkout_platform && (
            <span className="inline-flex items-center gap-1.5">
              <span
                className="size-1.5 rounded-full"
                style={{ background: platformDot(offer.checkout_platform) }}
              />
              {offer.checkout_platform}
            </span>
          )}
          {intel
            .filter((value) => value !== offer.checkout_platform)
            .map((value, index) => (
              <span key={value} className="inline-flex items-center gap-1.5">
                {(offer.checkout_platform || index > 0) && <span aria-hidden="true">·</span>}
                {value}
              </span>
            ))}
        </p>
        {offer.ad_copy && (
          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-fg-secondary">
            {offer.ad_copy}
          </p>
        )}
      </div>

      {open && (
        <OfferDrawer
          offer={drawerOffer}
          offers={drawerOffers}
          onOfferChange={(next) => setActiveId(next.page_id)}
          onClose={() => setOpen(false)}
        />
      )}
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
        className="size-7 shrink-0 rounded-full object-cover"
        onError={() => setFailed(true)}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="grid size-7 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,#5b8cff,#9bb8ff)] text-[10px] font-semibold text-[#0a0a0b]"
    >
      {initials(name)}
    </span>
  );
}

function FallbackStage({ offer, adUrl }: { offer: TileOffer; adUrl: string | null }) {
  return (
    <div className="flex aspect-[4/5] max-h-[340px] flex-col justify-end bg-[radial-gradient(circle_at_20%_0%,rgba(91,140,255,0.28),transparent_46%),linear-gradient(180deg,#17171c,#0c0c0e)] p-5">
      <p className="type-eyebrow text-fg-muted">{offer.funnel || "Criativo ainda sem prévia"}</p>
      {adUrl && (
        <a
          href={adUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-4 inline-flex h-10 items-center justify-center rounded-lg bg-white px-4 text-sm font-medium text-black"
          onClick={(event) => event.stopPropagation()}
        >
          Abrir criativo na Biblioteca
        </a>
      )}
    </div>
  );
}
