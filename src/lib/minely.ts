import { supabase } from "@/integrations/supabase/client";

export type HotOffer = {
  page_id: string;
  niche: string | null;
  offer_name: string | null;
  advertiser: string | null;
  landing_url: string | null;
  verified_price: string | number | null;
  price_status: string | null;
  currency: string | null;
  checkout_platform: string | null;
  ad_library_url: string | null;
  active_ads: number | null;
  months_running: number | null;
  score: number | null;
  times_seen: number | null;
  distinct_searches: number | null;
  first_seen: string | null;
  last_seen: string | null;
  hot_score: number | null;
  payload: unknown;
  updated_at: string | null;
};

export type SearchStatus = "queued" | "running" | "done" | "failed" | "cancelled" | "timeout";

export type MySearch = {
  id: string;
  idea: string | null;
  status: SearchStatus | string | null;
  percent: number | null;
  stage: string | null;
  created_at: string | null;
  started_at: string | null;
  finished_at: string | null;
  tokens_reserved: number | null;
  tokens_charged: number | null;
  tokens_refunded: number | null;
  summary: unknown;
  error: string | null;
  cancel_requested: boolean | null;
};

export type SearchEvent = {
  job_id: string;
  seq: number;
  type: string;
  stage: string | null;
  percent: number | null;
  message: string | null;
  payload: unknown;
  created_at: string | null;
};

export type JobOffer = {
  job_id: string;
  page_id: string;
  status: "provisional" | "final" | "removed" | string;
  rank: number | null;
  payload: unknown;
  updated_at: string | null;
};

export type LiveOffer = {
  page_id: string;
  status: string;
  rank: number | null;
  offer_name: string;
  niche: string | null;
  advertiser: string | null;
  landing_url: string | null;
  ad_library_url: string | null;
  verified_price: string | number | null;
  currency: string | null;
  active_ads: number | null;
  months_running: number | null;
};

export type SearchCounters = {
  searches: number;
  advertisers: number;
  pages: number;
  offers: number;
};

const ACTIVE = new Set(["queued", "running"]);

export function isActiveStatus(status: string | null | undefined): boolean {
  return status != null && ACTIVE.has(status);
}

export function asRecord(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

function text(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return null;
}

function num(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value)))
    return Number(value);
  return null;
}

export type TileOffer = {
  offer_name: string;
  niche: string | null;
  advertiser: string | null;
  active_ads: number | null;
  verified_price: string | number | null;
  currency: string | null;
  distinct_searches?: number | null;
  hot_score?: number | null;
  landing_url: string | null;
  ad_library_url: string | null;
  months_running?: number | null;
  status?: string | null;
};

export function hotToTile(offer: HotOffer): TileOffer {
  return {
    offer_name: offer.offer_name?.trim() || "Oferta sem nome",
    niche: offer.niche,
    advertiser: offer.advertiser,
    active_ads: offer.active_ads,
    verified_price: offer.verified_price,
    currency: offer.currency,
    distinct_searches: offer.distinct_searches,
    hot_score: offer.hot_score,
    landing_url: httpUrl(offer.landing_url),
    ad_library_url: httpUrl(offer.ad_library_url),
    months_running: offer.months_running,
  };
}

export function liveToTile(offer: LiveOffer): TileOffer {
  return {
    offer_name: offer.offer_name,
    niche: offer.niche,
    advertiser: offer.advertiser,
    active_ads: offer.active_ads,
    verified_price: offer.verified_price,
    currency: offer.currency,
    landing_url: offer.landing_url,
    ad_library_url: offer.ad_library_url,
    months_running: offer.months_running,
    status: offer.status,
  };
}

export function httpUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol === "http:" || url.protocol === "https:") return url.toString();
  } catch {
    return null;
  }
  return null;
}

export function formatMoney(
  value: string | number | null | undefined,
  currency: string | null,
): string | null {
  if (value == null || value === "") return null;
  if (typeof value === "string" && /[^\d.,\s-]/.test(value)) return value;
  const amount =
    typeof value === "number" ? value : Number(String(value).replace(/\./g, "").replace(",", "."));
  const loose = typeof value === "number" ? value : Number(String(value).replace(",", "."));
  const n = Number.isFinite(loose) ? loose : amount;
  if (!Number.isFinite(n)) return String(value);
  const code = currency && /^[A-Z]{3}$/.test(currency) ? currency : "BRL";
  try {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: code }).format(n);
  } catch {
    return String(value);
  }
}

export function liveOfferFromRow(row: JobOffer): LiveOffer | null {
  if (row.status === "removed") return null;
  const payload = asRecord(row.payload);
  const nested = asRecord(payload["offer"]);
  const src = Object.keys(nested).length > 0 ? { ...payload, ...nested } : payload;
  return {
    page_id: row.page_id,
    status: row.status,
    rank: row.rank,
    offer_name:
      text(src["offer_name"]) ?? text(src["name"]) ?? text(src["product"]) ?? "Oferta encontrada",
    niche: text(src["niche"]),
    advertiser: text(src["advertiser"]) ?? text(src["page_name"]),
    landing_url: httpUrl(text(src["landing_url"])),
    ad_library_url: httpUrl(text(src["ad_library_url"])),
    verified_price: (src["verified_price"] as string | number | null) ?? null,
    currency: text(src["currency"]),
    active_ads: num(src["active_ads"]),
    months_running: num(src["months_running"]),
  };
}

const COUNTER_KEYS: Record<keyof SearchCounters, string[]> = {
  searches: ["searches", "searches_done", "buscas", "buscas_feitas", "queries", "lookups"],
  advertisers: ["advertisers", "advertisers_analyzed", "anunciantes", "anunciantes_analisados"],
  pages: ["pages", "pages_checked", "landings", "paginas", "paginas_conferidas"],
  offers: ["offers", "offers_found", "ofertas", "ofertas_encontradas"],
};

function readCounter(payload: Record<string, unknown>, keys: string[]): number | null {
  for (const key of keys) {
    const value = num(payload[key]);
    if (value != null) return value;
  }
  return null;
}

/** Counters only move forward. Absolute payload numbers win; otherwise the event itself counts. */
export function applyEventCounters(current: SearchCounters, event: SearchEvent): SearchCounters {
  const payload = asRecord(event.payload);
  const next = { ...current };
  (Object.keys(COUNTER_KEYS) as (keyof SearchCounters)[]).forEach((key) => {
    const absolute = readCounter(payload, COUNTER_KEYS[key]);
    if (absolute != null) next[key] = Math.max(next[key], absolute);
  });
  if (
    event.type === "advertiser_progress" &&
    readCounter(payload, COUNTER_KEYS.advertisers) == null
  ) {
    next.advertisers += 1;
  }
  if (event.type === "landing_progress" && readCounter(payload, COUNTER_KEYS.pages) == null) {
    next.pages += 1;
  }
  if (
    (event.type === "offer_found" || event.type === "offer_final") &&
    readCounter(payload, COUNTER_KEYS.offers) == null
  ) {
    next.offers += 1;
  }
  if (event.type === "search_progress" && readCounter(payload, COUNTER_KEYS.searches) == null) {
    next.searches += 1;
  }
  return next;
}

export function eventLabel(event: SearchEvent): string {
  if (event.message?.trim()) return event.message.trim();
  const labels: Record<string, string> = {
    job_started: "A ronda começou.",
    plan_ready: "O plano da busca está pronto.",
    stage: event.stage ? `Etapa: ${event.stage}` : "Nova etapa da busca.",
    search_progress: "Mais uma busca concluída.",
    phase_started: "Nova fase da varredura.",
    advertiser_progress: "Mais um anunciante analisado.",
    landing_progress: "Mais uma página conferida.",
    classify_progress: "Classificando o que já foi lido.",
    offer_found: "Uma oferta entrou na ronda.",
    offer_final: "Uma oferta foi confirmada.",
    phase_ready: "Uma fase terminou e as ofertas apareceram.",
    job_finished: "A busca terminou.",
    job_failed: "A busca falhou.",
    job_cancelled: "A busca foi cancelada.",
    job_timeout: "A busca passou do tempo limite.",
  };
  return labels[event.type] ?? "Atualização da busca.";
}

export function statusLabel(status: string | null | undefined): string {
  const labels: Record<string, string> = {
    queued: "Na fila",
    running: "Em andamento",
    done: "Pronta",
    failed: "Falhou",
    cancelled: "Cancelada",
    timeout: "Tempo esgotado",
  };
  return (status && labels[status]) || "Sem status";
}

export function searchErrorMessage(message: string): string {
  const textValue = message.toLowerCase();
  if (textValue.includes("token") || textValue.includes("balance") || textValue.includes("saldo")) {
    return "Saldo insuficiente para esta busca.";
  }
  if (textValue.includes("active") || textValue.includes("limit") || textValue.includes("max")) {
    return "Você já tem uma busca em andamento. Espere ela terminar ou cancele.";
  }
  if (textValue.includes("jwt") || textValue.includes("auth") || textValue.includes("login")) {
    return "Entre de novo para buscar.";
  }
  return "Não foi possível iniciar a busca. Tente de novo.";
}

export async function fetchHotOffers(): Promise<HotOffer[]> {
  const { data, error } = await supabase
    .from("hot_offers")
    .select(
      "page_id, niche, offer_name, advertiser, landing_url, verified_price, price_status, currency, checkout_platform, ad_library_url, active_ads, months_running, score, times_seen, distinct_searches, first_seen, last_seen, hot_score, payload, updated_at",
    )
    .order("hot_score", { ascending: false })
    .limit(200);
  if (error) throw new Error(error.message);
  return (data ?? []) as HotOffer[];
}

export async function fetchTokenBalance(): Promise<number | null> {
  const { data, error } = await supabase
    .from("token_accounts")
    .select("balance")
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  const balance =
    data && typeof data === "object" ? num((data as { balance?: unknown }).balance) : null;
  return balance;
}

export async function fetchSearchPricing(): Promise<{
  tokensPerSearch: number | null;
  maxActive: number | null;
}> {
  const { data, error } = await supabase
    .from("search_pricing")
    .select("tokens_per_search, max_active_per_user")
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  const row = (data ?? {}) as { tokens_per_search?: unknown; max_active_per_user?: unknown };
  return { tokensPerSearch: num(row.tokens_per_search), maxActive: num(row.max_active_per_user) };
}

export async function fetchMySearches(): Promise<MySearch[]> {
  const { data, error } = await supabase
    .from("my_searches")
    .select(
      "id, idea, status, percent, stage, created_at, started_at, finished_at, tokens_reserved, tokens_charged, tokens_refunded, summary, error, cancel_requested",
    )
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw new Error(error.message);
  return (data ?? []) as MySearch[];
}

export async function fetchJobOffers(jobId: string): Promise<JobOffer[]> {
  const { data, error } = await supabase
    .from("job_offers")
    .select("job_id, page_id, status, rank, payload, updated_at")
    .eq("job_id", jobId)
    .order("rank", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as JobOffer[];
}

export async function fetchJobEvents(jobId: string): Promise<SearchEvent[]> {
  const { data, error } = await supabase
    .from("search_events")
    .select("job_id, seq, type, stage, percent, message, payload, created_at")
    .eq("job_id", jobId)
    .order("seq", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as SearchEvent[];
}

export async function fetchOfferCounts(jobIds: string[]): Promise<Record<string, number>> {
  if (jobIds.length === 0) return {};
  const { data, error } = await supabase
    .from("job_offers")
    .select("job_id, status")
    .in("job_id", jobIds);
  if (error) throw new Error(error.message);
  const counts: Record<string, number> = {};
  for (const row of (data ?? []) as { job_id: string; status: string }[]) {
    if (row.status === "removed") continue;
    counts[row.job_id] = (counts[row.job_id] ?? 0) + 1;
  }
  return counts;
}

export async function startSearch(idea: string): Promise<string> {
  const { data, error } = await supabase.rpc("start_search", { p_idea: idea, p_options: {} });
  if (error) throw new Error(error.message);
  if (typeof data !== "string" || !data) throw new Error("A busca não devolveu um identificador.");
  return data;
}

export async function cancelSearch(jobId: string): Promise<void> {
  const { error } = await supabase.rpc("cancel_search", { p_job: jobId });
  if (error) throw new Error(error.message);
}
