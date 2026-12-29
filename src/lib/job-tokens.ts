import { isActiveStatus, type MySearch } from "@/lib/minely";
import { engineModeLabel } from "@/lib/metered-tokens";

export function reservedTokens(job: MySearch): number {
  return job.reserved_tokens ?? job.tokens_reserved ?? 100;
}

export function usedTokens(job: MySearch): number {
  return job.tokens_used ?? job.tokens_charged ?? 0;
}

export function refundedTokens(job: MySearch): number | null {
  if (job.tokens_refunded != null) return job.tokens_refunded;
  if (isActiveStatus(job.status)) return null;
  const used = job.tokens_used ?? job.tokens_charged;
  if (used == null) return null;
  return Math.max(0, reservedTokens(job) - used);
}

export function deliveredOffers(job: MySearch, fallback = 0): number {
  return job.offers_delivered ?? fallback;
}

export function jobEngineMode(job: MySearch): string | null {
  if (typeof job.engine_mode === "string" && job.engine_mode) return job.engine_mode;
  const summary = job.summary;
  if (summary && typeof summary === "object" && !Array.isArray(summary)) {
    const mode = (summary as { engine_mode?: unknown }).engine_mode;
    if (typeof mode === "string" && mode) return mode;
  }
  return null;
}

export function jobModeLabel(job: MySearch): string {
  return engineModeLabel({ engineMode: jobEngineMode(job), reserved: reservedTokens(job) });
}
