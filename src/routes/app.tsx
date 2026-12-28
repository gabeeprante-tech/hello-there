import { createFileRoute } from "@tanstack/react-router";

import { AppScreen } from "@/components/app/app-screen";
import { BRAND_NAME } from "@/config/brand";

type AppView = "feed" | "busca" | "historico";

type AppSearch = { nicho?: string; aba?: AppView; job?: string };

export const Route = createFileRoute("/app")({
  validateSearch: (search: Record<string, unknown>): AppSearch => {
    const result: AppSearch = {};
    const nicho = search["nicho"];
    if (typeof nicho === "string" && nicho.trim()) result.nicho = nicho.trim().slice(0, 80);
    const aba = search["aba"];
    if (aba === "busca" || aba === "historico" || aba === "feed") result.aba = aba;
    const job = search["job"];
    if (typeof job === "string" && job.trim()) result.job = job.trim().slice(0, 80);
    return result;
  },
  head: () => ({
    meta: [
      { title: `${BRAND_NAME} — ofertas quentes` },
      { name: "description", content: "Veja as ofertas quentes e acompanhe a mineração ao vivo." },
      { name: "theme-color", content: "#0A0A0B" },
    ],
  }),
  component: AppRoute,
});

function AppRoute() {
  const search = Route.useSearch();
  const view = search.job ? "busca" : (search.aba ?? "feed");
  return <AppScreen nicho={search.nicho} view={view} jobId={search.job} />;
}
