import { beforeEach, describe, expect, it } from "vitest";

import {
  buscaSearchForIdea,
  clearPendingIdea,
  normalizeIdea,
  readPendingIdea,
  resolvePendingIdea,
  savePendingIdea,
} from "@/lib/pending-idea";
import { LEGAL_LINKS, LAST_UPDATED } from "@/config/legal";
import { PRERENDER_ROUTES } from "@/config/prerender";

describe("pending idea", () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it("keeps a trimmed idea and drops empty text", () => {
    expect(normalizeIdea("  velas aromáticas  ")).toBe("velas aromáticas");
    expect(normalizeIdea("   ")).toBeNull();
    expect(normalizeIdea(null)).toBeNull();
  });

  it("stores the idea until the search starts", () => {
    savePendingIdea("crochê para renda extra");
    expect(readPendingIdea()).toBe("crochê para renda extra");
    clearPendingIdea();
    expect(readPendingIdea()).toBeNull();
  });

  it("prefers the URL idea and writes it to session storage", () => {
    savePendingIdea("antiga");
    expect(resolvePendingIdea("confeitaria")).toBe("confeitaria");
    expect(readPendingIdea()).toBe("confeitaria");
    expect(resolvePendingIdea(null)).toBe("confeitaria");
  });

  it("opens Nova busca with the saved idea and does not start a job", () => {
    expect(buscaSearchForIdea("renda extra")).toEqual({ aba: "busca", nicho: "renda extra" });
  });
});

describe("legal and prerender config", () => {
  it("lists the public legal routes and the current version date", () => {
    expect(LAST_UPDATED).toBe("29/12/2026");
    expect(LEGAL_LINKS.map((link) => link.to)).toEqual([
      "/termos",
      "/privacidade",
      "/reembolso",
      "/contato",
    ]);
    expect(PRERENDER_ROUTES).toEqual([
      "/",
      "/auth",
      "/termos",
      "/privacidade",
      "/reembolso",
      "/contato",
    ]);
  });
});
