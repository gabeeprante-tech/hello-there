import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Check, Lock, X } from "lucide-react";

import { DEFAULT_DEMO_NICHE, SUGGESTED_NICHES } from "@/config/brand";
import { supabase } from "@/integrations/supabase/client";
import type { LandingData } from "@/lib/landing.server";
import { formatDateBR, formatInt, slugify, type OfferCardData } from "@/lib/offers";
import { savePendingIdea } from "@/lib/pending-idea";
import { analysisSteps, joinAnd, knownNiches, resolveNiche, samplesForNiche } from "@/lib/search";
import { useKeyboardInset } from "@/hooks/use-keyboard-inset";
import { cn } from "@/lib/utils";

import { AdsLibraryDemo } from "@/components/landing/ads-library-demo";
import { FilmGrain } from "@/components/product/film-grain";
import { LandingBento } from "@/components/landing/landing-bento";
import { LandingProofBlock } from "@/components/landing/landing-proof";
import { ScaleTierBadge } from "@/components/app/scale-tier-badge";
import { Composer, SuggestionChips } from "@/components/product/composer";
import { PlatformBadge, PriceRow } from "@/components/product/offer-card";
import { StatTile } from "@/components/product/states";
import { activeAdsLabel } from "@/lib/scale-tier";
import { LegalLinks } from "@/components/product/legal-links";
import { TopNav } from "@/components/product/top-nav";
import { Aurora, primaryClass, Wordmark } from "@/components/product/ui";

type DemoView = {
  niche: string;
  typed: string;
  caret: boolean;
  lines: number;
  cards: number;
  analyzing: boolean;
};

function finalView(niche: string): DemoView {
  return { niche, typed: niche, caret: false, lines: 99, cards: 99, analyzing: false };
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function LandingPage({
  data,
  nicho,
  record,
}: {
  data: LandingData;
  nicho?: string | undefined;
  record: boolean;
}) {
  useKeyboardInset();
  const navigate = useNavigate();
  const known = knownNiches(data.run);
  const catalog = [...known, ...SUGGESTED_NICHES];
  const initialNiche =
    (nicho ? resolveNiche(nicho, catalog) : null) ??
    (nicho && nicho.trim() ? nicho.trim() : null) ??
    DEFAULT_DEMO_NICHE;

  const [view, setView] = useState<DemoView>(() => finalView(initialNiche));
  const [draft, setDraft] = useState<string | null>(null);
  const [motionOn, setMotionOn] = useState(false);
  const [pastDemo, setPastDemo] = useState(false);
  const [endInView, setEndInView] = useState(false);
  const tokenRef = useRef(0);
  const demoRef = useRef<HTMLElement>(null);
  const runRef = useRef(data.run);
  const samplesRef = useRef(data.samples);
  runRef.current = data.run;
  samplesRef.current = data.samples;

  const play = useCallback(async (niche: string, loop: boolean) => {
    const token = ++tokenRef.current;
    const dead = () => tokenRef.current !== token;
    const sequence = loop ? ["Culinária para vender", "Beleza", "Artesanato"] : [niche];
    setMotionOn(true);
    let index = 0;
    do {
      const current = sequence[index % sequence.length] ?? niche;
      const started = performance.now();
      setView({ niche: current, typed: "", caret: true, lines: 0, cards: 0, analyzing: false });
      for (let i = 1; i <= current.length; i++) {
        if (dead()) return;
        setView({
          niche: current,
          typed: current.slice(0, i),
          caret: true,
          lines: 0,
          cards: 0,
          analyzing: false,
        });
        await sleep(28);
      }
      const totalLines = analysisSteps(runRef.current).length + 1;
      for (let line = 1; line <= totalLines; line++) {
        if (dead()) return;
        setView({
          niche: current,
          typed: current,
          caret: false,
          lines: line,
          cards: 0,
          analyzing: true,
        });
        await sleep(520);
      }
      const cardTotal = samplesForNiche(samplesRef.current, current).length;
      for (let card = 1; card <= cardTotal; card++) {
        if (dead()) return;
        setView({
          niche: current,
          typed: current,
          caret: false,
          lines: 99,
          cards: card,
          analyzing: false,
        });
        await sleep(80);
      }
      if (dead()) return;
      setView(finalView(current));
      if (!loop) return;
      const remain = Math.max(500, 7000 - (performance.now() - started));
      await sleep(remain);
      index += 1;
    } while (!dead());
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const seen = tokenRef.current;
    const timer = window.setTimeout(() => {
      if (tokenRef.current !== seen) return;
      void play(initialNiche, record || true);
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [initialNiche, play, record]);

  useEffect(() => {
    const el = demoRef.current;
    if (!el) return;
    const update = () => setPastDemo(el.getBoundingClientRect().bottom < 1);
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    const ends = [...document.querySelectorAll<HTMLElement>("#cta-final, footer")];
    const visibleEnds = new Set<Element>();
    const endObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visibleEnds.add(entry.target);
          else visibleEnds.delete(entry.target);
        }
        setEndInView(visibleEnds.size > 0);
      },
      { threshold: 0.05 },
    );
    for (const node of ends) endObserver.observe(node);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      endObserver.disconnect();
    };
  }, []);

  useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const nodes = [...document.querySelectorAll<HTMLElement>(".reveal")];
    const viewHeight = window.innerHeight;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.2 },
    );
    for (const node of nodes) {
      const rect = node.getBoundingClientRect();
      if (rect.top < viewHeight * 0.92 && rect.bottom > 0) node.classList.add("is-in");
      else observer.observe(node);
    }
    document.documentElement.dataset["motion"] = "on";
    return () => observer.disconnect();
  }, []);

  const value = draft ?? view.typed;
  const showCaret = draft == null && view.caret;

  function takeOver(next?: string) {
    tokenRef.current += 1;
    setDraft(next ?? value);
  }

  async function submit(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    const idea = (resolveNiche(trimmed, catalog) ?? trimmed).slice(0, 80);
    savePendingIdea(idea);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      if (sessionData.session) {
        await navigate({
          to: "/app",
          search: { aba: "busca", nicho: idea },
        });
        return;
      }
      await navigate({
        to: "/auth",
        search: { nicho: idea, modo: "criar" },
      });
    } catch {
      await navigate({ to: "/auth", search: { nicho: idea, modo: "criar" } });
    }
  }

  function onChip(name: string) {
    setDraft(null);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      tokenRef.current += 1;
      setView(finalView(name));
      return;
    }
    void play(name, false);
  }

  return (
    <div className="page-shell min-h-svh bg-bg text-fg">
      <div className="page-mesh" aria-hidden="true" />
      <FilmGrain />
      <TopNav />
      <main className="relative z-[1]">
        <section className="hero-screen relative flex min-h-[100svh] flex-col justify-center">
          <Aurora />
          <div className="hero-halo" aria-hidden="true" />
          <div className="hero-copy relative z-10 flex w-full flex-col items-center page-x text-center">
            <p className="live-pill">
              <span
                className="live-dot size-1.5 shrink-0 rounded-full bg-accent"
                aria-hidden="true"
              />
              <span className="md:hidden">Ao vivo · 4 agentes na Meta</span>
              <span className="hidden md:inline">
                4 agentes em paralelo · Biblioteca da Meta ao vivo
              </span>
            </p>
            <h1 className="type-display hero-title w-full max-w-[1120px] text-fg md:mt-6">
              {"Descubra as ofertas que estão imprimindo dinheiro agora."
                .split(" ")
                .map((word, index, words) => (
                  <span
                    key={`${word}-${index}`}
                    className="hero-word"
                    style={{ "--i": index } as CSSProperties}
                  >
                    {word}
                    {index < words.length - 1 ? "\u00A0" : ""}
                  </span>
                ))}
            </h1>
            <p className="hero-sub mx-auto max-w-[640px] type-body-lg text-fg-secondary md:mt-5">
              4 agentes de IA varrem a Biblioteca da Meta, abrem páginas de vendas e checkouts, e
              entregam só o que já provou escala — com preço real conferido.
            </p>
            <div className="hero-composer composer-stage composer-live w-full max-w-[720px] md:mt-10">
              <div className="aurora-core" />
              <Composer
                value={value}
                showCaret={showCaret}
                readOnly={showCaret}
                analyzing={view.analyzing && draft == null}
                onFocus={() => {
                  if (draft == null) takeOver(view.typed);
                }}
                onChange={(next) => takeOver(next)}
                onSubmit={(text) => void submit(text)}
                onStop={() => takeOver()}
              />
            </div>
            <SuggestionChips className="hero-chips md:mt-4" active={view.niche} onSelect={onChip} />
            <p className="mt-4 text-xs text-fg-muted md:text-sm">
              Comece grátis com 100 tokens · sem cartão
            </p>
          </div>
        </section>

        <section
          id="demo"
          ref={demoRef}
          className="demo-section reveal page-x scroll-mt-20 pb-16 pt-16 md:pb-14 md:pt-20"
        >
          <div className="mx-auto w-full max-w-[960px]">
            <p className="type-eyebrow mb-3 text-center">Mineração ao vivo</p>
            <h2 className="demo-title mx-auto max-w-[22ch] text-center">
              Enquanto outros rolam abas, a IA varre milhares de anúncios.
            </h2>
            <p className="section-sub mx-auto mt-3 max-w-[520px] text-center text-base text-fg-secondary">
              Você digita o nicho. Os agentes filtram ruído, conferem o checkout e rankeiam quem
              sustenta escala.
            </p>
            <AdsLibraryDemo query={view.niche} />
          </div>
        </section>

        <LandingProofBlock />

        <Stats run={data.run} />
        <LandingBento />
        <Comparison />
        <RealResults samples={data.samples} runDate={data.run?.run_date} />
        <Pricing />
        <Faq known={known} />
        <FinalCta />
      </main>
      <footer className="page-x border-t border-hairline pt-10 pb-[calc(8.5rem+env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-[1120px] flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <Wordmark />
          <p className="text-sm text-fg-muted">Dados da Biblioteca de Anúncios pública da Meta.</p>
          <LegalLinks className="text-sm text-fg-muted" />
          <p className="type-caption text-fg-muted">{new Date().getFullYear()}</p>
        </div>
      </footer>

      <div
        className="dock-panel fixed inset-x-0 z-40 px-4 bottom-[calc(12px+env(safe-area-inset-bottom)+var(--kb,0px))] md:bottom-[calc(24px+var(--kb,0px))] md:px-8"
        data-show={pastDemo && !endInView ? "true" : "false"}
      >
        <div className="pointer-events-none absolute inset-x-0 -top-16 h-16 bg-gradient-to-t from-bg to-transparent" />
        <div className="composer-stage relative mx-auto w-full max-w-[720px]">
          <div className="aurora-core" />
          <Composer
            value={value}
            showCaret={showCaret}
            readOnly={showCaret}
            analyzing={view.analyzing && draft == null}
            onFocus={() => {
              if (draft == null) takeOver(view.typed);
            }}
            onChange={(next) => takeOver(next)}
            onSubmit={(text) => void submit(text)}
            onStop={() => takeOver()}
          />
        </div>
      </div>
    </div>
  );
}

function Stats({ run }: { run: LandingData["run"] }) {
  const tiles = [
    run?.advertisers_analyzed != null
      ? { value: run.advertisers_analyzed, label: "anunciantes analisados" }
      : null,
    run?.offers_count != null ? { value: run.offers_count, label: "ofertas escaladas" } : null,
    run?.total_active_ads != null
      ? { value: run.total_active_ads, label: "anúncios ativos" }
      : null,
    run?.days_collected != null ? { value: run.days_collected, label: "dias de coleta" } : null,
  ].filter((tile): tile is { value: number; label: string } => tile != null);
  if (tiles.length === 0) return null;

  return (
    <section className="section-y reveal page-x" aria-label="Números da coleta">
      <div
        className={cn(
          "reveal-stagger mx-auto grid max-w-[1120px] gap-x-6 gap-y-8",
          tiles.length >= 4 ? "grid-cols-2 md:grid-cols-4" : "grid-cols-2",
        )}
      >
        {tiles.map((tile, index) => (
          <div
            key={tile.label}
            className={cn(index > 0 && "md:border-l md:border-hairline md:pl-8")}
          >
            <StatTile value={tile.value} label={tile.label} />
          </div>
        ))}
      </div>
    </section>
  );
}

function Comparison() {
  const manual = [
    "2–3 horas rolando a Biblioteca sem filtro",
    "Sem saber se a oferta ainda vende ou morreu ontem",
    "Preço escondido atrás de VSL de 40 minutos",
    "Planilhas soltas e criativos perdidos",
  ];
  const minely = [
    "4 agentes varrendo e filtrando em paralelo",
    "Classificação automática HOT / ESCALANDO / TRAÇÃO por volume e tempo no ar",
    "Preço e plataforma de checkout conferidos na página",
    "Swipe file salvo com 1 clique e busca ao vivo em qualquer nicho",
  ];
  return (
    <section className="section-y reveal page-x">
      <div className="mx-auto grid max-w-[1120px] gap-4 md:grid-cols-2">
        <article className="rounded-2xl border border-white/[0.08] bg-surface-1 p-5 md:p-6">
          <h2 className="text-lg font-semibold text-fg-secondary">Garimpando na mão</h2>
          <ul className="mt-5 grid gap-3">
            {manual.map((item) => (
              <li key={item} className="flex items-start gap-3 text-sm text-fg-secondary">
                <X aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-fg-muted" />
                {item}
              </li>
            ))}
          </ul>
        </article>
        <article className="relative overflow-hidden rounded-2xl border border-accent/30 bg-surface-1 p-5 md:p-6">
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-[radial-gradient(ellipse_at_50%_0%,rgba(91,140,255,0.22),transparent_72%)]"
            aria-hidden="true"
          />
          <h2 className="relative text-lg font-semibold text-fg">Com o Minely</h2>
          <ul className="relative mt-5 grid gap-3">
            {minely.map((item) => (
              <li key={item} className="flex items-start gap-3 text-sm text-fg">
                <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent" />
                {item}
              </li>
            ))}
          </ul>
        </article>
      </div>
    </section>
  );
}

function RealResults({
  samples,
  runDate,
}: {
  samples: OfferCardData[];
  runDate: string | null | undefined;
}) {
  const ordered = [...samples].sort((a, b) => a.rank - b.rank);
  const open = ordered.slice(0, 3);
  const locked = ordered.slice(3, 5);
  if (open.length === 0) return null;

  return (
    <section id="resultados" className="section-y reveal page-x">
      <div className="mx-auto max-w-[760px]">
        <h2 className="type-h2 text-center">Ofertas reais, com data e fonte.</h2>
        {runDate && (
          <p className="section-sub mt-4 text-center text-base text-fg-secondary">
            Amostra da coleta de {formatDateBR(runDate)}.
          </p>
        )}
        <div className="mt-12 space-y-3 md:mt-16 md:space-y-4">
          {open.map((offer) => (
            <ResultCard key={offer.id} offer={offer} />
          ))}
        </div>
        {locked.length > 0 && (
          <div className="relative mt-4">
            <div className="space-y-3 blur-md md:space-y-4" aria-hidden="true">
              {locked.map((offer) => (
                <ResultCard key={offer.id} offer={offer} locked />
              ))}
            </div>
            <div className="absolute inset-0 flex items-center justify-center">
              <Link to="/auth" search={{ modo: "criar" }} className={primaryClass}>
                <Lock className="size-4" />
                Desbloquear feed completo com 100 tokens grátis
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function ResultCard({ offer, locked = false }: { offer: OfferCardData; locked?: boolean }) {
  const body = (
    <>
      <div className="flex items-end justify-between gap-3">
        <p className="leading-none">
          <span className="block text-[22px] font-semibold tabular-nums text-fg">
            {formatInt(offer.active_ads)}
          </span>
          <span className="mt-1 block text-xs text-fg-muted">
            {offer.active_ads == null ? "anúncios ativos" : activeAdsLabel(offer.active_ads)}
          </span>
        </p>
        <ScaleTierBadge activeAds={offer.active_ads} />
      </div>
      <div className="mt-4 flex items-center justify-between gap-3">
        <span className="type-caption text-fg-muted">#{String(offer.rank).padStart(2, "0")}</span>
        <span className="type-eyebrow truncate text-right">{offer.niche}</span>
      </div>
      <h3 className="type-h3 mt-3 truncate text-fg">{offer.advertiser}</h3>
      <p className="mt-1 line-clamp-2 text-base text-fg-secondary">
        {offer.product?.trim() || "—"}
      </p>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <PriceRow offer={offer} />
        <PlatformBadge name={offer.checkout_platform} />
      </div>
    </>
  );
  const className =
    "block w-full min-w-0 rounded-xl border border-white/[0.08] bg-surface-1 p-5 text-left shadow-card";
  if (locked) return <div className={className}>{body}</div>;
  return (
    <Link to="/auth" search={{ nicho: slugify(offer.niche) }} className={className}>
      {body}
    </Link>
  );
}

const PLANS = [
  {
    name: "Starter",
    price: "R$ 79",
    tokens: "250 tokens/mês",
    featured: false,
    points: [
      "Feed completo de ofertas quentes",
      "Teto de busca escolhível, com devolução do que não usar",
      "Swipe file ilimitado",
    ],
  },
  {
    name: "Pro",
    price: "R$ 199",
    tokens: "800 tokens/mês",
    featured: true,
    points: [
      "Tudo do Starter",
      "Mais tokens por mês para varrer com teto maior",
      "Prioridade na fila de mineração",
    ],
  },
  {
    name: "Escala",
    price: "R$ 499",
    tokens: "2.200 tokens/mês",
    featured: false,
    points: [
      "Para operações e agências",
      "Volume alto de mineração com o mesmo consumo medido",
      "Maior volume de monitoramento",
    ],
  },
] as const;

function Pricing() {
  return (
    <section id="precos" className="section-y reveal page-x">
      <div className="mx-auto max-w-[1120px]">
        <h2 className="type-h2 text-center">Planos</h2>
        <p className="section-sub mx-auto mt-4 max-w-[62ch] text-center text-sm text-fg-secondary">
          25 base + 2 por página conferida + 5 por oferta validada · teto escolhível com devolução
          automática do que não usar
        </p>
        <p className="mx-auto mt-2 text-center text-xs text-fg-muted">
          Tokens mensais renovam todo mês · Trimestral com desconto
        </p>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {PLANS.map((plan) => (
            <article
              key={plan.name}
              className={cn(
                "relative overflow-hidden rounded-2xl border bg-surface-1 p-5 md:p-6",
                plan.featured ? "border-accent/40" : "border-white/[0.08]",
              )}
            >
              {plan.featured && (
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-[radial-gradient(ellipse_at_50%_0%,rgba(91,140,255,0.2),transparent_72%)]"
                  aria-hidden="true"
                />
              )}
              <div className="relative flex items-center justify-between gap-2">
                <h3 className="text-lg font-semibold text-fg">{plan.name}</h3>
                {plan.featured && (
                  <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[11px] text-accent">
                    Mais escolhido
                  </span>
                )}
              </div>
              <p className="relative mt-4 text-3xl font-semibold text-fg">
                {plan.price}
                <span className="text-base font-normal text-fg-muted"> /mês</span>
              </p>
              <p className="relative mt-1 text-sm text-fg-secondary">{plan.tokens}</p>
              <p className="relative mt-1 text-xs text-fg-muted">Tokens mensais renovam todo mês</p>
              <ul className="relative mt-5 grid gap-2">
                {plan.points.map((point) => (
                  <li key={point} className="flex items-start gap-2 text-sm text-fg-secondary">
                    <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent" />
                    {point}
                  </li>
                ))}
              </ul>
              <Link
                to="/auth"
                search={{ modo: "criar" }}
                className={`${primaryClass} relative mt-6 w-full`}
              >
                Começar grátis com 100 tokens
              </Link>
            </article>
          ))}
        </div>
        <p className="mx-auto mt-5 max-w-[62ch] rounded-2xl border border-white/[0.08] bg-white/[0.025] px-4 py-3 text-center text-sm text-fg-secondary">
          Recargas avulsas sem validade · +250 tokens por R$ 59 · +600 tokens por R$ 119
        </p>
      </div>
    </section>
  );
}

function Faq({ known }: { known: string[] }) {
  const niches = joinAnd(known);
  const items = [
    {
      q: "Qual a diferença do Minely para mineradores com banco parado?",
      a: "O Minely minera o nicho ao vivo. Quatro agentes varrem a Biblioteca da Meta, abrem a página e o checkout, e só então classificam a oferta.",
    },
    {
      q: "Como funcionam os tokens?",
      a: "Toda conta nasce com 100 tokens grátis. Cada busca reserva um teto e cobra 25 base + 2 por página conferida + 5 por oferta validada. O que não for usado volta para o saldo.",
    },
    {
      q: "Os preços são realmente conferidos?",
      a: "Só mostramos o preço quando ele foi conferido no checkout ou na página. Se não deu para confirmar, aparece “ver na página”. Nunca estimamos.",
    },
    {
      q: "O que significam HOT, ESCALANDO e TRAÇÃO?",
      a: "HOT é oferta com 300 ou mais anúncios ativos. ESCALANDO fica entre 100 e 299. TRAÇÃO fica entre 30 e 99. Abaixo disso, a oferta aparece como INÍCIO.",
    },
    {
      q: "Posso testar antes de pagar?",
      a: "Sim. Crie a conta e use os 100 tokens grátis para ver o feed e fazer a primeira mineração.",
    },
    {
      q: "Quais nichos estão disponíveis?",
      a: niches
        ? `Nesta coleta: ${niches}. Qualquer outro nicho pode ser minerado ao vivo.`
        : "Qualquer nicho pode ser minerado ao vivo.",
    },
  ];

  return (
    <section id="faq" className="section-y reveal page-x">
      <div className="mx-auto max-w-[720px]">
        <h2 className="type-h2 text-center">Perguntas frequentes</h2>
        <div className="mt-12 border-t border-hairline md:mt-16">
          {items.map((item) => (
            <details key={item.q} className="faq-item group border-b border-hairline">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 py-5 text-base font-medium text-fg [&::-webkit-details-marker]:hidden">
                {item.q}
                <span
                  className="type-num text-fg-muted transition-transform duration-300 group-open:rotate-45"
                  aria-hidden
                >
                  +
                </span>
              </summary>
              <div className="faq-body">
                <p className="max-w-[62ch] pb-5 text-base text-fg-secondary">{item.a}</p>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section id="cta-final" className="relative section-y overflow-hidden page-x">
      <Aurora size="sm" />
      <div className="relative mx-auto max-w-[760px] text-center">
        <h2 className="type-h2">Descubra as ofertas que estão imprimindo dinheiro agora.</h2>
        <Link to="/auth" search={{ modo: "criar" }} className={`${primaryClass} mt-10`}>
          Criar conta grátis — 100 tokens inclusos
        </Link>
        <p className="mt-3 text-sm text-fg-muted">Comece grátis com 100 tokens · sem cartão</p>
      </div>
    </section>
  );
}
