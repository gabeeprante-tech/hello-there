import { describe, expect, it } from "vitest";

import {
  formatDateBR,
  formatInt,
  matchesNiche,
  nicheCount,
  offersToCsv,
  priceBadgeKind,
  priceDisplay,
  priceKind,
  slugify,
  sortOffers,
  type Offer,
} from "@/lib/offers";

describe("price rule", () => {
  it("shows the price only when it was verified", () => {
    expect(priceDisplay({ price: "R$ 10,00", price_status: "verified_checkout" })).toBe("R$ 10,00");
    expect(priceDisplay({ price: "R$ 47,00", price_status: "verified_visible_text" })).toBe(
      "R$ 47,00",
    );
  });

  it("never shows an unverified price", () => {
    expect(priceDisplay({ price: "R$ 10,00", price_status: "unverified" })).toBe("ver na página");
  });

  it("shows a dash when there is no price", () => {
    expect(priceDisplay({ price: "R$ 10,00", price_status: "none" })).toBe("—");
    expect(priceDisplay({ price: "  ", price_status: "verified_checkout" })).toBe("—");
    expect(priceBadgeKind({ price: null, price_status: "verified_checkout" })).toBe("none");
  });

  it("maps statuses to kinds", () => {
    expect(priceKind("verified_checkout")).toBe("verified");
    expect(priceKind("unverified")).toBe("unverified");
    expect(priceKind("none")).toBe("none");
  });
});

describe("formatting", () => {
  it("formats dates without shifting the day", () => {
    expect(formatDateBR("2026-12-11")).toBe("11/12/2026");
    expect(formatDateBR("2026-01-01")).toBe("01/01/2026");
  });

  it("formats integers in pt-BR", () => {
    expect(formatInt(4240)).toBe("4.240");
    expect(formatInt(607)).toBe("607");
  });
});

describe("niches", () => {
  it("matches ignoring accents and case, exact or partial either way", () => {
    expect(matchesNiche("Culinária para vender", "culinaria para vender")).toBe(true);
    expect(matchesNiche("Culinária para vender", "CULINARIA")).toBe(true);
    expect(matchesNiche("Beleza", "beleza e estética")).toBe(true);
    expect(matchesNiche("Beleza", "Artesanato")).toBe(false);
    expect(matchesNiche("Beleza", "")).toBe(false);
  });

  it("slugifies", () => {
    expect(slugify("Culinária para vender")).toBe("culinaria-para-vender");
  });

  it("reads the per-niche count from niche_counts", () => {
    const counts = { "Culinária para vender": 27, Beleza: 23, Artesanato: 42 };
    expect(nicheCount(counts, "Culinária para vender")).toBe(27);
    expect(nicheCount(counts, "artesanato")).toBe(42);
    expect(nicheCount(counts, "Costura")).toBeNull();
    expect(nicheCount(null, "Beleza")).toBeNull();
  });
});

const base: Offer = {
  id: "1",
  run_id: "r",
  rank: 1,
  score: 9.5,
  niche: "Beleza",
  advertiser: 'Loja "A", Ltda',
  product: "Curso",
  active_ads: 10,
  earliest_start: "2026-06-01",
  months_running: 5,
  days_seen: 2,
  days_total: 2,
  price: "R$ 97,00",
  price_status: "unverified",
  checkout_platform: "Hotmart",
  checkout_raw: null,
  funnel: null,
  ad_library_url: null,
  landing_url: null,
  checkout_url: null,
  example_ad_url: null,
  page_id: null,
  hook: null,
  face_dependent: null,
  is_public_sample: false,
  created_at: null,
};

describe("lists", () => {
  it("sorts by ads and by months, highest first", () => {
    const list = [
      { rank: 1, active_ads: 5, months_running: 9 },
      { rank: 2, active_ads: 50, months_running: 2 },
    ];
    expect(sortOffers(list, "ads").map((o) => o.rank)).toEqual([2, 1]);
    expect(sortOffers(list, "months").map((o) => o.rank)).toEqual([1, 2]);
    expect(sortOffers([...list].reverse(), "rank").map((o) => o.rank)).toEqual([1, 2]);
  });

  it("exports CSV with the price rule applied", () => {
    const [header, row] = offersToCsv([base]).split("\n");
    expect(header?.startsWith("rank,score,nicho,anunciante,produto,anuncios_ativos")).toBe(true);
    expect(row).toContain("ver na página");
    expect(row).not.toContain("97");
    expect(row).toContain('"Loja ""A"", Ltda"');
  });
});
