import { supabase } from "@/integrations/supabase/client";
import { clampSearchCap } from "@/lib/metered-tokens";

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
  creative_thumb_url?: string | null;
  creative_type?: string | null;
  page_avatar_url?: string | null;
  ad_copy?: string | null;
  cta_text?: string | null;
  sample_creatives?: unknown;
  earliest_start?: string | null;
  price?: string | number | null;
  checkout_url?: string | null;
  funnel?: string | null;
  example_ad_url?: string | null;
  face_dependent?: string | null;
};

export type CreativeType = "video" | "image" | "carousel" | "unknown";

export type SampleCreative = {
  thumb_url: string | null;
  media_type: CreativeType | null;
  ad_url: string | null;
  copy: string | null;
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
  reserved_tokens?: number | null;
  tokens_used?: number | null;
  pages_audited?: number | null;
  offers_delivered?: number | null;
  cap_reached?: boolean | null;
  scan_started?: boolean | null;
  engine_mode?: string | null;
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

export type LiveOffer = TileOffer & {
  rank: number | null;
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
  page_id: string;
  offer_name: string;
  niche: string | null;
  advertiser: string | null;
  page_avatar_url: string | null;
  ad_copy: string | null;
  cta_text: string | null;
  creative_thumb_url: string | null;
  creative_type: CreativeType | null;
  sample_creatives: SampleCreative[];
  active_ads: number | null;
  months_running: number | null;
  earliest_start: string | null;
  verified_price: string | number | null;
  price: string | number | null;
  price_status: string | null;
  currency: string | null;
  checkout_platform: string | null;
  checkout_url: string | null;
  funnel: string | null;
  landing_url: string | null;
  ad_library_url: string | null;
  example_ad_url: string | null;
  distinct_searches: number | null;
  times_seen: number | null;
  hot_score: number | null;
  score: number | null;
  face_dependent: string | null;
  last_seen: string | null;
  status?: string | null;
};

function payloadRecord(value: unknown): Record<string, unknown> {
  if (typeof value === "string") {
    try {
      return payloadRecord(JSON.parse(value) as unknown);
    } catch {
      return {};
    }
  }
  const record = asRecord(value);
  const nested = asRecord(record["offer"]);
  return Object.keys(nested).length > 0 ? { ...record, ...nested } : record;
}

function picked(
  row: Record<string, unknown>,
  payload: Record<string, unknown>,
  key: string,
): unknown {
  const top = row[key];
  if (top != null && top !== "") return top;
  const inner = payload[key];
  if (inner != null && inner !== "") return inner;
  return null;
}

function creativeType(value: unknown): CreativeType | null {
  const raw = text(value)?.toLowerCase();
  if (raw === "video" || raw === "image" || raw === "carousel" || raw === "unknown") return raw;
  return raw ? "unknown" : null;
}

function sampleCreatives(value: unknown): SampleCreative[] {
  const list = typeof value === "string" ? safeJson(value) : value;
  if (!Array.isArray(list)) return [];
  return list.slice(0, 3).flatMap((item) => {
    const row = asRecord(item);
    const thumb = httpUrl(text(row["thumb_url"]));
    const ad = httpUrl(text(row["ad_url"]));
    const copy = text(row["copy"]);
    if (!thumb && !ad && !copy) return [];
    return [
      {
        thumb_url: thumb,
        media_type: creativeType(row["media_type"]),
        ad_url: ad,
        copy,
      },
    ];
  });
}

function safeJson(value: string): unknown {
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return null;
  }
}

function moneyValue(value: unknown): string | number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  return text(value);
}

export function tileFromSources(
  row: Record<string, unknown>,
  payloadValue: unknown,
  pageId: string,
  status?: string | null,
): TileOffer {
  const payload = payloadRecord(payloadValue);
  const samples = sampleCreatives(picked(row, payload, "sample_creatives"));
  const thumb =
    httpUrl(text(picked(row, payload, "creative_thumb_url"))) ?? samples[0]?.thumb_url ?? null;
  const copy =
    text(picked(row, payload, "ad_copy")) ?? text(payload["hook"]) ?? text(row["hook"]) ?? null;
  return {
    page_id: pageId,
    offer_name:
      text(picked(row, payload, "offer_name")) ??
      text(picked(row, payload, "product")) ??
      "Oferta sem nome",
    niche: text(picked(row, payload, "niche")),
    advertiser: text(picked(row, payload, "advertiser")) ?? text(payload["page_name"]),
    page_avatar_url: httpUrl(text(picked(row, payload, "page_avatar_url"))),
    ad_copy: copy,
    cta_text: text(picked(row, payload, "cta_text")),
    creative_thumb_url: thumb,
    creative_type:
      creativeType(picked(row, payload, "creative_type")) ?? samples[0]?.media_type ?? null,
    sample_creatives: samples,
    active_ads: num(picked(row, payload, "active_ads")),
    months_running: num(picked(row, payload, "months_running")),
    earliest_start: text(picked(row, payload, "earliest_start")),
    verified_price: moneyValue(picked(row, payload, "verified_price")),
    price: moneyValue(picked(row, payload, "price")),
    price_status: text(picked(row, payload, "price_status")),
    currency: text(picked(row, payload, "currency")),
    checkout_platform: text(picked(row, payload, "checkout_platform")),
    checkout_url: httpUrl(text(picked(row, payload, "checkout_url"))),
    funnel: text(picked(row, payload, "funnel")),
    landing_url: httpUrl(text(picked(row, payload, "landing_url"))),
    ad_library_url: httpUrl(text(picked(row, payload, "ad_library_url"))),
    example_ad_url: httpUrl(text(picked(row, payload, "example_ad_url"))),
    distinct_searches: num(picked(row, payload, "distinct_searches")),
    times_seen: num(picked(row, payload, "times_seen")),
    hot_score: num(picked(row, payload, "hot_score")),
    score: num(picked(row, payload, "score")),
    face_dependent: text(picked(row, payload, "face_dependent")),
    last_seen: text(picked(row, payload, "last_seen")),
    status: status ?? null,
  };
}

export function hotToTile(offer: HotOffer): TileOffer {
  return tileFromSources(offer as unknown as Record<string, unknown>, offer.payload, offer.page_id);
}

export function liveToTile(offer: LiveOffer): TileOffer {
  return offer;
}

export function isVerifiedPrice(status: string | null | undefined): boolean {
  return Boolean(status?.toLowerCase().startsWith("verified"));
}

export function isTrending(offer: Pick<TileOffer, "distinct_searches" | "hot_score">): boolean {
  return (offer.distinct_searches ?? 0) > 1 || (offer.hot_score ?? 0) >= 60;
}

export function watchUrl(
  offer: Pick<TileOffer, "example_ad_url" | "ad_library_url">,
): string | null {
  return offer.example_ad_url ?? offer.ad_library_url;
}

export function monthsRunningLabel(months: number | null | undefined): string {
  if (months == null || months <= 0) return "Novo";
  if (months === 1) return "1 mês";
  return `${months} meses`;
}

export const SEARCH_COST_FALLBACK = 100;

export type TokenMove = {
  delta: number | null;
  kind: string | null;
  note: string | null;
  created_at: string | null;
};

export function httpUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  if (value.startsWith("/") && !value.startsWith("//")) return value;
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
    ...tileFromSources({}, src, row.page_id, row.status),
    rank: row.rank,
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

function looksPortuguese(value: string): boolean {
  return (
    /[áàâãéêíóôõúç]/i.test(value) ||
    /\b(busca|oferta|etapa|página|anunciante|mineração|fila|plano)\b/i.test(value)
  );
}

export function eventLabel(event: SearchEvent): string {
  const labels: Record<string, string> = {
    job_started: "A mineração começou.",
    plan_ready: "As variações do nicho estão prontas.",
    stage: event.stage ? `Etapa: ${event.stage}` : "Nova etapa da mineração.",
    search_progress: "Mais uma busca na biblioteca concluída.",
    phase_started: "Nova fase da varredura.",
    advertiser_progress: "Mais um anunciante analisado.",
    landing_progress: "Mais uma página conferida.",
    classify_progress: "Classificando as ofertas encontradas.",
    offer_found: "Uma oferta entrou na mineração.",
    offer_final: "Uma oferta foi confirmada.",
    phase_ready: "Uma fase terminou e as ofertas apareceram.",
    job_finished: "A mineração terminou.",
    job_failed: "A mineração falhou.",
    job_cancelled: "A mineração foi cancelada.",
    job_timeout: "A mineração passou do tempo limite.",
  };
  const message = event.message?.trim();
  if (message && (looksPortuguese(message) || parseSearchMessage(message))) return message;
  return labels[event.type] ?? "Atualização da mineração.";
}

export function statusLabel(status: string | null | undefined): string {
  const labels: Record<string, string> = {
    queued: "Na fila",
    running: "Minerando…",
    done: "Pronta",
    failed: "Falhou",
    cancelled: "Cancelada",
    canceled: "Cancelada",
    timeout: "Tempo esgotado",
  };
  return (status && labels[status]) || "Sem status";
}

export type MiningStepId = "expand" | "scan" | "audit" | "rank";
export type MiningStepState = "pending" | "active" | "done";

export type MiningStep = {
  id: MiningStepId;
  label: string;
  state: MiningStepState;
  count: number | null;
};

const MINING_STEPS: { id: MiningStepId; label: string }[] = [
  { id: "expand", label: "Expandindo variações do nicho" },
  { id: "scan", label: "Varrendo Biblioteca de Anúncios" },
  { id: "audit", label: "Auditando páginas e preços" },
  { id: "rank", label: "Classificando ofertas escaladas" },
];

/** Search terms emitted while the niche is expanded. */
export function miningTerms(events: SearchEvent[]): string[] {
  const terms: string[] = [];
  const push = (value: unknown) => {
    const label = text(value);
    if (label && !terms.includes(label)) terms.push(label);
  };
  for (const event of events) {
    const payload = asRecord(event.payload);
    for (const key of ["queries", "terms", "keywords", "variations", "searches_planned"]) {
      const raw = payload[key];
      if (Array.isArray(raw)) raw.forEach(push);
    }
    push(payload["query"]);
    push(payload["term"]);
    push(payload["keyword"]);
    push(parseSearchMessage(event.message)?.label);
  }
  return terms.slice(0, 8);
}

/** Reads worker lines such as `"chá para emagrecer": 27 anúncios ativos (7/12)`. */
export function parseSearchMessage(
  message: string | null | undefined,
): { label: string; ads: number } | null {
  const textValue = message?.trim();
  if (!textValue) return null;
  const match = textValue.match(/^["“'](.+?)["”']\s*:\s*(\d+)\s+anúncios?/i);
  if (!match?.[1] || !match[2]) return null;
  return { label: match[1].trim(), ads: Number(match[2]) };
}

export function miningPipeline(
  status: string | null | undefined,
  events: SearchEvent[],
  counters: SearchCounters,
): MiningStep[] {
  const types = new Set(events.map((event) => event.type));
  let current = 0;
  if (
    types.has("search_progress") ||
    types.has("advertiser_progress") ||
    types.has("phase_started") ||
    counters.searches > 0 ||
    counters.advertisers > 0
  ) {
    current = 1;
  }
  if (types.has("landing_progress") || counters.pages > 0) current = 2;
  if (
    types.has("classify_progress") ||
    types.has("offer_found") ||
    types.has("offer_final") ||
    types.has("phase_ready") ||
    counters.offers > 0
  ) {
    current = 3;
  }
  const finished =
    status === "done" || status === "failed" || status === "cancelled" || status === "timeout";
  const counts = [
    null,
    counters.searches || counters.advertisers || null,
    counters.pages || null,
    counters.offers || null,
  ];
  return MINING_STEPS.map((step, index) => ({
    ...step,
    state: finished || index < current ? "done" : index === current ? "active" : "pending",
    count: counts[index] ?? null,
  }));
}

/** Turns a raw job or network error into a short Portuguese sentence. */
export function friendlyJobError(raw: string | null | undefined): string {
  const text = (raw ?? "").trim();
  if (!text) return "A busca não terminou. Tente de novo.";
  const lower = text.toLowerCase();
  if (lower.includes("cancel")) return "A busca foi cancelada.";
  if (
    lower.includes("timeout") ||
    lower.includes("timed out") ||
    lower.includes("tempo esgotado")
  ) {
    return "A busca demorou demais. Tente de novo.";
  }
  if (lower.includes("insufficient") || lower.includes("saldo")) {
    return "Saldo insuficiente para esta busca.";
  }
  if (/\b(não|busca|saldo|oferta|tente|falhou|cancelad)/i.test(text)) return text;
  return "A busca não terminou. Tente de novo.";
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
    .select("*")
    .order("hot_score", { ascending: false })
    .limit(200);
  if (error) throw new Error(error.message);
  return (data ?? []) as HotOffer[];
}

export async function fetchTokenBalance(): Promise<number> {
  const { data, error } = await supabase
    .from("token_accounts")
    .select("balance")
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  const balance =
    data && typeof data === "object" ? num((data as { balance?: unknown }).balance) : null;
  return balance ?? 0;
}

export const TOKEN_TIERS = [250, 800, 2200] as const;

/** Capacity is the credited total, or the matching plan ceiling when the ledger is empty. */
export function tokenCapacity(balance: number, credited: number): number {
  const safeBalance = Math.max(0, balance);
  const safeCredit = Math.max(0, credited);
  if (safeCredit > 0) return Math.max(safeBalance, safeCredit);
  if (safeBalance <= 0) return TOKEN_TIERS[0];
  return TOKEN_TIERS.find((ceiling) => ceiling >= safeBalance) ?? safeBalance;
}

export function ledgerKindLabel(kind: string | null): string {
  const labels: Record<string, string> = {
    plan_grant: "Crédito de plano",
    welcome_grant: "Bônus de boas-vindas",
    topup: "Recarga de tokens",
    adjust: "Ajuste de saldo",
    grant: "Crédito",
    purchase: "Compra",
    search: "Busca",
    reserve: "Reserva de busca",
    refund: "Estorno",
    charge: "Cobrança",
  };
  if (!kind) return "Movimentação";
  return labels[kind] ?? "Movimentação";
}

export function tokenFillRatio(balance: number, capacity: number): number {
  if (balance <= 0 || capacity <= 0) return 0;
  return Math.max(0, Math.min(1, balance / capacity));
}

export function tokenRingTone(ratio: number, balance: number): "ok" | "low" | "empty" {
  if (balance <= 0 || ratio <= 0) return "empty";
  if (ratio <= 0.25) return "low";
  return "ok";
}

export async function fetchTokenCreditTotal(): Promise<number> {
  const { data, error } = await supabase
    .from("token_ledger")
    .select("delta")
    .gt("delta", 0)
    .limit(500);
  if (error) throw new Error(error.message);
  return ((data ?? []) as { delta?: unknown }[]).reduce((sum, row) => {
    const delta = num(row.delta);
    return sum + (delta && delta > 0 ? delta : 0);
  }, 0);
}

export async function fetchTokenLedger(): Promise<TokenMove[]> {
  const { data, error } = await supabase
    .from("token_ledger")
    .select("delta, kind, note, created_at")
    .order("created_at", { ascending: false })
    .limit(12);
  if (error) throw new Error(error.message);
  return (data ?? []) as TokenMove[];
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
      "id, idea, status, percent, stage, created_at, started_at, finished_at, tokens_reserved, tokens_charged, tokens_refunded, reserved_tokens, tokens_used, pages_audited, offers_delivered, cap_reached, scan_started, summary, error, cancel_requested",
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

export async function startSearch(
  idea: string,
  maxTokens = 100,
  engineMode?: string,
): Promise<string> {
  const { data, error } = await supabase.rpc("start_search", {
    p_idea: idea,
    p_options: engineMode ? { engine_mode: engineMode } : {},
    p_max_tokens: clampSearchCap(maxTokens),
  });
  if (error) throw new Error(error.message);
  if (typeof data !== "string" || !data) throw new Error("A busca não devolveu um identificador.");
  return data;
}

export async function cancelSearch(jobId: string): Promise<void> {
  const { error } = await supabase.rpc("cancel_search", { p_job: jobId });
  if (error) throw new Error(error.message);
}
