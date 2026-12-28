import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  BadgeDollarSign,
  Bookmark,
  Clock,
  Flame,
  GalleryHorizontalEnd,
  Image,
  LayoutGrid,
  Play,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Tag,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";

import { OfferTile } from "@/components/app/offer-tile";
import { SheetClose } from "@/components/app/sheet-close";
import { MinelySelect } from "@/components/product/minely-select";
import { primaryClass } from "@/components/product/ui";
import { useSavedOffers } from "@/hooks/use-saved-offers";
import { useScrollLock } from "@/hooks/use-scroll-lock";
import { hotToTile, isVerifiedPrice, type HotOffer, type TileOffer } from "@/lib/minely";
import { formatInt, normalize } from "@/lib/offers";
import { getScaleTier, type ScaleTierId } from "@/lib/scale-tier";
import { cn } from "@/lib/utils";

type SortKey = "hot" | "ads" | "months" | "recent";
type MediaKey = "all" | "video" | "image" | "carousel";
type Density = 3 | 4;

const DENSITY_KEY = "minely:feed-density:v1";

const SORTS: { id: SortKey; label: string; icon: LucideIcon }[] = [
  { id: "hot", label: "Mais quentes", icon: Flame },
  { id: "ads", label: "Mais anúncios ativos", icon: TrendingUp },
  { id: "months", label: "Mais tempo rodando", icon: Clock },
  { id: "recent", label: "Mais recentes", icon: Sparkles },
];

const MEDIA: { id: MediaKey; label: string; icon: LucideIcon }[] = [
  { id: "all", label: "Todos", icon: LayoutGrid },
  { id: "video", label: "Vídeo", icon: Play },
  { id: "image", label: "Imagem", icon: Image },
  { id: "carousel", label: "Carrossel", icon: GalleryHorizontalEnd },
];

function stamp(value: string | null): number {
  if (!value) return 0;
  const time = Date.parse(value);
  return Number.isNaN(time) ? 0 : time;
}

function mediaOf(offer: TileOffer): "video" | "image" | "carousel" | "other" {
  const type = offer.creative_type ?? offer.sample_creatives[0]?.media_type ?? null;
  if (type === "video") return "video";
  if (type === "carousel") return "carousel";
  if (type === "image") return "image";
  return "other";
}

function readDensity(): Density {
  if (typeof window === "undefined") return 3;
  return window.localStorage.getItem(DENSITY_KEY) === "4" ? 4 : 3;
}

export function HotFeed({
  offers,
  loading,
  error,
  initialNiche,
  onMineQuery,
}: {
  offers: HotOffer[];
  loading: boolean;
  error: string | null;
  initialNiche?: string | undefined;
  onMineQuery?: (idea: string) => void;
}) {
  const [query, setQuery] = useState(initialNiche ?? "");
  const [niche, setNiche] = useState<string | null>(null);
  const [sort, setSort] = useState<SortKey>("hot");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [tier, setTier] = useState<ScaleTierId | null>(null);
  const [savedOnly, setSavedOnly] = useState(false);
  const [media, setMedia] = useState<MediaKey>("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [density, setDensity] = useState<Density>(3);
  const saved = useSavedOffers();
  useScrollLock(filtersOpen);

  useEffect(() => {
    setDensity(readDensity());
  }, []);

  useEffect(() => {
    if (!filtersOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (document.querySelector("[data-minely-select-content]")) return;
      setFiltersOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [filtersOpen]);

  const activeFilters =
    (niche ? 1 : 0) +
    (verifiedOnly ? 1 : 0) +
    (tier ? 1 : 0) +
    (savedOnly ? 1 : 0) +
    (media !== "all" ? 1 : 0) +
    (sort !== "hot" ? 1 : 0);

  const tiles = useMemo(() => offers.map(hotToTile), [offers]);

  const niches = useMemo(() => {
    const counts = new Map<string, { name: string; count: number }>();
    for (const offer of tiles) {
      const name = offer.niche?.trim();
      if (!name) continue;
      const key = normalize(name);
      const current = counts.get(key);
      if (current) current.count += 1;
      else counts.set(key, { name, count: 1 });
    }
    return [...counts.values()];
  }, [tiles]);

  const pulse = useMemo(() => {
    const ads = tiles.reduce((sum, offer) => sum + (offer.active_ads ?? 0), 0);
    return { offers: tiles.length, ads, niches: niches.length };
  }, [tiles, niches.length]);

  const visible = useMemo(() => {
    const q = normalize(query);
    const filtered = tiles.filter((offer) => {
      if (niche && normalize(offer.niche ?? "") !== normalize(niche)) return false;
      if (verifiedOnly && !isVerifiedPrice(offer.price_status)) return false;
      if (tier && getScaleTier(offer.active_ads)?.id !== tier) return false;
      if (savedOnly && !saved.ids.includes(offer.page_id)) return false;
      if (media !== "all" && mediaOf(offer) !== media) return false;
      if (!q) return true;
      const hay = normalize(
        `${offer.offer_name} ${offer.advertiser ?? ""} ${offer.niche ?? ""} ${offer.ad_copy ?? ""}`,
      );
      return hay.includes(q);
    });
    return filtered.sort((a, b) => {
      if (sort === "ads") return (b.active_ads ?? -1) - (a.active_ads ?? -1);
      if (sort === "months") return (b.months_running ?? -1) - (a.months_running ?? -1);
      if (sort === "recent") return stamp(b.last_seen) - stamp(a.last_seen);
      return (b.hot_score ?? -1) - (a.hot_score ?? -1);
    });
  }, [tiles, query, niche, verifiedOnly, tier, savedOnly, saved.ids, media, sort]);

  const mineQuery = query.trim();
  const showMineBridge = Boolean(onMineQuery && mineQuery && visible.length <= 2);

  function chooseDensity(next: Density) {
    setDensity(next);
    window.localStorage.setItem(DENSITY_KEY, String(next));
  }

  function clearFilters() {
    setQuery("");
    setNiche(null);
    setVerifiedOnly(false);
    setTier(null);
    setSavedOnly(false);
    setMedia("all");
    setSort("hot");
  }

  return (
    <section>
      <div>
        <p className="type-eyebrow">Descoberta</p>
        <h1 className="type-h2 mt-2">Ofertas quentes</h1>
        <p className="mt-2 text-sm text-fg-secondary">
          {pulse.offers === 1
            ? "1 oferta escalada"
            : `${formatInt(pulse.offers)} ofertas escaladas`}
          {" · "}
          {formatInt(pulse.ads)} anúncios ativos
          {" · "}
          {pulse.niches === 1 ? "1 nicho" : `${formatInt(pulse.niches)} nichos`}
        </p>
      </div>

      <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
        <Chip active={niche == null} icon={LayoutGrid} onClick={() => setNiche(null)}>
          Todos
        </Chip>
        {niches.map((item) => (
          <Chip
            key={item.name}
            active={niche === item.name}
            icon={Tag}
            onClick={() => setNiche(item.name)}
          >
            {`${item.name} · ${formatInt(item.count)}`}
          </Chip>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Chip
          active={tier === "hot"}
          icon={Flame}
          onClick={() => setTier((value) => (value === "hot" ? null : "hot"))}
        >
          HOT
        </Chip>
        <Chip
          active={tier === "escalando"}
          icon={TrendingUp}
          onClick={() => setTier((value) => (value === "escalando" ? null : "escalando"))}
        >
          Escalando
        </Chip>
        <Chip
          active={tier === "tracao"}
          icon={Activity}
          onClick={() => setTier((value) => (value === "tracao" ? null : "tracao"))}
        >
          Tração
        </Chip>
        <Chip
          active={verifiedOnly}
          icon={BadgeDollarSign}
          onClick={() => setVerifiedOnly((value) => !value)}
        >
          Com preço
        </Chip>
        <Chip active={savedOnly} icon={Bookmark} onClick={() => setSavedOnly((value) => !value)}>
          {saved.count > 0 ? `Salvas · ${formatInt(saved.count)}` : "Salvas"}
        </Chip>
        <div className="ml-auto hidden items-center gap-1 md:flex">
          <button
            type="button"
            className={cn(
              "h-9 rounded-full px-3 text-sm",
              density === 3
                ? "bg-accent text-on-accent"
                : "border border-hairline text-fg-secondary",
            )}
            onClick={() => chooseDensity(3)}
          >
            3 cols
          </button>
          <button
            type="button"
            className={cn(
              "h-9 rounded-full px-3 text-sm",
              density === 4
                ? "bg-accent text-on-accent"
                : "border border-hairline text-fg-secondary",
            )}
            onClick={() => chooseDensity(4)}
          >
            4 cols
          </button>
        </div>
      </div>

      <div className="static -mx-4 mt-4 border-y border-hairline bg-bg px-4 py-3 md:hidden">
        <div className="flex items-center gap-2">
          <label className="relative block min-w-0 flex-1">
            <span className="sr-only">Buscar no feed</span>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-muted"
            />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Filtrar ofertas"
              className="h-11 w-full min-w-0 max-w-full rounded-lg border border-hairline bg-surface-1 py-0 pl-10 pr-3 text-base text-fg placeholder:text-fg-muted focus:border-accent/60 focus:outline-none md:text-sm"
            />
          </label>
          <button
            type="button"
            className="inline-flex h-11 shrink-0 items-center gap-2 rounded-lg border border-hairline bg-surface-1 px-3 text-sm text-fg"
            aria-expanded={filtersOpen}
            onClick={() => setFiltersOpen(true)}
          >
            <SlidersHorizontal aria-hidden="true" className="size-4 shrink-0 text-fg-secondary" />
            Filtros
            {activeFilters > 0 && (
              <span className="grid size-5 place-items-center rounded-full bg-accent text-[11px] text-on-accent">
                {activeFilters}
              </span>
            )}
          </button>
        </div>
      </div>

      {filtersOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <button
            type="button"
            aria-label="Fechar janela"
            data-backdrop="true"
            className="absolute inset-0 bg-black/60"
            onClick={() => setFiltersOpen(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Filtros"
            className="absolute inset-x-0 bottom-0 flex max-h-[88dvh] flex-col overflow-hidden rounded-t-2xl border-t border-hairline bg-bg"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex shrink-0 items-center justify-between px-4 pb-2 pt-4">
              <h2 className="text-lg font-semibold text-fg">Filtros</h2>
              <SheetClose onClose={() => setFiltersOpen(false)} />
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <FilterFields sort={sort} media={media} onSort={setSort} onMedia={setMedia} />
            </div>
          </div>
        </div>
      )}

      <div className="sticky top-[7.4rem] z-20 -mx-8 mt-4 hidden border-y border-hairline bg-bg/95 px-8 py-3 backdrop-blur md:block">
        <div className="flex flex-col gap-3 lg:flex-row">
          <label className="relative block min-w-0 flex-1">
            <span className="sr-only">Buscar no feed</span>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-muted"
            />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Filtrar ofertas"
              className="h-11 w-full min-w-0 max-w-full rounded-lg border border-hairline bg-surface-1 py-0 pl-10 pr-3 text-base text-fg placeholder:text-fg-muted focus:border-accent/60 focus:outline-none md:text-sm"
            />
          </label>
          <div className="block lg:w-64">
            <MinelySelect
              label="Ordenar"
              value={sort}
              onValueChange={setSort}
              options={SORTS.map((item) => ({
                value: item.id,
                label: item.label,
                icon: item.icon,
              }))}
            />
          </div>
          <div className="block lg:w-52">
            <MinelySelect
              label="Formato"
              value={media}
              onValueChange={setMedia}
              options={MEDIA.map((item) => ({
                value: item.id,
                label: item.label,
                icon: item.icon,
              }))}
            />
          </div>
        </div>
      </div>

      {loading && (
        <div
          className={cn(
            "mt-6 grid grid-cols-1 gap-5 md:grid-cols-2",
            density === 4 ? "xl:grid-cols-4" : "xl:grid-cols-3",
          )}
          aria-hidden="true"
        >
          <div className="h-80 animate-pulse rounded-xl bg-surface-2" />
          <div className="h-80 animate-pulse rounded-xl bg-surface-2" />
          <div className="hidden h-80 animate-pulse rounded-xl bg-surface-2 md:block" />
        </div>
      )}
      {error && <p className="mt-8 text-sm text-warning">{error}</p>}

      {showMineBridge && (
        <div className="mt-6 rounded-xl border border-accent/30 bg-accent/10 px-5 py-5">
          <p className="text-sm text-fg-secondary">
            {visible.length === 0
              ? "Nenhuma oferta quente com esse filtro."
              : "Poucas ofertas com esse filtro."}
          </p>
          <button
            type="button"
            className={`${primaryClass} mt-4`}
            onClick={() => onMineQuery?.(mineQuery)}
          >
            {`Minerar "${mineQuery}" ao vivo →`}
          </button>
        </div>
      )}

      {!loading && !error && visible.length === 0 && !showMineBridge && (
        <div className="mt-8 rounded-xl border border-hairline bg-surface-1 px-5 py-8">
          <p className="text-base text-fg-secondary">
            Nenhuma oferta quente com esse filtro. Tente outro nicho ou faça uma busca.
          </p>
          <button type="button" className={`${primaryClass} mt-5`} onClick={clearFilters}>
            <RotateCcw aria-hidden="true" className="size-4 shrink-0" />
            Limpar filtros
          </button>
        </div>
      )}

      <div
        className={cn(
          "mt-6 grid min-w-0 grid-cols-1 gap-5 md:grid-cols-2",
          density === 4 ? "xl:grid-cols-4" : "xl:grid-cols-3",
        )}
      >
        {visible.map((offer) => (
          <OfferTile key={offer.page_id} offer={offer} siblings={visible} />
        ))}
      </div>
    </section>
  );
}

function FilterFields({
  sort,
  media,
  onSort,
  onMedia,
}: {
  sort: SortKey;
  media: MediaKey;
  onSort: (value: SortKey) => void;
  onMedia: (value: MediaKey) => void;
}) {
  return (
    <div className="mt-3">
      <MinelySelect
        label="Ordenar"
        value={sort}
        onValueChange={onSort}
        options={SORTS.map((item) => ({ value: item.id, label: item.label, icon: item.icon }))}
      />
      <div className="mt-3 flex flex-wrap gap-2">
        {MEDIA.map((item) => (
          <Chip
            key={item.id}
            active={media === item.id}
            icon={item.icon}
            onClick={() => onMedia(item.id)}
          >
            {item.label}
          </Chip>
        ))}
      </div>
    </div>
  );
}

function Chip({
  active,
  icon: Icon,
  onClick,
  children,
}: {
  active: boolean;
  icon: LucideIcon;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex h-9 shrink-0 items-center gap-2 rounded-full px-3 text-sm",
        active
          ? "bg-accent text-on-accent"
          : "border border-hairline bg-surface-1 text-fg-secondary",
      )}
    >
      <Icon
        aria-hidden="true"
        className={cn("size-4 shrink-0", active ? "text-on-accent" : "text-fg-muted")}
      />
      {children}
    </button>
  );
}
