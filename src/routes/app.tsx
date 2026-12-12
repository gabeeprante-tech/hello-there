import { createFileRoute } from "@tanstack/react-router";

import { AppScreen } from "@/components/app/app-screen";
import { BRAND_NAME } from "@/config/brand";

type AppSearch = { nicho?: string; preview?: "1" };

export const Route = createFileRoute("/app")({
  validateSearch: (search: Record<string, unknown>): AppSearch => {
    const result: AppSearch = {};
    const nicho = search["nicho"];
    if (typeof nicho === "string" && nicho.trim()) result.nicho = nicho.trim().slice(0, 80);
    const preview = search["preview"];
    if (preview === "1" || preview === 1) result.preview = "1";
    return result;
  },
  head: () => ({
    meta: [
      { title: `${BRAND_NAME} — minerar nicho` },
      { name: "description", content: "Pergunte um nicho e leia as ofertas escaladas." },
      { name: "theme-color", content: "#0A0A0B" },
    ],
  }),
  component: AppRoute,
});

function previewEnabled(flag: string | undefined): boolean {
  return import.meta.env.DEV && flag === "1";
}

function AppRoute() {
  const search = Route.useSearch();
  return <AppScreen nicho={search.nicho} preview={previewEnabled(search.preview)} />;
}
