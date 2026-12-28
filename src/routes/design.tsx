import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { AnalysisStream } from "@/components/product/analysis-stream";
import { Composer, StreamingText, SuggestionChips } from "@/components/product/composer";
import {
  OfferCard,
  PlatformBadge,
  PriceStatusBadge,
  SkeletonCard,
} from "@/components/product/offer-card";
import { EmptyState } from "@/components/product/states";
import { TopNav } from "@/components/product/top-nav";
import { SessionGate } from "@/components/product/session-gate";
import { Clock, Flame, Layers, Sparkles } from "lucide-react";

import { HotFeed } from "@/components/app/hot-feed";
import { SearchBox } from "@/components/app/app-screen";
import { TokenRingButton } from "@/components/app/token-ring";
import { MiningTelemetry } from "@/components/app/mining-live";
import { miningPipeline } from "@/lib/minely";
import { MinelySelect } from "@/components/product/minely-select";
import { Aurora } from "@/components/product/ui";
import { BRAND_NAME, DEFAULT_DEMO_NICHE } from "@/config/brand";
import type { LandingData } from "@/lib/landing.server";
import { nicheCount } from "@/lib/offers";
import { landingQuery, sessionQuery } from "@/lib/queries";
import { signedInHome } from "@/lib/session-home";

const COLORS = [
  ["bg", "#0A0A0B"],
  ["surface-1", "#111113"],
  ["surface-2", "#17171A"],
  ["surface-3", "#1E1E22"],
  ["fg", "#F5F5F7"],
  ["fg-secondary", "#B4B4BC"],
  ["fg-muted", "#8A8A94"],
  ["accent", "#5B8CFF"],
  ["accent-hover", "#7AA1FF"],
] as const;

export const Route = createFileRoute("/design")({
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
      { title: `${BRAND_NAME} — design` },
      { name: "description", content: "Tokens, tipo e componentes do produto." },
      { name: "theme-color", content: "#0A0A0B" },
    ],
  }),
  component: DesignRoute,
});

function DesignRoute() {
  const navigate = useNavigate();
  const session = useQuery(sessionQuery);

  useEffect(() => {
    if (import.meta.env.DEV) return;
    if (!session.isFetched) return;
    void navigate({ to: signedInHome(Boolean(session.data)), replace: true });
  }, [navigate, session.data, session.isFetched]);

  if (!import.meta.env.DEV) return <SessionGate />;
  return <DesignPage />;
}

function DesignPage() {
  const data = Route.useLoaderData();
  const sample = data.samples[0];
  const niche = sample?.niche ?? DEFAULT_DEMO_NICHE;
  const count = nicheCount(data.run?.niche_counts, niche);
  const [idle, setIdle] = useState("");
  const [busy, setBusy] = useState(niche);
  const [sort, setSort] = useState("hot");
  const [idea, setIdea] = useState("");

  return (
    <div className="min-h-svh bg-bg text-fg">
      <TopNav />
      <main className="mx-auto max-w-[1120px] page-x pb-24 pt-24">
        <p className="type-eyebrow">Design system</p>
        <h1 className="type-h1 mt-4 max-w-[16ch]">Uma cor. Muito ar. Um compositor.</h1>

        <section className="mt-20">
          <h2 className="type-h3">Saldo</h2>
          <div className="mt-8 flex items-center gap-4">
            <TokenRingButton balance={800} capacity={1000} onClick={() => undefined} />
            <TokenRingButton balance={180} capacity={1000} onClick={() => undefined} />
            <TokenRingButton balance={0} capacity={1000} onClick={() => undefined} />
          </div>
        </section>

        <section className="mt-20">
          <h2 className="type-h3">Seleção</h2>
          <div className="mt-8 max-w-sm">
            <MinelySelect
              label="Ordenar"
              value={sort}
              onValueChange={setSort}
              options={[
                { value: "hot", label: "Mais quentes", icon: Flame },
                { value: "ads", label: "Mais anúncios ativos", icon: Layers },
                { value: "months", label: "Mais tempo rodando", icon: Clock },
                { value: "recent", label: "Mais recentes", icon: Sparkles },
              ]}
            />
          </div>
        </section>

        <section className="mt-20">
          <h2 className="type-h3">Filtros</h2>
          <div className="mt-8">
            <HotFeed offers={[]} loading={false} error={null} />
          </div>
        </section>

        <section className="mt-20">
          <h2 className="type-h3">Mineração ao vivo</h2>
          <div className="mt-8">
            <MiningTelemetry
              status="running"
              idea="renda extra com ia"
              stage="library"
              offers={[
                {
                  page_id: "demo-offer",
                  offer_name: "Oferta de prévia",
                  niche: "Renda extra",
                  advertiser: "Ateliê Norte",
                  page_avatar_url: null,
                  ad_copy: null,
                  cta_text: null,
                  creative_thumb_url: null,
                  creative_type: null,
                  sample_creatives: [],
                  active_ads: 18,
                  months_running: null,
                  earliest_start: null,
                  verified_price: null,
                  price: null,
                  price_status: null,
                  currency: null,
                  checkout_platform: null,
                  checkout_url: null,
                  funnel: null,
                  landing_url: null,
                  ad_library_url: null,
                  example_ad_url: null,
                  distinct_searches: null,
                  times_seen: null,
                  hot_score: null,
                  score: null,
                  face_dependent: null,
                  last_seen: null,
                  rank: 1,
                },
              ]}
              steps={miningPipeline(
                "running",
                [
                  {
                    job_id: "demo",
                    seq: 1,
                    type: "search_progress",
                    stage: null,
                    percent: 28,
                    message: null,
                    payload: {
                      queries: ["renda extra", "renda extra com ia"],
                      advertiser: "Ateliê Norte",
                      searches: 6,
                    },
                    created_at: null,
                  },
                ],
                { searches: 6, advertisers: 0, pages: 0, offers: 0 },
              )}
              terms={["renda extra", "renda extra com ia"]}
              counters={{ searches: 6, advertisers: 0, pages: 0, offers: 0 }}
              boardEvents={[
                {
                  job_id: "demo",
                  seq: 1,
                  type: "search_progress",
                  stage: "library",
                  percent: 28,
                  message: '"renda extra": 18 anúncios ativos (4/12)',
                  payload: {
                    queries: ["renda extra", "renda extra com ia"],
                    advertiser: "Ateliê Norte",
                    searches: 6,
                  },
                  created_at: null,
                },
                {
                  job_id: "demo",
                  seq: 2,
                  type: "search_progress",
                  stage: "library",
                  percent: 36,
                  message: '"renda extra com ia": 11 anúncios ativos (5/12)',
                  payload: { searches: 6 },
                  created_at: null,
                },
              ]}
              events={[
                {
                  job_id: "demo",
                  seq: 4,
                  type: "advertiser_progress",
                  stage: "library",
                  percent: 42,
                  message: "Mais um anunciante analisado.",
                  payload: { advertiser: "Ateliê Norte" },
                  created_at: null,
                },
                {
                  job_id: "demo",
                  seq: 3,
                  type: "search_progress",
                  stage: "library",
                  percent: 36,
                  message: '"renda extra com ia": 11 anúncios ativos (5/12)',
                  payload: {},
                  created_at: null,
                },
                {
                  job_id: "demo",
                  seq: 2,
                  type: "search_progress",
                  stage: "library",
                  percent: 28,
                  message: '"renda extra": 18 anúncios ativos (4/12)',
                  payload: {},
                  created_at: null,
                },
                {
                  job_id: "demo",
                  seq: 1,
                  type: "job_started",
                  stage: null,
                  percent: 8,
                  message: null,
                  payload: {},
                  created_at: null,
                },
              ]}
              percent={28}
              indeterminate={false}
              queued={false}
            />
          </div>
        </section>

        <section className="mt-20">
          <h2 className="type-h3">Nova busca</h2>
          <div className="mt-8">
            <SearchBox
              idea={idea}
              balanceReady
              canAfford
              starting={false}
              error={null}
              idle
              onIdea={setIdea}
              onLaunch={() => undefined}
              onNeedTokens={() => undefined}
            />
          </div>
        </section>

        <section className="mt-20">
          <h2 className="type-h3">Cor</h2>
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3">
            {COLORS.map(([name, hex]) => (
              <div key={name} className="min-w-0">
                <div
                  className="h-20 rounded-lg border border-hairline"
                  style={{ background: hex }}
                />
                <p className="mt-2 type-caption text-fg-secondary">
                  {name} · {hex}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-20">
          <h2 className="type-h3">Tipo</h2>
          <div className="mt-8 space-y-8">
            <p className="type-display max-w-full">Ofertas</p>
            <p className="type-h1">O que vamos minerar hoje?</p>
            <p className="type-h2">Do anúncio ao ranking.</p>
            <p className="type-h3">Nome do anunciante</p>
            <p className="type-body-lg max-w-[600px] text-fg-secondary">
              Texto de apoio, largo o bastante para uma frase respirar.
            </p>
            <p className="type-caption text-fg-muted">12/12/2026 · 92 ofertas · mono</p>
            <p className="type-eyebrow">Eyebrow</p>
          </div>
        </section>

        <section className="mt-20">
          <h2 className="type-h3">Raio, sombra, brilho</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            <div className="h-28 rounded-sm border border-hairline bg-surface-1 shadow-card" />
            <div className="h-28 rounded-lg border border-hairline bg-surface-1 shadow-card" />
            <div className="composer-stage relative h-28">
              <div className="aurora-core" />
              <div className="composer h-full" />
            </div>
          </div>
          <div className="relative mt-6 h-48 overflow-hidden rounded-xl border border-hairline">
            <Aurora size="sm" />
          </div>
        </section>

        <section className="mt-20 max-w-[720px]">
          <h2 className="type-h3">Composer</h2>
          <div className="mt-8 space-y-8">
            <div>
              <p className="type-caption mb-3 text-fg-muted">idle</p>
              <Composer value={idle} onChange={setIdle} onSubmit={() => undefined} />
            </div>
            <div>
              <p className="type-caption mb-3 text-fg-muted">foco</p>
              <Composer
                value="Beleza"
                onChange={() => undefined}
                onSubmit={() => undefined}
                forceFocus
              />
            </div>
            <div>
              <p className="type-caption mb-3 text-fg-muted">analisando</p>
              <Composer
                value={busy}
                onChange={setBusy}
                onSubmit={() => undefined}
                analyzing
                onStop={() => undefined}
              />
            </div>
            <div>
              <p className="type-caption mb-3 text-fg-muted">digitando</p>
              <p className="text-[18px]">
                <StreamingText text="Culinária para vender" caret />
              </p>
            </div>
            <SuggestionChips active="Beleza" onSelect={() => undefined} />
          </div>
        </section>

        <section className="relative mt-20 h-56 max-w-[720px] overflow-hidden rounded-xl border border-hairline">
          <p className="type-caption absolute left-4 top-4 text-fg-muted">dock</p>
          <div className="absolute inset-x-4 bottom-4">
            <Composer value="" onChange={() => undefined} onSubmit={() => undefined} />
          </div>
        </section>

        <section className="mt-20 max-w-[760px]">
          <h2 className="type-h3">Oferta, selos, análise</h2>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <PriceStatusBadge kind="verified" />
            <PriceStatusBadge kind="unverified" />
            <PlatformBadge name="Hotmart" />
            <PlatformBadge name="Kiwify" />
            <PlatformBadge name="Payt" />
            <PlatformBadge name="WhatsApp" />
          </div>
          {sample && (
            <div className="mt-8">
              <OfferCard offer={sample} />
            </div>
          )}
          <div className="mt-10">
            <AnalysisStream run={data.run} niche={niche} count={count} onReplay={() => undefined} />
          </div>
          <div className="mt-10">
            <EmptyState
              title="Em breve neste nicho"
              text="Ainda não mineramos Costura. Por enquanto, veja os nichos da coleta."
            />
          </div>
          <div className="mt-6">
            <SkeletonCard />
          </div>
        </section>
      </main>
    </div>
  );
}
