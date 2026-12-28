import { isActiveStatus, type MySearch } from "@/lib/minely";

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
