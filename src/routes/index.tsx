import { useEffect } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { LandingPage } from "@/components/landing/landing-page";
import { BRAND_DESCRIPTION, BRAND_NAME } from "@/config/brand";
import type { LandingData } from "@/lib/landing.server";
import { buscaSearchForIdea, readPendingIdea } from "@/lib/pending-idea";
import { landingQuery, sessionQuery } from "@/lib/queries";

type LandingSearch = { nicho?: string; rec?: "1" };

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): LandingSearch => {
    const result: LandingSearch = {};
    const nicho = search["nicho"];
    const rec = search["rec"];
    if (typeof nicho === "string" && nicho.trim()) result.nicho = nicho.trim().slice(0, 80);
    if (rec === "1" || rec === 1) result.rec = "1";
    return result;
  },
  loader: async ({ context }): Promise<LandingData> => {
    try {
      return await context.queryClient.ensureQueryData(landingQuery);
    } catch (error) {
      console.error(error);
      return { run: null, samples: [] };
    }
  },
  head: () => ({
    meta: [
      { title: `${BRAND_NAME} — ofertas escaladas por nicho` },
      { name: "description", content: BRAND_DESCRIPTION },
      { name: "theme-color", content: "#0A0A0B" },
    ],
  }),
  component: Home,
});

function Home() {
  const data = Route.useLoaderData();
  const search = Route.useSearch();
  const navigate = useNavigate();
  const session = useQuery(sessionQuery);

  useEffect(() => {
    if (session.isFetched && session.data) {
      const idea = readPendingIdea();
      void navigate({
        to: "/app",
        search: idea ? buscaSearchForIdea(idea) : {},
        replace: true,
      });
    }
  }, [navigate, session.data, session.isFetched]);

  return <LandingPage data={data} nicho={search.nicho} record={search.rec === "1"} />;
}
