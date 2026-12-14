import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Lock } from "lucide-react";

import {
  BRAND_DESCRIPTION,
  BRAND_TAGLINE,
  DEFAULT_DEMO_NICHE,
  SUGGESTED_NICHES,
} from "@/config/brand";
import { supabase } from "@/integrations/supabase/client";
import type { LandingData } from "@/lib/landing.server";
import { formatDateBR, formatInt, slugify, type OfferCardData } from "@/lib/offers";
import {
  analysisSteps,
  joinAnd,
  knownNiches,
  resolveNiche,
  resultCount,
  samplesForNiche,
} from "@/lib/search";
import { useKeyboardInset } from "@/hooks/use-keyboard-inset";
import { cn } from "@/lib/utils";

import { AnalysisStream } from "@/components/product/analysis-stream";
import { Composer, SuggestionChips } from "@/components/product/composer";
import { OfferCard } from "@/components/product/offer-card";
import { EmptyState, StatTile } from "@/components/product/states";
import { TopNav } from "@/components/product/top-nav";
import { Aurora, ghostClass, primaryClass, textLinkClass, Wordmark } from "@/components/product/ui";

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
  const [docked, setDocked] = useState(false);
  const tokenRef = useRef(0);
  const heroComposerRef = useRef<HTMLDivElement>(null);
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
      void play(initialNiche, record);
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [initialNiche, play, record]);

  useEffect(() => {
    const el = heroComposerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry) return;
      setDocked(!entry.isIntersecting && entry.boundingClientRect.top < 80);
    });
    observer.observe(el);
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
    const resolved = resolveNiche(trimmed, catalog);
    const slug = slugify(resolved ?? trimmed);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      await navigate({
        to: sessionData.session ? "/app" : "/auth",
        search: { nicho: slug },
      });
    } catch {
      await navigate({ to: "/auth", search: { nicho: slug } });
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

  const resolved = resolveNiche(view.niche, known);
  const cards = samplesForNiche(data.samples, resolved ?? view.niche);
  const empty = resolved == null;
  const total = empty ? 0 : resultCount(data.run?.niche_counts, resolved, cards.length);
  const visibleCards = cards.slice(0, view.cards);
  const more = Math.max(0, total - cards.length);
  const streamDone = view.lines >= analysisSteps(data.run).length + 1;

  return (
    <div className="min-h-svh bg-bg text-fg">
      <TopNav />
      <main>
        <section className="relative md:h-svh">
          <Aurora />
          <div className="relative z-10 flex flex-col items-center page-x pb-2 pt-20 text-center md:h-full md:justify-center md:pb-6 md:pt-16">
            <p className="inline-flex max-w-full items-center justify-center gap-2 rounded-full border border-hairline bg-surface-1/75 px-3 py-2 type-eyebrow backdrop-blur">
              <span
                className="live-dot size-1.5 shrink-0 rounded-full bg-accent"
                aria-hidden="true"
              />
              <span>Ao vivo · Biblioteca de Anúncios da Meta</span>
            </p>
            <h1 className="type-display mt-5 w-full max-w-[1120px] text-fg md:mt-6">
              {BRAND_TAGLINE}
            </h1>
            <p className="mx-auto mt-4 max-w-[600px] type-body-lg text-fg-secondary md:mt-5">
              {BRAND_DESCRIPTION}
            </p>
            <div
              ref={heroComposerRef}
              className="composer-stage mt-6 w-full max-w-[720px] md:mt-10"
            >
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
            <div className="mt-4 w-full max-w-[720px]">
              <SuggestionChips active={view.niche} onSelect={onChip} />
            </div>
          </div>
        </section>

        <section id="demo" className="page-x pb-12 pt-8 md:pb-20 md:pt-24">
          <div className="mx-auto w-full max-w-[760px]">
            <p className="type-eyebrow mb-6 text-center">Demonstração</p>
            <AnalysisStream
              run={data.run}
              niche={resolved ?? view.niche}
              count={empty ? null : total}
              visibleLines={view.lines}
              hideDone={empty}
              onReplay={() => onChip(view.niche)}
            />
            {empty && streamDone ? (
              <EmptyState
                className="mt-8"
                title="Em breve neste nicho"
                text={`Ainda não mineramos ${view.niche}. Por enquanto, veja ${joinAnd(known.length ? known : ["Culinária para vender", "Beleza", "Artesanato"])}.`}
              >
                {(known.length ? known : ["Culinária para vender", "Beleza", "Artesanato"]).map(
                  (name) => (
                    <button
                      key={name}
                      type="button"
                      className={ghostClass}
                      onClick={() => onChip(name)}
                    >
                      {name}
                    </button>
                  ),
                )}
              </EmptyState>
            ) : (
              <div className="mt-8 space-y-3 md:space-y-4">
                {visibleCards.map((offer, index) => (
                  <div
                    key={offer.id}
                    className={motionOn ? "animate-rise-in" : undefined}
                    style={{ "--d": `${index * 80}ms` } as React.CSSProperties}
                  >
                    <OfferCard offer={offer} to="/auth" nicho={slugify(offer.niche)} />
                  </div>
                ))}
              </div>
            )}
            {!empty && more > 0 && view.cards >= cards.length && cards.length > 0 && (
              <p className="mt-8 text-center">
                <Link to="/auth" search={{ nicho: slugify(resolved) }} className={textLinkClass}>
                  +{formatInt(more)} ofertas na lista completa →
                </Link>
              </p>
            )}
          </div>
        </section>

        <Stats run={data.run} />
        <How />
        <RealResults samples={data.samples} runDate={data.run?.run_date} />
        <Pricing />
        <Faq run={data.run} known={known} />
        <FinalCta />
      </main>
      <footer className="page-x border-t border-hairline pt-10 pb-[calc(8.5rem+env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-[1120px] flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <Wordmark />
          <p className="text-sm text-fg-muted">Dados da Biblioteca de Anúncios pública da Meta.</p>
          <p className="type-caption text-fg-muted">{new Date().getFullYear()}</p>
        </div>
      </footer>

      <div
        className="dock-panel fixed inset-x-0 z-40 px-4 bottom-[calc(12px+env(safe-area-inset-bottom)+var(--kb,0px))] md:bottom-[calc(24px+var(--kb,0px))] md:px-8"
        data-show={docked ? "true" : "false"}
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
    <section className="section-y page-x" aria-label="Números da coleta">
      <div
        className={cn(
          "mx-auto grid max-w-[1120px] gap-x-6 gap-y-8",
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

const STEPS = [
  [
    "01",
    "Varredura da Biblioteca de Anúncios",
    "Encontramos todos os anunciantes ativos do nicho.",
  ],
  [
    "02",
    "Leitura de páginas e checkouts",
    "Lemos a página de vendas e o checkout para confirmar produto e preço.",
  ],
  ["03", "Ranking por escala", "Cruzamos volume de anúncios e tempo no ar para achar quem escala."],
] as const;

function How() {
  return (
    <section id="como-funciona" className="section-y page-x">
      <div className="mx-auto max-w-[1120px]">
        <h2 className="type-h2 mx-auto max-w-[16ch] text-center md:max-w-none">
          Do anúncio ao ranking, feito pela IA.
        </h2>
        <ol className="mt-16 grid gap-14 md:mt-24 md:grid-cols-3 md:gap-16">
          {STEPS.map(([n, title, text]) => (
            <li key={n} className="min-w-0">
              <p className="type-num text-[40px] text-accent">{n}</p>
              <h3 className="type-h3 mt-4 text-fg">{title}</h3>
              <p className="mt-3 max-w-[36ch] text-base text-fg-secondary">{text}</p>
            </li>
          ))}
        </ol>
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
    <section id="resultados" className="section-y page-x">
      <div className="mx-auto max-w-[760px]">
        <h2 className="type-h2 text-center">Ofertas reais, com data e fonte.</h2>
        {runDate && (
          <p className="mt-4 text-center text-base text-fg-secondary">
            Amostra da coleta de {formatDateBR(runDate)}.
          </p>
        )}
        <div className="mt-12 space-y-3 md:mt-16 md:space-y-4">
          {open.map((offer) => (
            <OfferCard key={offer.id} offer={offer} to="/auth" nicho={slugify(offer.niche)} />
          ))}
        </div>
        {locked.length > 0 && (
          <div className="relative mt-4">
            <div className="space-y-3 blur-md md:space-y-4" aria-hidden="true">
              {locked.map((offer) => (
                <OfferCard key={offer.id} offer={offer} />
              ))}
            </div>
            <div className="absolute inset-0 flex items-center justify-center">
              <Link to="/auth" className={primaryClass}>
                <Lock className="size-4" />
                Ver lista completa
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function Pricing() {
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);

  return (
    <section id="precos" className="section-y page-x">
      <div className="mx-auto max-w-[480px] rounded-xl border border-hairline bg-surface-1 px-6 py-12 text-center shadow-card md:px-10 md:py-16">
        <h2 className="type-h2">Em breve</h2>
        <p className="mt-4 text-base text-fg-secondary">Entre na lista de espera.</p>
        {done ? (
          <p className="mt-8 text-base text-fg">Anotado. Te avisamos quando abrir.</p>
        ) : (
          <form
            className="mt-8 flex flex-col gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              if (email.trim()) setDone(true);
            }}
          >
            <label className="sr-only" htmlFor="waitlist-email">
              E-mail
            </label>
            <input
              id="waitlist-email"
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="seu@email.com"
              autoComplete="email"
              className="h-12 w-full rounded-full border border-hairline bg-bg px-4 text-base text-fg placeholder:text-fg-muted focus:border-accent/60 focus:outline-none"
            />
            <button type="submit" className={primaryClass}>
              Entre na lista de espera
            </button>
          </form>
        )}
      </div>
    </section>
  );
}

function Faq({ run, known }: { run: LandingData["run"]; known: string[] }) {
  const niches = joinAnd(known);
  const items = [
    {
      q: "O que é uma oferta escalada?",
      a: "Uma oferta que mantém muitos anúncios ativos por meses. Volume alto e tempo no ar longo indicam que ela continua vendendo.",
    },
    {
      q: "De onde vêm os dados?",
      a: "Da Biblioteca de Anúncios pública da Meta. A IA lê os anúncios, as páginas de venda e os checkouts.",
    },
    {
      q: "Os preços são confiáveis?",
      a: "Só mostramos o preço quando ele foi conferido no checkout ou na página. Se não deu para confirmar, aparece “ver na página”. Nunca estimamos.",
    },
    {
      q: "Com que frequência atualiza?",
      a: run?.run_date
        ? `A coleta em tela é de ${formatDateBR(run.run_date)}. Cada nova rodada substitui a anterior — a data aparece junto dos resultados.`
        : "Cada nova rodada substitui a anterior. A data aparece junto dos resultados.",
    },
    {
      q: "Quais nichos estão disponíveis?",
      a: niches
        ? `Nesta coleta: ${niches}. Outros nichos entram conforme a mineração avança.`
        : "Os nichos entram conforme a mineração avança.",
    },
  ];

  return (
    <section id="faq" className="section-y page-x">
      <div className="mx-auto max-w-[720px]">
        <h2 className="type-h2 text-center">Perguntas frequentes</h2>
        <div className="mt-12 border-t border-hairline md:mt-16">
          {items.map((item) => (
            <details key={item.q} className="group border-b border-hairline py-5">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 text-base font-medium text-fg [&::-webkit-details-marker]:hidden">
                {item.q}
                <span
                  className="type-num text-fg-muted transition-transform group-open:rotate-45"
                  aria-hidden
                >
                  +
                </span>
              </summary>
              <p className="mt-3 max-w-[62ch] text-base text-fg-secondary">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="relative section-y overflow-hidden page-x">
      <Aurora size="sm" />
      <div className="relative mx-auto max-w-[760px] text-center">
        <h2 className="type-h2">Pare de adivinhar. Veja o que já está vendendo.</h2>
        <Link to="/auth" search={{ modo: "criar" }} className={cn(primaryClass, "mt-10")}>
          Criar conta grátis
        </Link>
      </div>
    </section>
  );
}
