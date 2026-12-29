import { supabase } from "@/integrations/supabase/client";

export type LandingProofTier = "HOT" | "ESCALANDO";

export type LandingProofOffer = {
  niche: string;
  activeAds: number;
  monthsRunning: number | null;
  daysRunning: number | null;
  tier: LandingProofTier;
  seenAt: string;
  thumbUrl: string | null;
};

export type LandingProof = {
  offers7d: number;
  niches7d: number;
  offer: LandingProofOffer | null;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return value != null && typeof value === "object" ? (value as Record<string, unknown>) : null;
}

function asCount(value: unknown): number | null {
  const n = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n);
}

function asText(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function asThumb(value: unknown): string | null {
  const text = asText(value);
  return text && /^https?:\/\//.test(text) ? text : null;
}

function asTier(value: unknown, activeAds: number): LandingProofTier | null {
  if (value === "HOT" || value === "ESCALANDO") return value;
  if (activeAds >= 300) return "HOT";
  if (activeAds >= 100) return "ESCALANDO";
  return null;
}

export function parseLandingProof(value: unknown): LandingProof | null {
  const row = asRecord(value);
  if (!row) return null;
  const offers7d = asCount(row["offers_7d"]);
  const niches7d = asCount(row["niches_7d"]);
  if (offers7d == null || niches7d == null) return null;

  const rawOffer = asRecord(row["offer"]);
  let offer: LandingProofOffer | null = null;
  if (rawOffer) {
    const activeAds = asCount(rawOffer["active_ads"]);
    const seenAt = asText(rawOffer["seen_at"]);
    const niche = asText(rawOffer["niche"]);
    const tier = activeAds == null ? null : asTier(rawOffer["tier"], activeAds);
    if (activeAds != null && activeAds >= 100 && seenAt && niche && tier) {
      offer = {
        niche,
        activeAds,
        monthsRunning: asCount(rawOffer["months_running"]),
        daysRunning: asCount(rawOffer["days_running"]),
        tier,
        seenAt,
        thumbUrl: asThumb(rawOffer["creative_thumb_url"]),
      };
    }
  }

  if (offers7d === 0 && !offer) return null;
  return { offers7d, niches7d, offer };
}

export function relativeSeenLabel(iso: string, now = Date.now()): string | null {
  const then = Date.parse(iso);
  if (!Number.isFinite(then)) return null;
  const delta = Math.max(0, now - then);
  const minutes = Math.floor(delta / 60_000);
  if (minutes < 1) return "agora";
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 48) return `há ${hours} h`;
  const days = Math.floor(hours / 24);
  return `há ${days} d`;
}

export function minedLabel(iso: string, now = Date.now()): string {
  const then = Date.parse(iso);
  if (!Number.isFinite(then)) return "Minerado recentemente";
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  return then >= start.getTime() ? "Minerado hoje" : "Minerado recentemente";
}

export async function fetchLandingProof(): Promise<LandingProof | null> {
  const { data, error } = await supabase.rpc("landing_proof");
  if (error) return null;
  return parseLandingProof(data);
}
