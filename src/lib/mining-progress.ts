import { reservedTokens, usedTokens } from "@/lib/job-tokens";
import {
  asRecord,
  isActiveStatus,
  miningTerms,
  type MySearch,
  type SearchCounters,
  type SearchEvent,
} from "@/lib/minely";

export const MINING_ESTIMATE = "costuma levar 8–20 min";
export const MINING_LEAVE_TAB =
  "Pode fechar ou trocar de aba — sua mineração continua e os resultados ficam salvos em Minhas buscas";
export const RUNNING_PROGRESS_CAP = 90;

export type MiningPhase = "queued" | "expand" | "scan" | "audit" | "confirm" | "finish" | "done";

export type HonestMiningProgress = {
  percent: number;
  phase: MiningPhase;
  label: string;
  settled: boolean;
};

const PAGE_TOTAL_KEYS = [
  "pages_total",
  "pages_planned",
  "expected_pages",
  "pages_expected",
  "total_pages",
  "landings_total",
  "landings_planned",
];
const SEARCH_TOTAL_KEYS = ["searches_planned", "queries_total", "search_total", "planned"];
const FINISH_STAGE = /final|finish|refund|settle|closing|complete|wrap/;

function readNumber(payload: Record<string, unknown>, keys: string[]): number | null {
  for (const key of keys) {
    const value = payload[key];
    if (typeof value === "number" && Number.isFinite(value) && value > 0) return value;
    if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) {
      const parsed = Number(value);
      if (parsed > 0) return parsed;
    }
  }
  return null;
}

function latestPayloadNumber(events: SearchEvent[], keys: string[]): number | null {
  for (let index = events.length - 1; index >= 0; index -= 1) {
    const event = events[index];
    if (!event) continue;
    const found = readNumber(asRecord(event.payload), keys);
    if (found != null) return found;
  }
  return null;
}

function plannedSearches(events: SearchEvent[]): number | null {
  const fromPayload = latestPayloadNumber(events, SEARCH_TOTAL_KEYS);
  if (fromPayload != null) return fromPayload;
  const terms = miningTerms(events);
  return terms.length > 0 ? terms.length : null;
}

function expectedPages(job: MySearch, events: SearchEvent[]): number | null {
  const fromEvents = latestPayloadNumber(events, PAGE_TOTAL_KEYS);
  if (fromEvents != null) return fromEvents;
  const summary = asRecord(job.summary);
  return readNumber(summary, PAGE_TOTAL_KEYS);
}

function ratio(done: number, total: number | null, fallbackSpan: number): number {
  if (done <= 0) return 0;
  if (total != null && total > 0) return Math.max(0, Math.min(1, done / total));
  return Math.max(0, Math.min(0.92, done / (done + fallbackSpan)));
}

function finishing(job: MySearch, events: SearchEvent[]): boolean {
  const stage = `${job.stage ?? ""} ${events.at(-1)?.stage ?? ""} ${events.at(-1)?.type ?? ""}`;
  if (FINISH_STAGE.test(stage.toLowerCase())) return true;
  const reserved = reservedTokens(job);
  const used = usedTokens(job);
  return reserved > 0 && used >= reserved && (job.pages_audited ?? 0) > 0;
}

function pagesDone(job: MySearch, counters: SearchCounters): number {
  return Math.max(job.pages_audited ?? 0, counters.pages);
}

function offersDone(job: MySearch, counters: SearchCounters, offerCount: number): number {
  return Math.max(job.offers_delivered ?? 0, counters.offers, offerCount);
}

function auditLabel(pages: number, expected: number | null): string {
  if (expected != null) return `Auditando páginas de destino · ${pages} de ~${expected}`;
  if (pages > 0) return `Auditando páginas de destino · ${pages} conferidas`;
  return "Auditando páginas de destino";
}

function confirmLabel(offers: number): string {
  if (offers === 1) return "Confirmando ofertas · 1 encontrada";
  return `Confirmando ofertas · ${offers} encontradas`;
}

function scanLabel(searches: number, planned: number | null): string {
  if (planned != null && searches > 0) {
    return `Varrendo a Biblioteca de Anúncios · ${searches} de ~${planned}`;
  }
  if (searches > 0) return `Varrendo a Biblioteca de Anúncios · ${searches} buscas`;
  return "Varrendo a Biblioteca de Anúncios";
}

/** Progress from job telemetry. Worker percent is ignored so a live job never parks at 99%. */
export function honestMiningProgress(input: {
  job: MySearch;
  events?: SearchEvent[];
  counters?: SearchCounters;
  offerCount?: number;
}): HonestMiningProgress {
  const events = input.events ?? [];
  const counters = input.counters ?? { searches: 0, advertisers: 0, pages: 0, offers: 0 };
  const offerCount = input.offerCount ?? 0;
  const job = input.job;
  const pages = pagesDone(job, counters);
  const offers = offersDone(job, counters, offerCount);
  const searches = Math.max(counters.searches, counters.advertisers);
  const expected = expectedPages(job, events);
  const planned = plannedSearches(events);

  if (job.status === "done") {
    return { percent: 100, phase: "done", label: "Mineração pronta", settled: true };
  }

  if (!isActiveStatus(job.status)) {
    return {
      percent: 0,
      phase: "queued",
      label: job.status === "queued" ? "Na fila" : "Mineração encerrada",
      settled: true,
    };
  }

  if (finishing(job, events)) {
    return {
      percent: RUNNING_PROGRESS_CAP,
      phase: "finish",
      label: "Finalizando e devolvendo tokens não usados",
      settled: false,
    };
  }

  if (
    offers > 0 ||
    events.some((event) => /offer_|classify_progress|phase_ready/.test(event.type))
  ) {
    const filled = ratio(Math.max(offers, 1), null, 4);
    return {
      percent: Math.min(RUNNING_PROGRESS_CAP, Math.round(80 + 10 * filled)),
      phase: "confirm",
      label: confirmLabel(offers),
      settled: false,
    };
  }

  if (pages > 0 || events.some((event) => event.type === "landing_progress")) {
    const filled = ratio(pages, expected, 8);
    return {
      percent: Math.min(80, Math.round(40 + 40 * filled)),
      phase: "audit",
      label: auditLabel(pages, expected),
      settled: false,
    };
  }

  if (
    searches > 0 ||
    events.some((event) => /search_progress|advertiser_progress|phase_started/.test(event.type))
  ) {
    const filled = ratio(Math.max(searches, 1), planned, 6);
    return {
      percent: Math.min(40, Math.round(15 + 25 * filled)),
      phase: "scan",
      label: scanLabel(searches, planned),
      settled: false,
    };
  }

  if (events.some((event) => event.type === "plan_ready" || event.type === "job_started")) {
    return {
      percent: 12,
      phase: "expand",
      label: "Expandindo variações do nicho",
      settled: false,
    };
  }

  return {
    percent: job.status === "queued" ? 4 : 8,
    phase: job.status === "queued" ? "queued" : "expand",
    label: job.status === "queued" ? "Na fila" : "Expandindo variações do nicho",
    settled: false,
  };
}

export function formatElapsed(startedAt: string | null | undefined, now = Date.now()): string {
  if (!startedAt) return "0 s";
  const started = new Date(startedAt).getTime();
  if (Number.isNaN(started)) return "0 s";
  const total = Math.max(0, Math.floor((now - started) / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  if (minutes <= 0) return `${seconds} s`;
  return `${minutes} min ${String(seconds).padStart(2, "0")} s`;
}
