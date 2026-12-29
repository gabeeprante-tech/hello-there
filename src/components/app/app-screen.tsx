import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { AccountMenu } from "@/components/app/account-menu";
import { HotFeed } from "@/components/app/hot-feed";
import { TokenRingButton } from "@/components/app/token-ring";
import { TokensModal } from "@/components/app/tokens-modal";
import { MiningLive } from "@/components/app/mining-live";
import { MiningPill } from "@/components/app/mining-pill";
import { SearchHistory } from "@/components/app/search-history";
import { ArrowUp, Cake, Dog, HeartPulse, Scissors } from "lucide-react";

import { ModePicker } from "@/components/app/mode-picker";
import { FilmGrain } from "@/components/product/film-grain";
import { LegalLinks } from "@/components/product/legal-links";

import { Wordmark } from "@/components/product/ui";
import { BRAND_NAME } from "@/config/brand";
import { LEGAL_PAGES_ENABLED } from "@/config/legal";
import { supabase } from "@/integrations/supabase/client";
import {
  fetchHotOffers,
  fetchMySearches,
  fetchOfferCounts,
  fetchTokenBalance,
  fetchTokenCreditTotal,
  tokenCapacity,
  isActiveStatus,
  searchErrorMessage,
  startSearch,
  type MySearch,
} from "@/lib/minely";
import {
  clampSearchCap,
  continueSearchCap,
  DEFAULT_SEARCH_CAP,
  engineModeForCap,
  isInsufficientTokens,
} from "@/lib/metered-tokens";
import { reservedTokens } from "@/lib/job-tokens";
import { clearPendingIdea, readPendingIdea, resolvePendingIdea } from "@/lib/pending-idea";
import { sessionQuery } from "@/lib/queries";
import { nichoParam } from "@/lib/search";
import { cn } from "@/lib/utils";

type View = "feed" | "busca" | "historico";

export function AppScreen({
  nicho,
  view,
  jobId,
}: {
  nicho?: string | undefined;
  view: View;
  jobId?: string | undefined;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const session = useQuery(sessionQuery);
  const signedIn = Boolean(session.data);

  const [idea, setIdea] = useState(nicho ?? "");
  const [cap, setCap] = useState(DEFAULT_SEARCH_CAP);
  const [handoff, setHandoff] = useState(false);
  const appliedIdea = useRef(false);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [tokensOpen, setTokensOpen] = useState(false);
  const [donePill, setDonePill] = useState<{ id: string; idea: string; offers: number } | null>(
    null,
  );
  const previousActiveId = useRef<string | null>(null);

  useEffect(() => {
    if (!session.isFetched) return;
    if (!session.data) void navigate({ to: "/auth", search: nichoParam(nicho) });
  }, [navigate, nicho, session.data, session.isFetched]);

  useEffect(() => {
    if (appliedIdea.current || jobId) return;
    const next = readPendingIdea() ?? (view === "busca" ? resolvePendingIdea(nicho) : null);
    if (!next) return;
    appliedIdea.current = true;
    setIdea(next);
    setCap(DEFAULT_SEARCH_CAP);
    setHandoff(true);
    if (view !== "busca") {
      void navigate({ to: "/app", search: { aba: "busca", nicho: next }, replace: true });
    }
  }, [jobId, navigate, nicho, view]);

  const offersQuery = useQuery({
    queryKey: ["hot-offers", session.data],
    enabled: signedIn,
    queryFn: fetchHotOffers,
    staleTime: 30_000,
  });
  const balanceQuery = useQuery({
    queryKey: ["token-balance", session.data],
    enabled: signedIn,
    queryFn: fetchTokenBalance,
    staleTime: 10_000,
  });
  const creditQuery = useQuery({
    queryKey: ["token-credits", session.data],
    enabled: signedIn,
    queryFn: fetchTokenCreditTotal,
    staleTime: 10_000,
  });
  const searchesQuery = useQuery({
    queryKey: ["my-searches", session.data],
    enabled: signedIn,
    queryFn: fetchMySearches,
    refetchInterval: (query) =>
      (query.state.data ?? []).some((search) => isActiveStatus(search.status)) ? 3000 : false,
  });

  const searches = useMemo(() => searchesQuery.data ?? [], [searchesQuery.data]);
  const jobIds = useMemo(() => searches.map((search) => search.id), [searches]);
  const countsQuery = useQuery({
    queryKey: ["offer-counts", jobIds.join(",")],
    enabled: signedIn && jobIds.length > 0,
    queryFn: () => fetchOfferCounts(jobIds),
    staleTime: 5_000,
  });

  const activeJob = useMemo(
    () => searches.find((search) => isActiveStatus(search.status)) ?? null,
    [searches],
  );

  useEffect(() => {
    if (activeJob) {
      previousActiveId.current = activeJob.id;
      setDonePill(null);
      return;
    }
    const finishedId = previousActiveId.current;
    if (!finishedId) return;
    const finished = searches.find((search) => search.id === finishedId);
    previousActiveId.current = null;
    if (finished?.status === "done") {
      setDonePill({
        id: finished.id,
        idea: finished.idea ?? "",
        offers: countsQuery.data?.[finished.id] ?? 0,
      });
    }
  }, [activeJob, countsQuery.data, searches]);
  const openJob = searches.find((search) => search.id === jobId) ?? null;

  const refreshJob = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ["my-searches"] });
    void queryClient.invalidateQueries({ queryKey: ["token-balance"] });
    void queryClient.invalidateQueries({ queryKey: ["token-credits"] });
    void queryClient.invalidateQueries({ queryKey: ["offer-counts"] });
    void queryClient.invalidateQueries({ queryKey: ["hot-offers"] });
  }, [queryClient]);

  function go(next: View, job?: string) {
    void navigate({
      to: "/app",
      search: {
        ...(nicho ? { nicho } : {}),
        ...(next === "feed" ? {} : { aba: next }),
        ...(job ? { job } : {}),
      },
    });
  }

  async function launch(nextIdea = idea, nextCap = cap) {
    const text = nextIdea.trim();
    const maxTokens = clampSearchCap(nextCap);
    if (!text || starting) return;
    if (balanceReady && balance < maxTokens) {
      setTokensOpen(true);
      return;
    }
    setStarting(true);
    setStartError(null);
    try {
      const id = await startSearch(text, maxTokens, engineModeForCap(maxTokens)?.id);
      clearPendingIdea();
      setHandoff(false);
      setIdea("");
      refreshJob();
      void navigate({ to: "/app", search: { aba: "busca", job: id } });
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "";
      if (isInsufficientTokens(message)) setTokensOpen(true);
      else setStartError(searchErrorMessage(message));
    } finally {
      setStarting(false);
    }
  }

  async function signOut() {
    await supabase.auth.signOut();
    await navigate({ to: "/" });
  }

  const balanceReady = balanceQuery.isFetched;
  const balance = balanceQuery.data ?? 0;
  const capacity = tokenCapacity(balance, creditQuery.data ?? 0);
  const canAfford = balanceReady && balance >= cap;

  if (!session.isFetched || !signedIn) {
    return (
      <div className="grid min-h-svh place-items-center bg-bg text-fg-secondary">
        Abrindo o {BRAND_NAME}…
      </div>
    );
  }

  return (
    <div className="relative min-h-svh max-w-full overflow-x-clip bg-bg text-fg">
      <FilmGrain />
      <header className="sticky top-0 z-30 max-w-full border-b border-hairline bg-bg/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-2 px-4 py-3 md:gap-3 md:px-8">
          <div className="min-w-0 shrink">
            <Wordmark />
          </div>
          <div className="flex min-w-0 items-center gap-1 text-sm text-fg-secondary sm:gap-2">
            <TokenRingButton
              balance={balance}
              capacity={capacity}
              loading={!balanceReady}
              onClick={() => setTokensOpen(true)}
            />
            <AccountMenu
              email={session.data ?? null}
              onPlans={() => setTokensOpen(true)}
              onSignOut={() => void signOut()}
            />
          </div>
        </div>
        <nav
          className="mx-auto flex max-w-[1280px] flex-wrap gap-1.5 px-4 pb-3 md:gap-2 md:px-8"
          aria-label="Áreas"
        >
          <NavButton current={view === "feed"} onClick={() => go("feed")}>
            Ofertas quentes
          </NavButton>
          <NavButton current={view === "busca"} onClick={() => go("busca", jobId ?? activeJob?.id)}>
            Nova busca
          </NavButton>
          <NavButton current={view === "historico"} onClick={() => go("historico")}>
            Minhas buscas
          </NavButton>
        </nav>
      </header>

      <main
        className={
          view === "busca" && !openJob && !(jobId && searchesQuery.isFetched)
            ? "mx-auto w-full min-w-0 max-w-[1280px] overflow-x-clip"
            : "mx-auto w-full min-w-0 max-w-[1280px] overflow-x-clip px-4 py-8 md:px-8"
        }
      >
        {view === "feed" && (
          <HotFeed
            offers={offersQuery.data ?? []}
            loading={offersQuery.isLoading}
            error={
              offersQuery.error instanceof Error
                ? "Não foi possível carregar as ofertas quentes."
                : null
            }
            initialNiche={nicho}
            onMineQuery={(idea) => {
              setIdea(idea);
              go("busca");
            }}
          />
        )}

        {view === "historico" && (
          <SearchHistory
            searches={searches}
            counts={countsQuery.data ?? {}}
            loading={searchesQuery.isLoading}
            error={
              searchesQuery.error instanceof Error ? "Não foi possível carregar suas buscas." : null
            }
            onOpen={(id) => go("busca", id)}
            onStart={() => go("busca")}
          />
        )}

        {view === "busca" && (
          <div className={openJob || (jobId && searchesQuery.isFetched) ? "grid gap-8" : undefined}>
            {!openJob && (
              <SearchBox
                idea={idea}
                balance={balance}
                balanceReady={balanceReady}
                canAfford={canAfford}
                cap={cap}
                starting={starting}
                error={startError}
                idle={!jobId || !searchesQuery.isFetched}
                handoff={handoff}
                onIdea={setIdea}
                onCap={setCap}
                onLaunch={() => void launch()}
                onNeedTokens={() => setTokensOpen(true)}
              />
            )}
            {openJob ? (
              <MiningLive
                job={openJob}
                balance={balance}
                onBrowse={() => go("feed")}
                onRetry={() => go("busca")}
                onNewSearch={() => go("busca")}
                onChanged={refreshJob}
                onContinue={() => {
                  const nextCap = continueSearchCap(reservedTokens(openJob));
                  setIdea(openJob.idea ?? "");
                  setCap(nextCap);
                  if (balance < nextCap) {
                    setTokensOpen(true);
                    return;
                  }
                  void launch(openJob.idea ?? "", nextCap);
                }}
                onNeedTokens={() => setTokensOpen(true)}
              />
            ) : jobId && searchesQuery.isFetched ? (
              <MissingJob jobId={jobId} searches={searches} onOpen={(id) => go("busca", id)} />
            ) : null}
          </div>
        )}
      </main>
      {view !== "busca" && activeJob && (
        <MiningPill
          idea={activeJob.idea ?? ""}
          offers={countsQuery.data?.[activeJob.id] ?? 0}
          onOpen={() => go("busca", activeJob.id)}
        />
      )}
      {view !== "busca" && !activeJob && donePill && (
        <MiningPill
          idea={donePill.idea}
          offers={donePill.offers}
          done
          onOpen={() => {
            setDonePill(null);
            go("busca", donePill.id);
          }}
          onDismiss={() => setDonePill(null)}
        />
      )}
      {tokensOpen && (
        <TokensModal balance={balance} capacity={capacity} onClose={() => setTokensOpen(false)} />
      )}
      {LEGAL_PAGES_ENABLED && (
        <footer className="mx-auto mt-10 w-full max-w-[1280px] px-4 pb-8 md:px-8">
          <LegalLinks className="text-sm text-fg-muted" />
        </footer>
      )}
    </div>
  );
}

function NavButton({
  current,
  onClick,
  children,
}: {
  current: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={current ? "page" : undefined}
      className={cn(
        "h-10 shrink-0 rounded-lg px-3 text-sm md:px-4",
        current ? "bg-surface-3 text-fg" : "text-fg-secondary hover:bg-surface-2",
      )}
    >
      {children}
    </button>
  );
}

export const SEARCH_SUGGESTIONS = [
  { label: "Curso de confeitaria lucrativa", icon: Cake },
  { label: "Emagrecimento pós-parto", icon: HeartPulse },
  { label: "Adestramento de cães em casa", icon: Dog },
  { label: "Crochê para renda extra", icon: Scissors },
] as const;

export function SearchBox({
  idea,
  balance = 0,
  balanceReady,
  canAfford,
  cap = DEFAULT_SEARCH_CAP,
  starting,
  error,
  idle = false,
  handoff = false,
  onIdea,
  onCap,
  onLaunch,
  onNeedTokens,
}: {
  idea: string;
  balance?: number;
  balanceReady: boolean;
  canAfford: boolean;
  cap?: number;
  starting: boolean;
  error: string | null;
  idle?: boolean;
  handoff?: boolean;
  onIdea: (value: string) => void;
  onCap?: (value: number) => void;
  onLaunch: () => void;
  onNeedTokens: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const startRef = useRef<HTMLButtonElement>(null);
  const lowBalance = balanceReady && !canAfford;

  useEffect(() => {
    if (!handoff || !idea.trim()) return;
    startRef.current?.focus();
  }, [handoff, idea]);

  function chooseSuggestion(label: string) {
    onIdea(label);
    inputRef.current?.focus();
  }

  return (
    <div
      className={
        idle
          ? "flex min-h-[calc(100dvh-180px)] flex-col items-center justify-center px-3 sm:px-4"
          : "w-full"
      }
    >
      {idle && (
        <h1 className="mb-6 text-center text-2xl font-medium tracking-tight text-white/95 sm:text-3xl">
          Qual nicho vamos minerar hoje?
        </h1>
      )}
      <form
        className="w-full max-w-2xl"
        onSubmit={(event) => {
          event.preventDefault();
          if (lowBalance) {
            onNeedTokens();
            return;
          }
          onLaunch();
        }}
      >
        <label className="sr-only" htmlFor="search-idea">
          O que você quer minerar
        </label>
        <div className="rounded-3xl border border-white/10 bg-[#16161a] px-3 py-2 shadow-lg transition-colors focus-within:border-white/25">
          <input
            ref={inputRef}
            id="search-idea"
            value={idea}
            onChange={(event) => onIdea(event.target.value)}
            placeholder="Digite um nicho, produto ou ideia..."
            className="h-12 w-full min-w-0 bg-transparent px-1 text-base text-fg placeholder:text-fg-muted outline-none sm:px-2"
          />
          <div className="mt-1 flex items-center justify-between gap-2 px-1 pb-1">
            <ModePicker
              cap={cap}
              balance={balance}
              balanceReady={balanceReady}
              onCap={(next) => onCap?.(next)}
              onNeedTokens={onNeedTokens}
            />
            <button
              ref={startRef}
              type="submit"
              aria-label={
                lowBalance
                  ? `Recarregar para usar teto de ${cap}`
                  : handoff
                    ? "Começar mineração"
                    : "Buscar agora"
              }
              disabled={starting || !idea.trim() || !balanceReady}
              className={
                handoff
                  ? "inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-accent px-3 text-sm text-on-accent transition-colors hover:bg-accent-hover disabled:pointer-events-none disabled:opacity-35"
                  : "grid size-10 shrink-0 place-items-center rounded-full bg-accent text-on-accent transition-colors hover:bg-accent-hover disabled:pointer-events-none disabled:opacity-35"
              }
            >
              {handoff ? "Começar mineração" : <ArrowUp aria-hidden="true" className="size-4" />}
            </button>
          </div>
        </div>
        {error && <p className="mt-2 text-center text-sm text-warning">{error}</p>}
      </form>
      {idle && (
        <ul className="mt-6 grid w-full max-w-2xl gap-1">
          {SEARCH_SUGGESTIONS.map((suggestion) => {
            const Icon = suggestion.icon;
            return (
              <li key={suggestion.label}>
                <button
                  type="button"
                  className="flex h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm text-fg-secondary hover:bg-white/5 hover:text-fg"
                  onClick={() => chooseSuggestion(suggestion.label)}
                >
                  <Icon aria-hidden="true" className="size-4 shrink-0" />
                  {suggestion.label}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function MissingJob({
  jobId,
  searches,
  onOpen,
}: {
  jobId: string;
  searches: MySearch[];
  onOpen: (id: string) => void;
}) {
  const found = searches.find((search) => search.id === jobId);
  if (found) {
    return (
      <button type="button" className="text-left text-accent" onClick={() => onOpen(found.id)}>
        Abrir esta busca
      </button>
    );
  }
  return <p className="text-sm text-fg-secondary">Essa busca não está na sua lista.</p>;
}
