import { describe, expect, it } from "vitest";

import { minedLabel, parseLandingProof, relativeSeenLabel } from "@/lib/landing-proof";

describe("landing proof", () => {
  it("keeps only real catalog counts and one offer", () => {
    const proof = parseLandingProof({
      offers_7d: 12,
      niches_7d: 4,
      offer: {
        niche: "Pets",
        offer_name: "Tapete gelado",
        active_ads: 140,
        months_running: 3,
        days_running: 96,
        seen_at: "2026-12-29T05:00:00.000Z",
        creative_thumb_url: "https://cdn.example/thumb.webp",
      },
    });
    expect(proof?.offers7d).toBe(12);
    expect(proof?.offer?.activeAds).toBe(140);
    expect(proof?.offer?.thumbUrl).toBe("https://cdn.example/thumb.webp");
  });

  it("hides the block when the payload has no real counts", () => {
    expect(parseLandingProof(null)).toBeNull();
    expect(parseLandingProof({ offers_7d: 0, niches_7d: 0, offer: null })).toBeNull();
    expect(parseLandingProof({ offers_7d: "nope", niches_7d: 2 })).toBeNull();
  });

  it("formats a relative capture time", () => {
    const now = Date.parse("2026-12-29T08:00:00.000Z");
    expect(relativeSeenLabel("2026-12-29T05:00:00.000Z", now)).toBe("há 3 h");
    expect(minedLabel("2026-12-29T05:00:00.000Z", now)).toBe("Minerado hoje");
    expect(minedLabel("2026-12-27T05:00:00.000Z", now)).toBe("Minerado recentemente");
  });
});
