import { LEGAL_PAGES_ENABLED, LEGAL_PAGE_PATHS } from "@/config/legal";

const PUBLIC_ROUTES = ["/", "/auth"] as const;

/** Public routes that should be prerendered for anonymous visitors. */
export const PRERENDER_ROUTES = LEGAL_PAGES_ENABLED
  ? ([...PUBLIC_ROUTES, ...LEGAL_PAGE_PATHS] as const)
  : PUBLIC_ROUTES;
