import { describe, expect, it } from "vitest";

import {
  cappedCharge,
  clampSearchCap,
  continueSearchCap,
  meteredCharge,
  engineModeLabel,
  receiptLabel,
  refundTokens,
} from "@/lib/metered-tokens";
import { getScaleTier } from "@/lib/scale-tier";

import {
  applyEventCounters,
  hotToTile,
  liveOfferFromRow,
  monthsRunningLabel,
  tokenCapacity,
  tokenFillRatio,
  tokenRingTone,
} from "@/lib/minely";

describe("live offers", () => {
  it("reads a provisional offer from the job payload", () => {
    const offer = liveOfferFromRow({
      job_id: "job",
      page_id: "page-1",
      status: "provisional",
      rank: 2,
      payload: {
        offer_name: "Curso de velas",
        advertiser: "Ateliê Norte",
        landing_url: "https://example.com/velas",
        active_ads: 18,
      },
      updated_at: null,
    });
    expect(offer?.offer_name).toBe("Curso de velas");
    expect(offer?.advertiser).toBe("Ateliê Norte");
    expect(offer?.active_ads).toBe(18);
  });

  it("hides a removed offer", () => {
    expect(
      liveOfferFromRow({
        job_id: "job",
        page_id: "page-2",
        status: "removed",
        rank: 1,
        payload: { offer_name: "Sumiu" },
        updated_at: null,
      }),
    ).toBeNull();
  });
});

describe("creative fields", () => {
  it("prefers the hot offer column and falls back to the payload", () => {
    const tile = hotToTile({
      page_id: "p1",
      niche: "Velas",
      offer_name: "Curso",
      advertiser: "Ateliê",
      landing_url: null,
      verified_price: null,
      price_status: "verified",
      currency: "BRL",
      checkout_platform: "Hotmart",
      ad_library_url: null,
      active_ads: 12,
      months_running: 4,
      score: null,
      times_seen: null,
      distinct_searches: 3,
      first_seen: null,
      last_seen: null,
      hot_score: 80,
      updated_at: null,
      creative_thumb_url: "https://cdn.example.com/top.jpg",
      payload: {
        creative_thumb_url: "https://cdn.example.com/payload.jpg",
        hook: "Aprenda a fazer velas em casa.",
        page_avatar_url: "https://cdn.example.com/avatar.jpg",
        cta_text: "Saiba mais",
        sample_creatives: [
          {
            thumb_url: "https://cdn.example.com/a.jpg",
            media_type: "image",
            ad_url: "https://example.com/ad",
            copy: "Primeiro criativo",
          },
        ],
      },
    });
    expect(tile.creative_thumb_url).toBe("https://cdn.example.com/top.jpg");
    expect(tile.ad_copy).toBe("Aprenda a fazer velas em casa.");
    expect(tile.page_avatar_url).toBe("https://cdn.example.com/avatar.jpg");
    expect(tile.cta_text).toBe("Saiba mais");
    expect(tile.sample_creatives).toHaveLength(1);
  });
});

describe("token ring", () => {
  it("fills from the credited total and empties at zero", () => {
    expect(tokenCapacity(400, 500)).toBe(500);
    expect(tokenFillRatio(400, 500)).toBeCloseTo(0.8);
    expect(tokenFillRatio(0, 500)).toBe(0);
    expect(tokenRingTone(0.8, 400)).toBe("ok");
    expect(tokenRingTone(0.2, 40)).toBe("low");
    expect(tokenRingTone(0, 0)).toBe("empty");
  });
});

describe("months label", () => {
  it("calls a zero or missing run Novo", () => {
    expect(monthsRunningLabel(0)).toBe("Novo");
    expect(monthsRunningLabel(null)).toBe("Novo");
    expect(monthsRunningLabel(6)).toBe("6 meses");
  });
});

describe("search counters", () => {
  it("keeps the highest absolute count and never shows who searched", () => {
    const first = applyEventCounters(
      { searches: 0, advertisers: 0, pages: 0, offers: 0 },
      {
        job_id: "job",
        seq: 1,
        type: "advertiser_progress",
        stage: null,
        percent: 20,
        message: null,
        payload: { advertisers_analyzed: 4 },
        created_at: null,
      },
    );
    const second = applyEventCounters(first, {
      job_id: "job",
      seq: 2,
      type: "offer_found",
      stage: null,
      percent: 40,
      message: "Uma oferta entrou.",
      payload: {},
      created_at: null,
    });
    expect(second.advertisers).toBe(4);
    expect(second.offers).toBe(1);
    expect(JSON.stringify(second)).not.toMatch(/user|email|quem/i);
  });
});

describe("scale tiers", () => {
  it("maps active ad counts onto the four scale tiers", () => {
    expect(getScaleTier(837)?.id).toBe("hot");
    expect(getScaleTier(300)?.label).toBe("HOT");
    expect(getScaleTier(299)?.id).toBe("escalando");
    expect(getScaleTier(100)?.label).toBe("ESCALANDO");
    expect(getScaleTier(99)?.id).toBe("tracao");
    expect(getScaleTier(30)?.label).toBe("TRAÇÃO");
    expect(getScaleTier(29)?.id).toBe("inicio");
    expect(getScaleTier(0)?.label).toBe("INÍCIO");
    expect(getScaleTier(null)).toBeNull();
  });
});

describe("metered tokens", () => {
  it("charges 25 base plus 2 per page and 5 per offer", () => {
    expect(meteredCharge(0, 0)).toBe(25);
    expect(meteredCharge(3, 2)).toBe(25 + 6 + 10);
    expect(cappedCharge(40, 20, 100)).toBe(100);
  });

  it("clamps the search cap to 40–500 and adds 50 for a continuation", () => {
    expect(clampSearchCap(12)).toBe(40);
    expect(clampSearchCap(900)).toBe(500);
    expect(clampSearchCap(100)).toBe(100);
    expect(continueSearchCap(100)).toBe(150);
    expect(continueSearchCap(480)).toBe(500);
  });

  it("refunds the unused reservation and labels the receipt", () => {
    expect(refundTokens(100, 42)).toBe(58);
    expect(receiptLabel({ used: 42, refunded: 58, offers: 7 })).toBe(
      "42 tokens usados · 58 devolvidos · 7 ofertas",
    );
    expect(receiptLabel({ used: 100, refunded: 0, offers: 4 })).toBe(
      "100 tokens usados · teto atingido",
    );
    expect(receiptLabel({ used: 0, refunded: 100, offers: 0 })).toBe(
      "0 tokens cobrados · estorno integral",
    );
  });

  it("names the engine mode and falls back to the reserved cap", () => {
    expect(engineModeLabel({ engineMode: "apex", reserved: 100 })).toBe("Minely Apex");
    expect(engineModeLabel({ reserved: 60 })).toBe("Minely Flash");
    expect(engineModeLabel({ reserved: 100 })).toBe("Minely Pulse");
    expect(engineModeLabel({ reserved: 150 })).toBe("até 150 tokens");
  });
});
