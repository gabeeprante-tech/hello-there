import { describe, expect, it } from "vitest";

import { applyEventCounters, liveOfferFromRow } from "@/lib/minely";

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
