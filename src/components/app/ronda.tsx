import { useEffect, useMemo, useRef, useState } from "react";

import { OfferTile } from "@/components/app/offer-tile";
import { formatInt } from "@/lib/offers";
import {
  applyEventCounters,
  cancelSearch,
  eventLabel,
  fetchJobEvents,
  fetchJobOffers,
  friendlyJobError,
  isActiveStatus,
  liveOfferFromRow,
  liveToTile,
  statusLabel,
  type JobOffer,
  type MySearch,
  type SearchCounters,
  type SearchEvent,
} from "@/lib/minely";
import { supabase } from "@/integrations/supabase/client";
import { ghostClass, primaryClass } from "@/components/product/ui";

const EMPTY: SearchCounters = { searches: 0, advertisers: 0, pages: 0, offers: 0 };

function countersFrom(events: SearchEvent[], offerCount: number): SearchCounters {
  const counted = events.reduce(applyEventCounters, EMPTY);
  return { ...counted, offers: Math.max(counted.offers, offerCount) };
}

export function Ronda({
  job,
  onBrowse,
  onRetry,
  onChanged,
}: {
  job: MySearch;
  onBrowse: () => void;
  onRetry: () => void;
  onChanged: () => void;
}) {
  const [events, setEvents] = useState<SearchEvent[]>([]);
  const [offers, setOffers] = useState<JobOffer[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const seenFinal = useRef(new Set<string>());

  const liveOffers = useMemo(() => {
    return offers
      .map(liveOfferFromRow)
      .filter((offer): offer is NonNullable<typeof offer> => offer != null)
      .sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999));
  }, [offers]);

  const counters = countersFrom(events, liveOffers.length);
  const active = isActiveStatus(job.status);
  const percent = Math.max(0, Math.min(100, job.percent ?? (active ? 6 : 100)));
  const ticker = [...events].slice(-6).reverse();

  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        const [nextEvents, nextOffers] = await Promise.all([
          fetchJobEvents(job.id),
          fetchJobOffers(job.id),
        ]);
        if (!alive) return;
        setEvents(nextEvents);
        setOffers(nextOffers);
        setError(null);
      } catch (cause) {
        if (alive)
          setError(
            friendlyJobError(
              cause instanceof Error ? cause.message : "Não foi possível ler a busca.",
            ),
          );
      }
    }
    void load();

    const channel = supabase
      .channel(`ronda-${job.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "search_events", filter: `job_id=eq.${job.id}` },
        (payload) => {
          const row = payload.new as SearchEvent;
          if (!row?.seq) return;
          setEvents((prev) => {
            if (prev.some((event) => event.seq === row.seq)) return prev;
            return [...prev, row].sort((a, b) => a.seq - b.seq);
          });
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "job_offers", filter: `job_id=eq.${job.id}` },
        (payload) => {
          const row = payload.new as JobOffer;
          if (!row?.page_id) return;
          setOffers((prev) => {
            const rest = prev.filter((offer) => offer.page_id !== row.page_id);
            return [...rest, row];
          });
        },
      )
      .subscribe();

    const poll = window.setInterval(() => {
      void load();
      onChanged();
    }, 2500);

    return () => {
      alive = false;
      window.clearInterval(poll);
      void supabase.removeChannel(channel);
    };
  }, [job.id, onChanged]);

  useEffect(() => {
    if (job.status !== "done") return;
    if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
    if (document.visibilityState === "visible") return;
    new Notification("Sua busca ficou pronta", {
      body: job.idea?.trim() || "A ronda terminou. As ofertas já estão no Minely.",
    });
  }, [job.status, job.idea]);

  async function askNotice() {
    if (typeof Notification === "undefined") {
      setNotice("Este navegador não mostra avisos. A busca continua mesmo assim.");
      return;
    }
    const permission = await Notification.requestPermission();
    setNotice(
      permission === "granted"
        ? "Combinado. Avisamos quando a busca ficar pronta."
        : "Sem aviso do navegador. Você ainda pode voltar aqui quando quiser.",
    );
  }

  async function cancel() {
    setCancelling(true);
    setError(null);
    try {
      await cancelSearch(job.id);
      onChanged();
    } catch (cause) {
      setError(
        friendlyJobError(cause instanceof Error ? cause.message : "Não foi possível cancelar."),
      );
    } finally {
      setCancelling(false);
    }
  }

  return (
    <section>
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="type-eyebrow">Ronda do bot</p>
          <h1 className="type-h2 mt-2">{job.idea?.trim() || "Busca em andamento"}</h1>
          <p className="mt-2 text-base text-fg-secondary">
            {statusLabel(job.status)}
            {job.stage ? ` · ${job.stage}` : ""}
          </p>
        </div>
        {active && (
          <button
            type="button"
            className={ghostClass}
            onClick={() => void cancel()}
            disabled={cancelling}
          >
            {cancelling ? "Cancelando…" : "Cancelar busca"}
          </button>
        )}
      </div>

      {active && (
        <div className="ronda-stage mt-6 overflow-hidden rounded-xl border border-hairline bg-surface-1 p-5 md:p-8">
          <div className="ronda-radar" aria-hidden="true">
            <span className="ronda-sweep" />
            <span className="ronda-glass" />
            <span className="ronda-card ronda-card-a" />
            <span className="ronda-card ronda-card-b" />
            <span className="ronda-card ronda-card-c" />
            <span className="ronda-vault">
              <span />
            </span>
          </div>
          <p className="mt-6 text-center text-lg font-medium text-fg">
            {typeof Notification !== "undefined" && Notification.permission === "granted"
              ? "Avisamos no navegador quando a busca ficar pronta"
              : "Você pode navegar normalmente — os resultados aparecem aqui assim que prontos"}
          </p>
          <p className="mx-auto mt-2 max-w-[42ch] text-center text-sm text-fg-secondary">
            A ronda continua mesmo se você sair desta tela. Pode olhar as ofertas quentes enquanto
            isso.
          </p>
          <div className="mt-5 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <button type="button" className={primaryClass} onClick={onBrowse}>
              Continuar vendo ofertas quentes
            </button>
            <button type="button" className={ghostClass} onClick={() => void askNotice()}>
              Avisar no navegador
            </button>
          </div>
          {notice && <p className="mt-3 text-center text-sm text-fg-secondary">{notice}</p>}
        </div>
      )}

      <div className="mt-6">
        <div className="flex items-center justify-between text-sm text-fg-secondary">
          <span>Progresso</span>
          <span className="type-num text-fg">{formatInt(Math.round(percent))}%</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-3">
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-500"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Counter label="Buscas feitas" value={counters.searches} />
        <Counter label="Anunciantes analisados" value={counters.advertisers} />
        <Counter label="Páginas conferidas" value={counters.pages} />
        <Counter label="Ofertas encontradas" value={counters.offers} />
      </div>

      <div className="mt-6 rounded-lg border border-hairline bg-surface-1 p-4">
        <p className="type-eyebrow">Ao vivo</p>
        <ul className="mt-3 grid gap-2">
          {ticker.length === 0 && (
            <li className="text-sm text-fg-muted">Esperando o primeiro sinal da ronda…</li>
          )}
          {ticker.map((event) => (
            <li
              key={`${event.job_id}-${event.seq}`}
              className="ronda-tick text-sm text-fg-secondary"
            >
              {eventLabel(event)}
            </li>
          ))}
        </ul>
      </div>

      {error && <p className="mt-4 text-sm text-warning">{friendlyJobError(error)}</p>}
      {job.error && <p className="mt-4 text-sm text-warning">{friendlyJobError(job.error)}</p>}

      <div className="mt-8">
        <h2 className="text-xl font-semibold text-fg">
          {active ? "Ofertas aparecendo" : "Ofertas desta busca"}
        </h2>
        {liveOffers.length === 0 && (
          <div className="mt-3">
            <p className="text-sm text-fg-secondary">
              {active
                ? "Ainda nenhuma oferta. Elas entram aqui assim que forem encontradas."
                : "Esta busca não trouxe ofertas."}
            </p>
            {!active && (
              <button type="button" className={`${primaryClass} mt-4`} onClick={onRetry}>
                Tentar outro termo
              </button>
            )}
          </div>
        )}
        <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {liveOffers.map((offer) => {
            const fresh = offer.status === "final" && !seenFinal.current.has(offer.page_id);
            if (offer.status === "final") seenFinal.current.add(offer.page_id);
            return (
              <OfferTile
                key={offer.page_id}
                offer={liveToTile(offer)}
                fresh={fresh || offer.status === "provisional"}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Counter({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-hairline bg-surface-1 px-3 py-3">
      <p className="type-num text-2xl text-fg">{formatInt(value)}</p>
      <p className="mt-1 text-xs text-fg-muted">{label}</p>
    </div>
  );
}
