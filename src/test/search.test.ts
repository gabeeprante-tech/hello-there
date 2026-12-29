import { describe, expect, it } from "vitest";

import { analysisSteps, resolveNiche, resultCount } from "@/lib/search";

describe("niche resolution", () => {
  const known = ["Culinária para vender", "Beleza", "Artesanato"];

  it("matches name, slug and a partial", () => {
    expect(resolveNiche("culinaria", known)).toBe("Culinária para vender");
    expect(resolveNiche("culinaria-para-vender", known)).toBe("Culinária para vender");
    expect(resolveNiche("artesanato ", known)).toBe("Artesanato");
  });

  it("does not treat estética as beleza", () => {
    expect(resolveNiche("Estética", known)).toBeNull();
    expect(resolveNiche("Costura", known)).toBeNull();
  });
});

describe("analysis lines", () => {
  it("omits a metric when it is null and never mentions unique ads", () => {
    const lines = analysisSteps({ advertisers_analyzed: null, total_active_ads: 4240 });
    expect(lines.some((line) => line.text.includes("anunciantes"))).toBe(false);
    expect(lines.some((line) => line.text.includes("4.240"))).toBe(true);
    expect(lines.some((line) => line.text.toLowerCase().includes("unique"))).toBe(false);
  });

  it("falls back to the shown count only when niche_counts has no entry", () => {
    expect(resultCount({ Beleza: 23 }, "Beleza", 4)).toBe(23);
    expect(resultCount({ Beleza: 23 }, "Costura", 4)).toBe(4);
    expect(resultCount(null, "Beleza", 4)).toBe(4);
  });
});
