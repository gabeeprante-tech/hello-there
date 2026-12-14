import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Download, SlidersHorizontal, X } from "lucide-react";

import { BRAND_NAME } from "@/config/brand";
import { useKeyboardInset } from "@/hooks/use-keyboard-inset";
import { supabase } from "@/integrations/supabase/client";
import { loadAppData } from "@/lib/app-data";
import {
  filterOffers,
  formatDateBR,
  formatInt,
  matchesNiche,
  normalize,
  offersToCsv,
  priceBadgeKind,
  slugify,
  sortOffers,
  uniquePlatforms,
  type Offer,
  type OfferSort,
} from "@/lib/offers";
import { sessionQuery } from "@/lib/queries";
import {
  analysisSteps,
  joinAnd,
  knownNiches,
  nichoParam,
  resolveNiche,
  resultCount,
  suggestedNiches,
} from "@/lib/search";
import { cn } from "@/lib/utils";

import { AnalysisStream } from "@/components/product/analysis-stream";
import { Composer, SuggestionChips } from "@/components/product/composer";
import { OfferDetail } from "@/components/product/offer-detail";
import { OfferCard, SkeletonCard } from "@/components/product/offer-card";
import { EmptyState } from "@/components/product/states";
import { ghostClass, primaryClass, Spark, Wordmark } from "@/components/product/ui";

type Filters = {
  platforms: string[];
  verifiedOnly: boolean;
  text: string;
  sort: OfferSort;
  shown: number;
};

type Entry = {
  id: string;
  prompt: string;
  niche: string | null;
  textQuery: string | null;
  phase: "stream" | "done";
  lines: number;
  totalLines: number;
};

const SORTS: { id: OfferSort; label: string }[] = [
  { id: "rank", label: "Mais escaladas" },
  { id: "ads", label: "Mais anúncios ativos" },
  { id: "months", label: "Mais tempo no ar" },
];

function freshFilters(): Filters {
  return { platforms: [], verifiedOnly: false, text: "", sort: "rank", shown: 10 };
}

function classify(prompt: string, offers: readonly Offer[], known: readonly string[]) {
  const niche = resolveNiche(prompt, known);
  if (niche) return { niche, textQuery: null as string | null, label: niche };
  // A suggested niche without a collection stays empty, even if a product mentions the word.
  const suggested = resolveNiche(prompt, suggestedNiches());
  if (suggested) return { niche: null, textQuery: null, label: suggested };
  const q = normalize(prompt);
  if (q.length >= 3) {
    const hit = offers.some((offer) =>
      normalize(`${offer.advertiser} ${offer.product ?? ""}`).includes(q),
    );
    if (hit) return { niche: null, textQuery: prompt.trim(), label: prompt.trim() };
  }
  return { niche: null, textQuery: null, label: prompt.trim() };
}

function baseOffers(entry: Entry, offers: readonly Offer[]): Offer[] {
  if (entry.niche) return offers.filter((offer) => matchesNiche(offer.niche, entry.niche));
  if (entry.textQuery) {
    const q = normalize(entry.textQuery);
    return offers.filter((offer) =>
      normalize(`${offer.advertiser} ${offer.product ?? ""}`).includes(q),
    );
  }
  return [];
}

function applyFilters(offers: readonly Offer[], filters: Filters): Offer[] {
  let list = [...offers];
  if (filters.platforms.length > 0) {
    const selected = new Set(filters.platforms.map((name) => normalize(name)));
    list = list.filter(
      (offer) => offer.checkout_platform && selected.has(normalize(offer.checkout_platform)),
    );
  }
  if (filters.verifiedOnly) list = list.filter((offer) => priceBadgeKind(offer) === "verified");
  if (filters.text.trim()) list = filterOffers(list, { query: filters.text });
  return sortOffers(list, filters.sort);
}

function filtersActive(filters: Filters): boolean {
  return filters.platforms.length > 0 || filters.verifiedOnly || filters.text.trim() !== "";
}

export function AppScreen({ nicho, preview }: { nicho?: string | undefined; preview: boolean }) {
  useKeyboardInset();
  const navigate = useNavigate();
  const session = useQuery(sessionQuery);
  const dataQuery = useQuery({
    queryKey: ["app-offers", preview ? "preview" : (session.data ?? "session")],
    enabled: preview || !!session.data,
    queryFn: loadAppData,
    staleTime: 60_000,
  });

  const [thread, setThread] = useState<Entry[]>([]);
  const [filtersById, setFiltersById] = useState<Record<string, Filters>>({});
  const [draft, setDraft] = useState("");
  const [sheetFor, setSheetFor] = useState<string | null>(null);
  const [sheetDraft, setSheetDraft] = useState<Filters>(freshFilters());
  const [detail, setDetail] = useState<Offer | null>(null);
  const [detailMobile, setDetailMobile] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const booted = useRef(false);

  useEffect(() => {
    if (preview) return;
    if (!session.isFetched) return;
    if (!session.data) {
      void navigate({ to: "/auth", search: nichoParam(nicho) });
    }
  }, [navigate, nicho, preview, session.data, session.isFetched]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      document.getElementById("app-composer")?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const streaming = thread.some((entry) => entry.phase === "stream");
  const doneId = [...thread].reverse().find((entry) => entry.phase === "done")?.id;

  useEffect(() => {
    if (!doneId) return;
    const answer = document.getElementById(`answer-${doneId}`);
    if (!answer) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    answer.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    const tidy = window.setTimeout(
      () => {
        const plate = document.querySelector("[data-dock-plate]");
        if (!plate) return;
        const limit = plate.getBoundingClientRect().top;
        const cards = [...document.querySelectorAll("main button.rounded-lg")];
        const cut = cards.find((card) => {
          const rect = card.getBoundingClientRect();
          return rect.top < limit - 16 && rect.bottom > limit - 4 && rect.top > 40;
        });
        if (!cut) return;
        const rect = cut.getBoundingClientRect();
        const room = limit - 72;
        if (rect.height > room) return;
        const completeAbove = cards.some((card) => {
          const box = card.getBoundingClientRect();
          return box.bottom <= limit - 8 && box.top >= 64;
        });
        document.documentElement.style.scrollBehavior = "auto";
        window.scrollBy(0, completeAbove ? rect.top - limit + 8 : rect.bottom - limit + 28);
        document.documentElement.style.scrollBehavior = "";
      },
      reduce ? 0 : 650,
    );
    return () => window.clearTimeout(tidy);
  }, [doneId]);

  useEffect(() => {
    if (!streaming) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setThread((prev) =>
        prev.map((entry) => ({ ...entry, phase: "done", lines: entry.totalLines })),
      );
      return;
    }
    const id = window.setInterval(() => {
      setThread((prev) =>
        prev.map((entry) => {
          if (entry.phase !== "stream") return entry;
          if (entry.lines < entry.totalLines) return { ...entry, lines: entry.lines + 1 };
          return { ...entry, phase: "done" };
        }),
      );
    }, 650);
    return () => window.clearInterval(id);
  }, [streaming]);

  const run = dataQuery.data?.run ?? null;
  const offers = dataQuery.data?.offers ?? [];
  const known = knownNiches(run);
  const ready = dataQuery.isSuccess;

  function start(prompt: string) {
    const text = prompt.trim();
    if (!text || !ready) return;
    const kind = classify(text, offers, known);
    const totalLines = analysisSteps(run).length + 1;
    const entry: Entry = {
      id: `${Date.now()}`,
      prompt: kind.label,
      niche: kind.niche,
      textQuery: kind.textQuery,
      phase: "stream",
      lines: 0,
      totalLines,
    };
    setThread((prev) => [...prev, entry].slice(-5));
    setFiltersById((prev) => ({ ...prev, [entry.id]: freshFilters() }));
    setDraft("");
    const slug = slugify(kind.niche ?? text);
    void navigate({
      to: "/app",
      search: { nicho: slug, ...(preview ? { preview: "1" as const } : {}) },
      replace: true,
    });
    window.setTimeout(() => {
      document
        .getElementById(`msg-${entry.id}`)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 40);
  }

  useEffect(() => {
    if (booted.current || !ready) return;
    booted.current = true;
    if (nicho) start(nicho);
    // Consume the URL once. `start` closes over the offers that just loaded.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, nicho]);

  function stop() {
    setThread((prev) =>
      prev.map((entry) =>
        entry.phase === "stream" ? { ...entry, phase: "done", lines: entry.totalLines } : entry,
      ),
    );
  }

  async function signOut() {
    await supabase.auth.signOut();
    await navigate({ to: "/" });
  }

  const email = session.data ?? null;
  const docked = thread.length > 0;
  const dockRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = dockRef.current;
    if (!el) {
      document.documentElement.style.setProperty("--dock-h", "0px");
      return;
    }
    const apply = () => {
      document.documentElement.style.setProperty("--dock-h", `${el.offsetHeight}px`);
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(el);
    return () => observer.disconnect();
  }, [docked, thread.length]);
  const quiet =
    run?.offers_count != null
      ? `${formatInt(run.offers_count)} ofertas escaladas em ${known.length} nichos${run.run_date ? ` · atualizado em ${formatDateBR(run.run_date)}` : ""}`
      : null;

  const caption = [
    run?.run_date ? `Atualizado em ${formatDateBR(run.run_date)}` : null,
    run?.offers_count != null ? `${formatInt(run.offers_count)} ofertas` : null,
    run?.days_collected != null ? `coleta de ${formatInt(run.days_collected)} dias` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="min-h-svh bg-bg text-fg">
      <header className="fixed inset-x-0 top-0 z-30 border-b border-hairline bg-bg/60 backdrop-blur-[16px]">
        <div className="mx-auto flex h-14 max-w-[1120px] items-center justify-between gap-3 px-5 md:px-6">
          <Wordmark />
          {caption && (
            <p className="hidden min-w-0 truncate text-center type-caption text-fg-muted lg:block">
              {caption}
            </p>
          )}
          <div className="relative">
            <button
              type="button"
              aria-label="Conta"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
              className="grid size-11 place-items-center rounded-full border border-hairline bg-surface-2 text-sm text-fg"
            >
              {(email ?? BRAND_NAME).slice(0, 1).toUpperCase()}
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-12 z-40 w-64 rounded-lg border border-hairline bg-surface-1 p-2 shadow-card">
                <p className="truncate px-3 py-2 text-sm text-fg-secondary">
                  {email ?? "Visitante"}
                </p>
                {email ? (
                  <button
                    type="button"
                    onClick={() => void signOut()}
                    className="h-11 w-full rounded-md px-3 text-left text-sm hover:bg-surface-2"
                  >
                    Sair
                  </button>
                ) : (
                  <Link
                    to="/auth"
                    search={nichoParam(nicho)}
                    className="flex h-11 items-center rounded-md px-3 text-sm hover:bg-surface-2"
                  >
                    Entrar
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      <main
        className={cn(
          "mx-auto w-full max-w-[760px] px-5 pt-20 md:px-6",
          docked ? "pb-[calc(var(--dock-h,240px)+32px)]" : "pb-16",
        )}
      >
        {dataQuery.isError && (
          <EmptyState
            className="pt-24"
            title="Não consegui carregar as ofertas agora."
            text="A coleta continua no ar. Tente de novo em instantes."
          >
            <button type="button" className={ghostClass} onClick={() => void dataQuery.refetch()}>
              Tentar de novo
            </button>
          </EmptyState>
        )}

        {!dataQuery.isError && thread.length === 0 && Boolean(nicho) && (
          <div className="space-y-3 pt-6">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        )}

        {!dataQuery.isError && thread.length === 0 && !nicho && (
          <div className="flex min-h-[calc(100svh-8rem)] flex-col items-center justify-center text-center">
            <h1 className="type-h1 max-w-[16ch]">O que vamos minerar hoje?</h1>
            <p className="mt-4 text-base text-fg-secondary">Escolha um nicho ou digite o seu.</p>
            <div className="mt-10 w-full max-w-[720px]">
              <SuggestionChips active={null} onSelect={start} disabled={!ready} />
              <div className="composer-stage relative mt-3">
                <div className="aurora-core" />
                <Composer
                  id="app-composer"
                  value={draft}
                  onChange={setDraft}
                  onSubmit={start}
                  disabled={!ready}
                />
              </div>
              {quiet && <p className="mt-4 type-caption text-fg-muted">{quiet}</p>}
            </div>
          </div>
        )}

        <div className="space-y-16">
          {thread.map((entry, entryIndex) => {
            const filters = filtersById[entry.id] ?? freshFilters();
            const base = baseOffers(entry, offers);
            const filtered = applyFilters(base, filters);
            const visible = filtered.slice(0, filters.shown);
            const count = entry.niche
              ? resultCount(run?.niche_counts, entry.niche, base.length)
              : filtered.length;
            const isLast = entryIndex === thread.length - 1;
            return (
              <section key={entry.id} id={`msg-${entry.id}`} className="scroll-mt-20">
                <div className="flex justify-end">
                  <p className="max-w-[80%] rounded-[20px] bg-surface-2 px-4 py-3 text-base text-fg">
                    {entry.prompt}
                  </p>
                </div>
                <div className="mt-8">
                  <div className="mb-3 flex items-center gap-2 text-accent">
                    <Spark className="size-5" />
                    <span className="type-caption text-fg-secondary">{BRAND_NAME}</span>
                  </div>
                  <AnalysisStream
                    run={run}
                    niche={entry.niche ?? entry.prompt}
                    count={entry.niche ? count : null}
                    visibleLines={entry.lines}
                    hideDone={!entry.niche && !entry.textQuery}
                    doneText={
                      entry.textQuery
                        ? `${formatInt(base.length)} ofertas encontradas para “${entry.textQuery}”`
                        : undefined
                    }
                  />
                </div>

                {entry.phase === "done" && !entry.niche && !entry.textQuery && (
                  <div id={`answer-${entry.id}`} className="scroll-mt-20">
                    <EmptyState
                      className="mt-8"
                      title="Ainda não mineramos esse nicho"
                      text={`Por enquanto temos ${joinAnd(known.length ? known : ["Culinária para vender", "Beleza", "Artesanato"])}.`}
                    >
                      {(known.length
                        ? known
                        : ["Culinária para vender", "Beleza", "Artesanato"]
                      ).map((name) => (
                        <button
                          key={name}
                          type="button"
                          className={ghostClass}
                          onClick={() => start(name)}
                        >
                          {name}
                        </button>
                      ))}
                    </EmptyState>
                  </div>
                )}

                {entry.phase === "done" && (entry.niche || entry.textQuery) && (
                  <div id={`answer-${entry.id}`} className="mt-10 scroll-mt-20">
                    <h1 className="type-h1">
                      {entry.niche
                        ? `${formatInt(count)} ofertas escaladas em ${entry.niche}`
                        : `Ofertas encontradas para “${entry.textQuery}”`}
                    </h1>
                    <p className="mt-3 type-caption text-fg-muted">
                      {run?.run_date ? `Coleta de ${formatDateBR(run.run_date)} · ` : ""}
                      ordenado por escala
                    </p>
                    <Toolbar
                      filters={filters}
                      active={filtersActive(filters)}
                      shown={filtered.length}
                      total={base.length}
                      onOpen={() => {
                        setSheetDraft(filters);
                        setSheetFor(entry.id);
                      }}
                      onSort={(sort) =>
                        setFiltersById((prev) => ({
                          ...prev,
                          [entry.id]: { ...(prev[entry.id] ?? freshFilters()), sort, shown: 10 },
                        }))
                      }
                      onClearOne={(next) =>
                        setFiltersById((prev) => ({
                          ...prev,
                          [entry.id]: { ...next, shown: 10 },
                        }))
                      }
                      onExport={() => downloadCsv(filtered)}
                    />
                    {filtered.length === 0 ? (
                      <EmptyState
                        title="Nenhuma oferta com esses filtros"
                        text="Limpe os filtros para ver a lista de novo."
                      >
                        <button
                          type="button"
                          className={ghostClass}
                          onClick={() =>
                            setFiltersById((prev) => ({ ...prev, [entry.id]: freshFilters() }))
                          }
                        >
                          Limpar filtros
                        </button>
                      </EmptyState>
                    ) : (
                      <div className="mt-6 space-y-3 md:space-y-4">
                        {visible.map((offer, index) => (
                          <div
                            key={offer.id}
                            className="animate-rise-in"
                            style={
                              { "--d": `${Math.min(index, 12) * 60}ms` } as React.CSSProperties
                            }
                          >
                            <OfferCard
                              offer={offer}
                              onClick={() => {
                                setDetailMobile(window.matchMedia("(max-width: 767px)").matches);
                                setDetail(offer);
                              }}
                            />
                          </div>
                        ))}
                      </div>
                    )}
                    {filtered.length > visible.length && (
                      <p className="mt-6 text-center">
                        <button
                          type="button"
                          className={ghostClass}
                          onClick={() =>
                            setFiltersById((prev) => ({
                              ...prev,
                              [entry.id]: {
                                ...(prev[entry.id] ?? freshFilters()),
                                shown: (prev[entry.id]?.shown ?? 10) + 10,
                              },
                            }))
                          }
                        >
                          Mostrar mais {formatInt(filtered.length - visible.length)}
                        </button>
                      </p>
                    )}
                    {isLast && (
                      <p className="mt-10 text-center text-sm text-fg-muted">
                        Quer ver outro nicho? É só perguntar abaixo.
                      </p>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </main>

      {docked && (
        <div ref={dockRef} className="fixed inset-x-0 bottom-0 z-30">
          <div className="pointer-events-none h-10 bg-gradient-to-t from-bg to-transparent" />
          <div
            data-dock-plate
            className="bg-bg px-5 pt-4 pb-[calc(12px+env(safe-area-inset-bottom)+var(--kb,0px))] md:px-8 md:pb-[calc(24px+var(--kb,0px))]"
          >
            <div className="mx-auto w-full min-w-0 max-w-[720px]">
              <SuggestionChips
                plain
                className="mb-3"
                active={thread[thread.length - 1]?.niche}
                disabled={streaming || !ready}
                onSelect={start}
              />
              <div className="composer-stage relative">
                <div className="aurora-core" />
                <Composer
                  id="app-composer"
                  className="dock-composer"
                  value={draft}
                  onChange={setDraft}
                  onSubmit={start}
                  analyzing={streaming}
                  onStop={stop}
                  disabled={!ready}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {sheetFor && (
        <FilterSheet
          draft={sheetDraft}
          platforms={uniquePlatforms(
            baseOffers(
              thread.find((entry) => entry.id === sheetFor) ?? {
                id: "",
                prompt: "",
                niche: null,
                textQuery: null,
                phase: "done",
                lines: 0,
                totalLines: 0,
              },
              offers,
            ),
          )}
          onChange={setSheetDraft}
          onClose={() => setSheetFor(null)}
          onClear={() => {
            const next = freshFilters();
            setSheetDraft(next);
            setFiltersById((prev) => ({ ...prev, [sheetFor]: next }));
            setSheetFor(null);
          }}
          onApply={() => {
            setFiltersById((prev) => ({ ...prev, [sheetFor]: { ...sheetDraft, shown: 10 } }));
            setSheetFor(null);
          }}
        />
      )}

      <OfferDetail offer={detail} mobile={detailMobile} onClose={() => setDetail(null)} />
    </div>
  );
}

function Toolbar({
  filters,
  active,
  shown,
  total,
  onOpen,
  onSort,
  onClearOne,
  onExport,
}: {
  filters: Filters;
  active: boolean;
  shown: number;
  total: number;
  onOpen: () => void;
  onSort: (sort: OfferSort) => void;
  onClearOne: (next: Filters) => void;
  onExport: () => void;
}) {
  return (
    <div className="mt-6 flex flex-wrap items-center gap-2">
      <button type="button" className={cn(ghostClass, "h-11 px-4")} onClick={onOpen}>
        <SlidersHorizontal className="size-4" />
        Filtros
      </button>
      {filters.platforms.map((name) => (
        <button
          key={name}
          type="button"
          className="inline-flex h-11 items-center gap-1 rounded-full bg-accent-soft px-3 text-sm text-fg"
          onClick={() =>
            onClearOne({ ...filters, platforms: filters.platforms.filter((item) => item !== name) })
          }
        >
          {name}
          <X className="size-3.5" />
        </button>
      ))}
      {filters.verifiedOnly && (
        <button
          type="button"
          className="inline-flex h-11 items-center gap-1 rounded-full bg-accent-soft px-3 text-sm text-fg"
          onClick={() => onClearOne({ ...filters, verifiedOnly: false })}
        >
          Preço conferido
          <X className="size-3.5" />
        </button>
      )}
      {filters.text.trim() && (
        <button
          type="button"
          className="inline-flex h-11 max-w-full items-center gap-1 rounded-full bg-accent-soft px-3 text-sm text-fg"
          onClick={() => onClearOne({ ...filters, text: "" })}
        >
          <span className="truncate">{filters.text.trim()}</span>
          <X className="size-3.5 shrink-0" />
        </button>
      )}
      <div className="ml-auto flex flex-wrap items-center gap-2">
        {active && (
          <span className="type-caption text-fg-muted">
            {formatInt(shown)} de {formatInt(total)}
          </span>
        )}
        <label className="sr-only" htmlFor="offer-sort">
          Ordenar
        </label>
        <select
          id="offer-sort"
          value={filters.sort}
          onChange={(event) => onSort(event.target.value as OfferSort)}
          className="h-11 max-w-full rounded-full border border-hairline bg-bg px-3 text-sm text-fg"
        >
          {SORTS.map((sort) => (
            <option key={sort.id} value={sort.id}>
              {sort.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          aria-label="Exportar CSV"
          onClick={onExport}
          className="grid size-11 place-items-center rounded-full border border-hairline text-fg hover:bg-surface-2"
        >
          <Download className="size-4" />
        </button>
      </div>
    </div>
  );
}

function FilterSheet({
  draft,
  platforms,
  onChange,
  onApply,
  onClear,
  onClose,
}: {
  draft: Filters;
  platforms: string[];
  onChange: (next: Filters) => void;
  onApply: () => void;
  onClear: () => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="absolute inset-x-0 bottom-0 max-h-[85svh] overflow-y-auto overflow-x-hidden rounded-t-[28px] border border-hairline bg-surface-1 p-5 pb-[calc(20px+env(safe-area-inset-bottom))] md:inset-x-auto md:bottom-auto md:left-1/2 md:top-1/2 md:w-[min(440px,calc(100%-32px))] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-[28px] md:p-8">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-medium">Filtros</h2>
          <button
            type="button"
            aria-label="Fechar"
            onClick={onClose}
            className="grid size-11 place-items-center"
          >
            <X className="size-5" />
          </button>
        </div>
        <fieldset className="mt-6">
          <legend className="type-eyebrow">Checkout</legend>
          <div className="mt-3 flex flex-col gap-1">
            {platforms.length === 0 && (
              <p className="text-sm text-fg-muted">Nenhum checkout identificado.</p>
            )}
            {platforms.map((name) => {
              const checked = draft.platforms.includes(name);
              return (
                <label key={name} className="flex min-h-11 items-center gap-3 text-base">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      onChange({
                        ...draft,
                        platforms: checked
                          ? draft.platforms.filter((item) => item !== name)
                          : [...draft.platforms, name],
                      })
                    }
                  />
                  {name}
                </label>
              );
            })}
          </div>
        </fieldset>
        <fieldset className="mt-6">
          <legend className="type-eyebrow">Preço</legend>
          <div className="mt-3 flex flex-col gap-1">
            <label className="flex min-h-11 items-center gap-3 text-base">
              <input
                type="radio"
                name="preco"
                checked={!draft.verifiedOnly}
                onChange={() => onChange({ ...draft, verifiedOnly: false })}
              />
              Todos
            </label>
            <label className="flex min-h-11 items-center gap-3 text-base">
              <input
                type="radio"
                name="preco"
                checked={draft.verifiedOnly}
                onChange={() => onChange({ ...draft, verifiedOnly: true })}
              />
              Só preço conferido
            </label>
          </div>
        </fieldset>
        <label className="mt-6 block">
          <span className="type-eyebrow">Anunciante ou produto</span>
          <input
            value={draft.text}
            onChange={(event) => onChange({ ...draft, text: event.target.value })}
            className="mt-3 h-12 w-full rounded-full border border-hairline bg-bg px-4 text-base text-fg placeholder:text-fg-muted focus:outline-none"
            placeholder="Buscar na lista"
          />
        </label>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <button type="button" className={primaryClass} onClick={onApply}>
            Aplicar
          </button>
          <button type="button" className={ghostClass} onClick={onClear}>
            Limpar
          </button>
        </div>
      </div>
    </div>
  );
}

function downloadCsv(rows: Offer[]) {
  const csv = offersToCsv(rows);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "ofertas.csv";
  link.click();
  URL.revokeObjectURL(url);
}
