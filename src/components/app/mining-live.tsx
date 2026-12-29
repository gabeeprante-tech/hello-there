import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Volume2, VolumeX } from "lucide-react";

import { AgentDesk } from "@/components/app/agent-desk";
import { ModeBadge } from "@/components/app/mode-picker";
import { TokenMeter, TokenReceipt } from "@/components/app/token-meter";
import { jobModeLabel, reservedTokens } from "@/lib/job-tokens";
import { playOfferCue, readOfferSoundPref, writeOfferSoundPref } from "@/lib/offer-sound";
import { OfferTile } from "@/components/app/offer-tile";
import { ghostClass } from "@/components/product/ui";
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
  miningPipeline,
  miningTerms,
  statusLabel,
  type JobOffer,
  type LiveOffer,
  type MiningStep,
  type MySearch,
  type SearchCounters,
  type SearchEvent,
} from "@/lib/minely";
import { supabase } from "@/integrations/supabase/client";
import { agentBoard } from "@/lib/agent-board";
import {
  formatElapsed,
  honestMiningProgress,
  MINING_ESTIMATE,
  MINING_LEAVE_TAB,
} from "@/lib/mining-progress";
import { cn } from "@/lib/utils";

const EMPTY: SearchCounters = { searches: 0, advertisers: 0, pages: 0, offers: 0 };

function countersFrom(events: SearchEvent[], offerCount: number): SearchCounters {
  const counted = events.reduce(applyEventCounters, EMPTY);
  return { ...counted, offers: Math.max(counted.offers, offerCount) };
}

export function MiningLive({
  job,
  balance = 0,
  onBrowse,
  onRetry,
  onNewSearch,
  onChanged,
  onContinue,
  onNeedTokens,
}: {
  job: MySearch;
  balance?: number;
  onBrowse: () => void;
  onRetry: () => void;
  onNewSearch: () => void;
  onChanged: () => void;
  onContinue?: () => void;
  onNeedTokens?: () => void;
}) {
  const [events, setEvents] = useState<SearchEvent[]>([]);
  const [offers, setOffers] = useState<JobOffer[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelRequested, setCancelRequested] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const seenFinal = useRef(new Set<string>());
  const heardOffers = useRef<Set<string> | null>(null);
  const [soundOn, setSoundOn] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    setSoundOn(readOfferSoundPref());
  }, []);

  const liveOffers = useMemo(() => {
    return offers
      .map(liveOfferFromRow)
      .filter((offer): offer is NonNullable<typeof offer> => offer != null)
      .sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999));
  }, [offers]);

  useEffect(() => {
    if (heardOffers.current == null) {
      heardOffers.current = new Set(liveOffers.map((offer) => offer.page_id));
      return;
    }
    for (const offer of liveOffers) {
      if (heardOffers.current.has(offer.page_id)) continue;
      heardOffers.current.add(offer.page_id);
      playOfferCue((offer.active_ads ?? 0) >= 300, soundOn);
    }
  }, [liveOffers, soundOn]);

  const counters = countersFrom(events, liveOffers.length);
  const active = isActiveStatus(job.status);
  const isCancelRequested = cancelRequested || Boolean(job.cancel_requested);
  const cancelLocked = active && (cancelling || isCancelRequested);
  const progress = honestMiningProgress({
    job,
    events,
    counters,
    offerCount: liveOffers.length,
  });
  const percent = progress.percent;
  const indeterminate =
    active && events.length === 0 && (job.pages_audited ?? 0) <= 0 && liveOffers.length === 0;
  const elapsed = formatElapsed(job.started_at ?? job.created_at, now);
  const steps = miningPipeline(job.status, events, counters);

  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [active, job.id]);
  const terms = miningTerms(events);
  const stream = [...events].slice(-3).reverse();

  useEffect(() => {
    setCancelling(false);
    setCancelRequested(false);
  }, [job.id]);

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
      .channel(`mining-${job.id}`)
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
      body: job.idea?.trim() || "A mineração terminou. As ofertas já estão no Minely.",
    });
  }, [job.status, job.idea]);

  async function askNotice() {
    if (typeof Notification === "undefined") {
      setNotice("Este navegador não mostra avisos. A mineração continua mesmo assim.");
      return;
    }
    const permission = await Notification.requestPermission();
    setNotice(
      permission === "granted"
        ? "Combinado. Avisamos quando a mineração ficar pronta."
        : "Sem aviso do navegador. Você ainda pode voltar aqui quando quiser.",
    );
  }

  async function cancel() {
    if (cancelLocked) return;
    setCancelling(true);
    setCancelRequested(true);
    setError(null);
    try {
      await cancelSearch(job.id);
      onChanged();
    } catch (cause) {
      setCancelRequested(false);
      setError(
        friendlyJobError(cause instanceof Error ? cause.message : "Não foi possível cancelar."),
      );
    } finally {
      setCancelling(false);
    }
  }

  return (
    <section>
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <p className="type-eyebrow">Mineração ao vivo</p>
          <div className="mt-1 flex min-w-0 flex-wrap items-center gap-2">
            <h1 className="type-h2 truncate">{job.idea?.trim() || "Mineração em andamento"}</h1>
            <ModeBadge label={jobModeLabel(job)} />
          </div>
          <p className="mt-1 text-sm text-fg-secondary">
            {cancelLocked ? "Cancelando mineração…" : statusLabel(job.status)}
          </p>
          {active ? (
            <TokenMeter job={job} />
          ) : (
            <TokenReceipt job={job} offers={liveOffers.length} />
          )}
          {!active && job.cap_reached ? (
            <div className="mt-3 max-w-xl rounded-2xl border border-white/[0.08] bg-white/[0.025] px-3 py-3">
              <p className="text-sm text-fg-secondary">
                Os agentes atingiram o teto de {reservedTokens(job)} tokens e encerraram com as
                ofertas já validadas.
              </p>
              <button
                type="button"
                className="mt-3 inline-flex h-9 items-center rounded-full bg-accent px-3 text-sm text-on-accent hover:bg-accent-hover"
                onClick={() => {
                  if (!onContinue) return;
                  onContinue();
                }}
              >
                Continuar varredura (+50 tokens)
              </button>
              {balance < reservedTokens(job) + 50 && onNeedTokens ? (
                <span className="sr-only">Saldo insuficiente para continuar</span>
              ) : null}
            </div>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={ghostClass} onClick={onNewSearch}>
            + Nova busca
          </button>
          {active && (
            <button
              type="button"
              className={ghostClass}
              aria-pressed={soundOn}
              aria-label={soundOn ? "Desligar som das ofertas" : "Ligar som das ofertas"}
              onClick={() => {
                const next = !soundOn;
                setSoundOn(next);
                writeOfferSoundPref(next);
              }}
            >
              {soundOn ? (
                <Volume2 aria-hidden="true" className="size-4" />
              ) : (
                <VolumeX aria-hidden="true" className="size-4" />
              )}
            </button>
          )}
          {active && (
            <button
              type="button"
              className={ghostClass}
              onClick={() => void cancel()}
              disabled={cancelLocked}
            >
              {cancelLocked ? "Cancelando…" : "Cancelar busca"}
            </button>
          )}
        </div>
      </div>

      {active && (
        <MiningTelemetry
          status={job.status}
          idea={job.idea}
          stage={job.stage}
          offers={liveOffers}
          steps={steps}
          terms={terms}
          counters={counters}
          events={stream}
          boardEvents={events}
          percent={percent}
          indeterminate={indeterminate}
          queued={job.status === "queued" || events.length === 0}
          phaseLabel={progress.label}
          elapsedLabel={elapsed}
          estimateLabel={MINING_ESTIMATE}
        />
      )}
      {job.status === "done" && (
        <AgentDesk
          board={agentBoard({
            idea: job.idea,
            status: job.status,
            stage: job.stage,
            events,
            offers: liveOffers,
          })}
        />
      )}

      {active && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="inline-flex h-10 items-center rounded-lg px-3 text-sm text-fg-secondary hover:bg-surface-2 hover:text-fg"
            onClick={onBrowse}
          >
            Continuar vendo ofertas quentes
          </button>
          <button
            type="button"
            className="inline-flex h-10 items-center rounded-lg px-3 text-sm text-fg-muted hover:bg-surface-2 hover:text-fg"
            onClick={() => void askNotice()}
          >
            Avisar no navegador
          </button>
        </div>
      )}
      {notice && <p className="mt-2 text-sm text-fg-secondary">{notice}</p>}
      {active && <p className="mt-2 text-sm text-fg-secondary">{MINING_LEAVE_TAB}</p>}

      {error && <p className="mt-4 text-sm text-warning">{friendlyJobError(error)}</p>}
      {job.error && <p className="mt-4 text-sm text-warning">{friendlyJobError(job.error)}</p>}

      <div className="mt-4">
        <h2 className="text-xl font-semibold text-fg">
          {active ? "Ofertas aparecendo" : "Ofertas desta busca"}
        </h2>
        {liveOffers.length === 0 && (
          <div className="mt-3">
            <p className="text-sm text-fg-secondary">
              {active
                ? "As ofertas entram aqui assim que forem encontradas."
                : "Esta busca não trouxe ofertas."}
            </p>
            {!active && (
              <button type="button" className={`${ghostClass} mt-4`} onClick={onRetry}>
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
                siblings={liveOffers.map(liveToTile)}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function MiningTelemetry({
  status,
  idea = null,
  stage = null,
  offers = [],
  steps,
  terms,
  counters,
  events,
  boardEvents,
  percent,
  indeterminate,
  queued,
  phaseLabel,
  elapsedLabel,
  estimateLabel,
}: {
  status: string | null;
  idea?: string | null;
  stage?: string | null;
  offers?: LiveOffer[];
  steps: MiningStep[];
  terms: string[];
  counters: SearchCounters;
  events: SearchEvent[];
  boardEvents?: SearchEvent[];
  percent: number;
  indeterminate: boolean;
  queued: boolean;
  phaseLabel?: string;
  elapsedLabel?: string;
  estimateLabel?: string;
}) {
  const metrics = [
    { label: "Buscas", value: counters.searches },
    { label: "Anunciantes", value: counters.advertisers },
    { label: "Páginas", value: counters.pages },
    { label: "Ofertas", value: counters.offers },
  ];
  const showSkeletons = queued && metrics.every((metric) => metric.value <= 0);

  return (
    <div className="mining-panel relative isolate mt-3 overflow-hidden rounded-2xl border border-white/10 bg-[#0d0d11] p-3">
      <div className="flex items-start justify-between gap-3 text-sm text-fg-secondary">
        <span className="min-w-0 text-fg">
          {phaseLabel ?? (status === "queued" ? "Na fila" : "Minerando…")}
        </span>
        {!indeterminate && (
          <span className="type-num shrink-0 text-fg">{formatInt(Math.round(percent))}%</span>
        )}
      </div>
      {(elapsedLabel || estimateLabel) && (
        <p className="mt-1 text-xs text-fg-muted">
          {elapsedLabel ? `Há ${elapsedLabel}` : null}
          {elapsedLabel && estimateLabel ? " · " : null}
          {estimateLabel}
        </p>
      )}
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
        {indeterminate ? (
          <div className="mining-shimmer h-full w-1/3 rounded-full bg-accent" />
        ) : (
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-500"
            style={{ width: `${Math.max(0, Math.min(100, percent))}%` }}
          />
        )}
      </div>

      <div className="mt-2 grid gap-3 md:grid-cols-[minmax(0,58fr)_minmax(0,42fr)] md:items-start">
        <AgentDesk
          board={agentBoard({
            idea,
            status,
            stage,
            events: boardEvents ?? events,
            offers,
          })}
        />

        <div className="min-w-0">
          <ol className="grid gap-2">
            {steps.map((step) => (
              <li key={step.id} className="flex items-start gap-3">
                <StepMark state={step.state} />
                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      "text-sm",
                      step.state === "pending" ? "text-fg-muted" : "text-fg",
                      step.state === "active" && "mining-shimmer-text",
                    )}
                  >
                    {step.label}
                    {step.count != null && step.count > 0 ? ` · ${formatInt(step.count)}` : ""}
                  </p>
                  {step.id === "expand" && terms.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {terms.slice(0, 4).map((term) => (
                        <span
                          key={term}
                          className="mining-term max-w-full truncate rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-xs text-fg-secondary"
                        >
                          {term}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-3 flex flex-wrap gap-2">
            {showSkeletons
              ? metrics.map((metric) => (
                  <span
                    key={metric.label}
                    className="h-8 w-24 animate-pulse rounded-full bg-white/5"
                    aria-hidden="true"
                  />
                ))
              : metrics
                  .filter((metric) => metric.value > 0)
                  .map((metric) => (
                    <span
                      key={metric.label}
                      className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 text-xs text-fg-secondary"
                    >
                      <CountUp value={metric.value} />
                      {metric.label}
                    </span>
                  ))}
          </div>

          <ul className="mt-3 grid gap-1" aria-live="polite">
            {events.length === 0 && (
              <li className="animate-pulse text-xs text-fg-muted">
                Conectando ao motor de mineração…
              </li>
            )}
            {events.map((event, index) => (
              <li
                key={`${event.job_id}-${event.seq}`}
                className="mining-tick truncate text-xs text-fg-secondary"
                style={{ opacity: index === 0 ? 1 : index === 1 ? 0.75 : index === 2 ? 0.55 : 0.4 }}
              >
                {eventLabel(event)}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function StepMark({ state }: { state: MiningStep["state"] }) {
  if (state === "done") {
    return (
      <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-accent/20 text-accent">
        <Check aria-hidden="true" className="size-3" />
      </span>
    );
  }
  if (state === "active") {
    return (
      <span className="relative mt-0.5 grid size-5 shrink-0 place-items-center">
        <span className="absolute inset-0 animate-ping rounded-full bg-accent/30" />
        <span className="size-2.5 rounded-full bg-accent" />
      </span>
    );
  }
  return (
    <span className="mt-0.5 grid size-5 shrink-0 place-items-center">
      <span className="size-2 rounded-full bg-white/20" />
    </span>
  );
}

function CountUp({ value }: { value: number }) {
  const [shown, setShown] = useState(0);
  const shownRef = useRef(0);
  useEffect(() => {
    const start = shownRef.current;
    if (start === value) return;
    const started = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - started) / 420);
      const next = Math.round(start + (value - start) * progress);
      shownRef.current = next;
      setShown(next);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <span className="type-num text-fg">{formatInt(shown)}</span>;
}
