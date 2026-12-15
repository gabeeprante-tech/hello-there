import type { Tables } from "@/integrations/supabase/types";

export type Offer = Tables<"offers">;
export type Run = Tables<"runs">;

/** What a card needs. Never includes anything the price rule forbids showing. */
export type OfferCardData = Pick<
  Offer,
  | "id"
  | "rank"
  | "niche"
  | "advertiser"
  | "product"
  | "active_ads"
  | "months_running"
  | "price"
  | "price_status"
  | "checkout_platform"
>;

/** The latest run, without unique_ads (it is never shown). */
export type RunSummary = {
  id: string;
  run_date: string;
  niches: string[];
  advertisers_analyzed: number | null;
  offers_count: number | null;
  days_collected: number | null;
  total_active_ads: number | null;
  niche_counts: Record<string, number> | null;
};

export type PriceKind = "verified" | "unverified" | "none";

export const PRICE_LABELS: Record<PriceKind, string> = {
  verified: "Preço conferido",
  unverified: "Ver na página",
  none: "—",
};

export function priceKind(status: string | null | undefined): PriceKind {
  if (status?.startsWith("verified")) return "verified";
  if (status === "unverified") return "unverified";
  return "none";
}

type Priced = { price: string | null; price_status: string };

/** The price rule: a price is shown only when it was verified. */
export function priceDisplay(offer: Priced): string {
  const kind = priceKind(offer.price_status);
  const price = offer.price?.trim() ?? "";
  if (kind === "verified" && price !== "") return price;
  if (kind === "unverified") return "ver na página";
  return "—";
}

/** The badge that goes with priceDisplay: "verified" only when there is a price to show. */
export function priceBadgeKind(offer: Priced): PriceKind {
  const kind = priceKind(offer.price_status);
  if (kind === "verified") return (offer.price?.trim() ?? "") !== "" ? "verified" : "none";
  return kind;
}

/** yyyy-mm-dd → dd/mm/aaaa, read as text so no timezone can shift the day. */
export function formatDateBR(date: string | null | undefined): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(date ?? "");
  if (!match) return "—";
  return `${match[3]}/${match[2]}/${match[1]}`;
}

const intFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });

export function formatInt(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return intFormat.format(value);
}

export function monthsLabel(months: number | null | undefined): string {
  if (months === null || months === undefined) return "—";
  return `≥ ${months}`;
}

export function daysSeenLabel(
  seen: number | null | undefined,
  total: number | null | undefined,
): string {
  if (seen === null || seen === undefined || total === null || total === undefined) return "—";
  return `vista em ${seen} de ${total} dias`;
}

/** Lowercase, no accents, single spaces. */
export function normalize(text: string | null | undefined): string {
  return (text ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** Exact match, or one contains the other, ignoring accents and case. */
export function matchesNiche(niche: string | null | undefined, query: string | null | undefined) {
  const a = normalize(niche);
  const b = normalize(query);
  if (a === "" || b === "") return false;
  return a === b || a.includes(b) || b.includes(a);
}

export function slugify(text: string | null | undefined): string {
  return normalize(text)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Json from runs.niche_counts into a plain map. Empty or invalid values become null. */
export function toNicheCounts(value: unknown): Record<string, number> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const counts: Record<string, number> = {};
  for (const [name, count] of Object.entries(value)) {
    if (typeof count === "number" && Number.isFinite(count)) counts[name] = count;
  }
  return Object.keys(counts).length > 0 ? counts : null;
}

/** The count of offers in a niche from runs.niche_counts; null when unknown. */
export function nicheCount(
  counts: Record<string, number> | null | undefined,
  niche: string,
): number | null {
  if (!counts) return null;
  const wanted = normalize(niche);
  for (const [name, count] of Object.entries(counts)) {
    if (normalize(name) === wanted) return count;
  }
  return null;
}

export type OfferFilters = {
  niche?: string | null;
  query?: string | null;
  platform?: string | null;
  price?: PriceKind | null;
};

type Filterable = Pick<
  Offer,
  "niche" | "advertiser" | "product" | "checkout_platform" | "price_status"
>;

export function filterOffers<T extends Filterable>(offers: readonly T[], filters: OfferFilters) {
  const query = normalize(filters.query);
  const platform = normalize(filters.platform);
  return offers.filter((offer) => {
    if (filters.niche && !matchesNiche(offer.niche, filters.niche)) return false;
    if (platform !== "" && normalize(offer.checkout_platform) !== platform) return false;
    if (filters.price && priceKind(offer.price_status) !== filters.price) return false;
    if (query !== "") {
      const text = normalize(`${offer.advertiser} ${offer.product ?? ""} ${offer.niche}`);
      if (!text.includes(query)) return false;
    }
    return true;
  });
}

export type OfferSort = "rank" | "ads" | "months";

type Sortable = Pick<Offer, "rank" | "active_ads" | "months_running">;

export function sortOffers<T extends Sortable>(offers: readonly T[], sort: OfferSort): T[] {
  const list = [...offers];
  if (sort === "ads") {
    return list.sort((a, b) => (b.active_ads ?? -1) - (a.active_ads ?? -1) || a.rank - b.rank);
  }
  if (sort === "months") {
    return list.sort(
      (a, b) => (b.months_running ?? -1) - (a.months_running ?? -1) || a.rank - b.rank,
    );
  }
  return list.sort((a, b) => a.rank - b.rank);
}

export function uniquePlatforms(offers: readonly Pick<Offer, "checkout_platform">[]): string[] {
  const seen = new Map<string, string>();
  for (const offer of offers) {
    const name = offer.checkout_platform?.trim();
    if (name && !seen.has(normalize(name))) seen.set(normalize(name), name);
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b, "pt-BR"));
}

const CSV_COLUMNS = [
  "rank",
  "score",
  "nicho",
  "anunciante",
  "produto",
  "anuncios_ativos",
  "inicio_mais_antigo",
  "meses_no_ar",
  "dias_vista",
  "dias_total",
  "preco",
  "status_preco",
  "checkout",
  "funil",
  "gancho",
  "biblioteca_de_anuncios",
  "pagina_de_vendas",
  "url_checkout",
] as const;

function csvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  const text = String(value);
  return /[",\n\r;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** CSV of the full list. The price column follows the price rule. */
export function offersToCsv(offers: readonly Offer[]): string {
  const rows = offers.map((o) =>
    [
      o.rank,
      o.score,
      o.niche,
      o.advertiser,
      o.product,
      o.active_ads,
      o.earliest_start,
      o.months_running,
      o.days_seen,
      o.days_total,
      priceDisplay(o),
      o.price_status,
      o.checkout_platform,
      o.funnel,
      o.hook,
      o.ad_library_url,
      o.landing_url,
      o.checkout_url,
    ]
      .map(csvCell)
      .join(","),
  );
  return [CSV_COLUMNS.join(","), ...rows].join("\n");
}
