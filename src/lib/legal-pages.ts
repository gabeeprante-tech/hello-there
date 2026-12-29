import { notFound } from "@tanstack/react-router";

import { LEGAL_PAGES_ENABLED } from "@/config/legal";

/** Legal routes stay unpublished until the company data and the flag are ready. */
export function requireLegalPages(): void {
  if (!LEGAL_PAGES_ENABLED) throw notFound();
}
