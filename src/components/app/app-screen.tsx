import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { AccountMenu } from "@/components/app/account-menu";
import { HotFeed } from "@/components/app/hot-feed";
import { TokenRingButton } from "@/components/app/token-ring";
import { TokensModal } from "@/components/app/tokens-modal";
import { Ronda } from "@/components/app/ronda";
import { SearchHistory } from "@/components/app/search-history";
import { Wordmark, primaryClass } from "@/components/product/ui";
import { BRAND_NAME } from "@/config/brand";
import { supabase } from "@/integrations/supabase/client";
import {
  fetchHotOffers,
  fetchMySearches,
  fetchOfferCounts,
  fetchSearchPricing,
  fetchTokenBalance,
  fetchTokenCreditTotal,
  tokenCapacity,
  SEARCH_COST_FALLBACK,
  isActiveStatus,
  searchErrorMessage,
  startSearch,
  type MySearch,
} from "@/lib/minely";
import { formatInt } from "@/lib/offers";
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
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [tokensOpen, setTokensOpen] = useState(false);

  useEffect(() => {
    if (!session.isFetched) return;
    if (!session.data) void navigate({ to: "/auth", search: nichoParam(nicho) });
  }, [navigate, nicho, session.data, session.isFetched]);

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
  const pricingQuery = useQuery({
    queryKey: ["search-pricing", session.data],
    enabled: signedIn,
    queryFn: fetchSearchPricing,
    staleTime: 60_000,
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

  async function launch() {
    const text = idea.trim();
    if (!text || starting) return;
    setStarting(true);
    setStartError(null);
    try {
      const id = await startSearch(text);
      setIdea("");
      refreshJob();
      go("busca", id);
    } catch (cause) {
      setStartError(searchErrorMessage(cause instanceof Error ? cause.message : ""));
    } finally {
      setStarting(false);
    }
  }

  async function signOut() {
    await supabase.auth.signOut();
    await navigate({ to: "/" });
  }

  const cost = pricingQuery.data?.tokensPerSearch ?? SEARCH_COST_FALLBACK;
  const balanceReady = balanceQuery.isFetched;
  const balance = balanceQuery.data ?? 0;
  const capacity = tokenCapacity(balance, creditQuery.data ?? 0);
  const canAfford = balanceReady && balance >= cost;

  if (!session.isFetched || !signedIn) {
    return (
      <div className="grid min-h-svh place-items-center bg-bg text-fg-secondary">
        Abrindo o {BRAND_NAME}…
      </div>
    );
  }

  return (
    <div className="min-h-svh max-w-full overflow-x-clip bg-bg text-fg">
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

      <main className="mx-auto w-full min-w-0 max-w-[1280px] overflow-x-clip px-4 py-8 md:px-8">
        {activeJob && view !== "busca" && (
          <button
            type="button"
            onClick={() => go("busca", activeJob.id)}
            className="mb-6 flex w-full items-center justify-between gap-3 rounded-lg border border-hairline bg-surface-1 px-4 py-3 text-left"
          >
            <span>
              <span className="block text-sm text-fg">Busca em andamento: {activeJob.idea}</span>
              <span className="text-sm text-fg-muted">
                Você pode navegar normalmente — os resultados aparecem aqui assim que prontos
              </span>
            </span>
            <span className="type-num text-sm text-accent">
              {formatInt(activeJob.percent ?? 0)}%
            </span>
          </button>
        )}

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
          <div className="grid gap-8">
            <SearchBox
              idea={idea}
              cost={cost}
              balance={balance}
              balanceReady={balanceReady}
              canAfford={canAfford}
              starting={starting}
              error={startError}
              onIdea={setIdea}
              onLaunch={() => void launch()}
              onNeedTokens={() => setTokensOpen(true)}
            />
            {openJob ? (
              <Ronda
                job={openJob}
                onBrowse={() => go("feed")}
                onRetry={() => go("busca")}
                onChanged={refreshJob}
              />
            ) : jobId && searchesQuery.isFetched ? (
              <MissingJob jobId={jobId} searches={searches} onOpen={(id) => go("busca", id)} />
            ) : (
              <p className="text-base text-fg-secondary">
                Escreva um nicho ou uma ideia. A ronda do bot procura as ofertas e você pode
                continuar no feed.
              </p>
            )}
          </div>
        )}
      </main>
      {tokensOpen && (
        <TokensModal
          balance={balance}
          capacity={capacity}
          cost={cost}
          onClose={() => setTokensOpen(false)}
        />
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

export function SearchBox({
  idea,
  cost,
  balance,
  balanceReady,
  canAfford,
  starting,
  error,
  onIdea,
  onLaunch,
  onNeedTokens,
}: {
  idea: string;
  cost: number;
  balance: number;
  balanceReady: boolean;
  canAfford: boolean;
  starting: boolean;
  error: string | null;
  onIdea: (value: string) => void;
  onLaunch: () => void;
  onNeedTokens: () => void;
}) {
  const lowBalance = balanceReady && !canAfford;
  return (
    <form
      className="rounded-xl border border-hairline bg-surface-1 p-4 shadow-card md:p-5"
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
      <div className="flex flex-col gap-3 md:flex-row">
        <input
          id="search-idea"
          value={idea}
          onChange={(event) => onIdea(event.target.value)}
          placeholder="Ex.: curso de confeitaria"
          className="h-12 min-w-0 flex-1 rounded-lg border border-hairline bg-bg px-4 text-base text-fg placeholder:text-fg-muted focus:border-accent/60 focus:outline-none"
        />
        {lowBalance ? (
          <button type="button" className={primaryClass} onClick={onNeedTokens}>
            Adicionar tokens
          </button>
        ) : (
          <button
            type="submit"
            className={primaryClass}
            disabled={starting || !idea.trim() || !balanceReady}
          >
            {starting ? "Iniciando…" : "Buscar agora"}
          </button>
        )}
      </div>
      <p className="mt-3 text-sm text-fg-secondary">
        {balanceReady
          ? `Saldo: ${formatInt(balance)} tokens · esta busca custa ${formatInt(cost)} tokens`
          : "Carregando saldo…"}
      </p>
      {lowBalance && (
        <p className="mt-2 text-sm text-fg-secondary">
          Seu saldo não cobre esta busca.{" "}
          <button type="button" className="text-fg underline" onClick={onNeedTokens}>
            Ver planos
          </button>
        </p>
      )}
      {error && <p className="mt-2 text-sm text-warning">{error}</p>}
    </form>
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
