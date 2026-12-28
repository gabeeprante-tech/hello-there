import { useEffect, useMemo, useState } from "react";
import {
  BadgeDollarSign,
  Clock,
  Flame,
  GalleryHorizontalEnd,
  Image,
  Layers,
  LayoutGrid,
  Play,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Tag,
  type LucideIcon,
} from "lucide-react";

import { OfferTile } from "@/components/app/offer-tile";
import { SheetClose } from "@/components/app/sheet-close";
import { MinelySelect } from "@/components/product/minely-select";
import { primaryClass } from "@/components/product/ui";
import { useScrollLock } from "@/hooks/use-scroll-lock";
import { hotToTile, isVerifiedPrice, type HotOffer, type TileOffer } from "@/lib/minely";
import { normalize } from "@/lib/offers";
import { cn } from "@/lib/utils";

type SortKey = "hot" | "ads" | "months" | "recent";
type MediaKey = "all" | "video" | "image" | "carousel";

const SORTS: { id: SortKey; label: string; icon: LucideIcon }[] = [
  { id: "hot", label: "Mais quentes", icon: Flame },
  { id: "ads", label: "Mais anúncios ativos", icon: Layers },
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

export function HotFeed({
  offers,
  loading,
  error,
  initialNiche,
}: {
  offers: HotOffer[];
  loading: boolean;
  error: string | null;
  initialNiche?: string | undefined;
}) {
  const [query, setQuery] = useState(initialNiche ?? "");
  const [niche, setNiche] = useState<string | null>(null);
  const [sort, setSort] = useState<SortKey>("hot");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [media, setMedia] = useState<MediaKey>("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  useScrollLock(filtersOpen);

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
    (niche ? 1 : 0) + (verifiedOnly ? 1 : 0) + (media !== "all" ? 1 : 0) + (sort !== "hot" ? 1 : 0);

  const tiles = useMemo(() => offers.map(hotToTile), [offers]);

  const niches = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const offer of tiles) {
      const name = offer.niche?.trim();
      if (!name || seen.has(normalize(name))) continue;
      seen.add(normalize(name));
      list.push(name);
    }
    return list;
  }, [tiles]);

  const visible = useMemo(() => {
    const q = normalize(query);
    const filtered = tiles.filter((offer) => {
      if (niche && normalize(offer.niche ?? "") !== normalize(niche)) return false;
      if (verifiedOnly && !isVerifiedPrice(offer.price_status)) return false;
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
  }, [tiles, query, niche, verifiedOnly, media, sort]);

  return (
    <section>
      <div>
        <p className="type-eyebrow">Descoberta</p>
        <h1 className="type-h2 mt-2">Ofertas quentes</h1>
        <p className="mt-2 max-w-[52ch] text-base text-fg-secondary">
          Criativos que seguem no ar, com o texto do anúncio e a página de vendas. A lista não diz
          quem pesquisou.
        </p>
      </div>

      <div className="static -mx-4 mt-6 border-y border-hairline bg-bg px-4 py-3 md:hidden">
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
              <FilterFields
                sort={sort}
                niche={niche}
                niches={niches}
                verifiedOnly={verifiedOnly}
                media={media}
                onSort={setSort}
                onNiche={setNiche}
                onVerified={() => setVerifiedOnly((value) => !value)}
                onMedia={setMedia}
              />
            </div>
          </div>
        </div>
      )}

      <div className="sticky top-[7.4rem] z-20 -mx-8 mt-6 hidden border-y border-hairline bg-bg/95 px-8 py-3 backdrop-blur md:block">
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
        </div>
        <FilterFields
          sort={sort}
          niche={niche}
          niches={niches}
          verifiedOnly={verifiedOnly}
          media={media}
          onSort={setSort}
          onNiche={setNiche}
          onVerified={() => setVerifiedOnly((value) => !value)}
          onMedia={setMedia}
          hideSort
        />
      </div>

      {loading && (
        <div
          className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3"
          aria-hidden="true"
        >
          <div className="h-80 animate-pulse rounded-xl bg-surface-2" />
          <div className="h-80 animate-pulse rounded-xl bg-surface-2" />
          <div className="hidden h-80 animate-pulse rounded-xl bg-surface-2 md:block" />
        </div>
      )}
      {error && <p className="mt-8 text-sm text-warning">{error}</p>}
      {!loading && !error && visible.length === 0 && (
        <div className="mt-8 rounded-xl border border-hairline bg-surface-1 px-5 py-8">
          <p className="text-base text-fg-secondary">
            Nenhuma oferta quente com esse filtro. Tente outro nicho ou faça uma busca.
          </p>
          <button
            type="button"
            className={`${primaryClass} mt-5`}
            onClick={() => {
              setQuery("");
              setNiche(null);
              setVerifiedOnly(false);
              setMedia("all");
              setSort("hot");
            }}
          >
            <RotateCcw aria-hidden="true" className="size-4 shrink-0" />
            Limpar filtros
          </button>
        </div>
      )}

      <div className="mt-6 grid min-w-0 grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {visible.map((offer) => (
          <OfferTile key={offer.page_id} offer={offer} />
        ))}
      </div>
    </section>
  );
}

function FilterFields({
  sort,
  niche,
  niches,
  verifiedOnly,
  media,
  onSort,
  onNiche,
  onVerified,
  onMedia,
  hideSort = false,
}: {
  sort: SortKey;
  niche: string | null;
  niches: string[];
  verifiedOnly: boolean;
  media: MediaKey;
  onSort: (value: SortKey) => void;
  onNiche: (value: string | null) => void;
  onVerified: () => void;
  onMedia: (value: MediaKey) => void;
  hideSort?: boolean;
}) {
  return (
    <div className="mt-3">
      {!hideSort && (
        <MinelySelect
          label="Ordenar"
          value={sort}
          onValueChange={onSort}
          options={SORTS.map((item) => ({ value: item.id, label: item.label, icon: item.icon }))}
        />
      )}
      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
        <Chip active={niche == null} icon={LayoutGrid} onClick={() => onNiche(null)}>
          Todos
        </Chip>
        {niches.map((name) => (
          <Chip key={name} active={niche === name} icon={Tag} onClick={() => onNiche(name)}>
            {name}
          </Chip>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <Chip active={verifiedOnly} icon={BadgeDollarSign} onClick={onVerified}>
          Só com preço verificado
        </Chip>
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
