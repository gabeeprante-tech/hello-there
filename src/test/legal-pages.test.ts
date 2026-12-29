import { describe, expect, it } from "vitest";

import {
  LEGAL_PAGES_ENABLED,
  legalPlaceholdersRemain,
  LEGAL_NAME,
  LEGAL_ID,
  SUPPORT_EMAIL,
  FORUM_CITY,
  SITE_DOMAIN,
} from "@/config/legal";
import { PRERENDER_ROUTES } from "@/config/prerender";

describe("legal pages flag", () => {
  it("stays off while the flag is false or a placeholder remains", () => {
    expect(LEGAL_PAGES_ENABLED).toBe(false);
    expect(
      legalPlaceholdersRemain([LEGAL_NAME, LEGAL_ID, SUPPORT_EMAIL, FORUM_CITY, SITE_DOMAIN]),
    ).toBe(true);
    expect(legalPlaceholdersRemain(["Minely Ltda", "12.345.678/0001-90"])).toBe(false);
    expect(PRERENDER_ROUTES).toEqual(["/", "/auth"]);
    expect(PRERENDER_ROUTES).not.toContain("/termos");
    expect(PRERENDER_ROUTES).not.toContain("/privacidade");
    expect(PRERENDER_ROUTES).not.toContain("/reembolso");
    expect(PRERENDER_ROUTES).not.toContain("/contato");
  });
});
