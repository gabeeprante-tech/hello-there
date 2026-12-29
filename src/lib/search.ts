import { SUGGESTED_NICHES } from "@/config/brand";
import {
  formatInt,
  matchesNiche,
  nicheCount,
  normalize,
  slugify,
  type RunSummary,
} from "@/lib/offers";

/** Niche names that actually have a collection, in the run's own order. */
export function knownNiches(
  run: Pick<RunSummary, "niches" | "niche_counts"> | null | undefined,
): string[] {
  const seen = new Set<string>();
  const names = [...(run?.niches ?? []), ...Object.keys(run?.niche_counts ?? {})];
  const out: string[] = [];
  for (const name of names) {
    const key = normalize(name);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(name);
  }
  return out;
}

/**
 * Case- and accent-insensitive niche match.
 * Exact name or slug wins. Partial matches need at least 3 characters
 * ("culinaria", "artesanato") so a single letter does not hit every niche.
 */
export function resolveNiche(
  query: string | null | undefined,
  known: readonly string[],
): string | null {
  const q = normalize(query);
  const slug = slugify(query);
  if (!q) return null;
  const exact = known.find((name) => normalize(name) === q || slugify(name) === slug);
  if (exact) return exact;
  if (q.length < 3) return null;
  const matches = known.filter((name) => matchesNiche(name, query));
  if (matches.length === 0) return null;
  const contained = matches.filter(
    (name) => normalize(name).includes(q) || slugify(name).includes(slug),
  );
  const pool = contained.length > 0 ? contained : matches;
  return [...pool].sort((a, b) => a.length - b.length)[0] ?? null;
}

/** "A, B e C" — used when listing the niches that exist in this run. */
export function joinAnd(items: readonly string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  if (items.length === 2) return `${items[0]} e ${items[1]}`;
  return `${items.slice(0, -1).join(", ")} e ${items[items.length - 1]}`;
}

export type AnalysisStep = { text: string; time: string };

/** Lines before the final check. A metric line is omitted when its value is null. */
export function analysisSteps(
  run: Pick<RunSummary, "advertisers_analyzed" | "total_active_ads"> | null | undefined,
): AnalysisStep[] {
  const steps: AnalysisStep[] = [];
  if (run?.advertisers_analyzed != null) {
    steps.push({
      text: `IA analisando ${formatInt(run.advertisers_analyzed)} anunciantes…`,
      time: "0.4s",
    });
  }
  if (run?.total_active_ads != null) {
    steps.push({
      text: `${formatInt(run.total_active_ads)} anúncios ativos nas ofertas finalistas…`,
      time: "0.9s",
    });
  }
  steps.push({ text: "lendo páginas de venda e checkouts…", time: "1.6s" });
  steps.push({ text: "cruzando volume × tempo no ar…", time: "2.4s" });
  return steps;
}

export function samplesForNiche<T extends { niche: string; rank: number }>(
  samples: readonly T[],
  niche: string,
  limit = 4,
): T[] {
  return [...samples]
    .filter((sample) => matchesNiche(sample.niche, niche))
    .sort((a, b) => a.rank - b.rank)
    .slice(0, limit);
}

/** Per-niche count from the run. Falls back to how many cards we can show. */
export function resultCount(
  counts: Record<string, number> | null | undefined,
  niche: string,
  shown: number,
): number {
  return nicheCount(counts, niche) ?? shown;
}

export function nicheSlug(name: string): string {
  return slugify(name);
}

/** Router search object that omits `nicho` instead of setting it to undefined. */
export function nichoParam(nicho: string | null | undefined): { nicho?: string } {
  if (!nicho) return {};
  return { nicho };
}

/** Chips the landing and the app always offer, in brand order. */
export function suggestedNiches(): readonly string[] {
  return SUGGESTED_NICHES;
}
