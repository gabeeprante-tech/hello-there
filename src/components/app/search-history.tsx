import { primaryClass } from "@/components/product/ui";
import { formatInt } from "@/lib/offers";
import { ModeBadge } from "@/components/app/mode-picker";
import { TokenMeter, TokenReceipt } from "@/components/app/token-meter";
import { jobModeLabel } from "@/lib/job-tokens";
import { isActiveStatus, statusLabel, type MySearch } from "@/lib/minely";
import { honestMiningProgress } from "@/lib/mining-progress";
import { cn } from "@/lib/utils";

function when(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function SearchHistory({
  searches,
  counts,
  loading,
  error,
  onOpen,
  onStart,
}: {
  searches: MySearch[];
  counts: Record<string, number>;
  loading: boolean;
  error: string | null;
  onOpen: (id: string) => void;
  onStart: () => void;
}) {
  return (
    <section>
      <p className="type-eyebrow">Histórico</p>
      <h1 className="type-h2 mt-2">Minhas buscas</h1>
      <p className="mt-2 max-w-[46ch] text-base text-fg-secondary">
        Acompanhe o que está na fila e abra o resultado quando a mineração terminar.
      </p>

      {loading && (
        <div className="mt-8 grid gap-3" aria-hidden="true">
          <div className="h-28 animate-pulse rounded-xl bg-surface-2" />
          <div className="h-28 animate-pulse rounded-xl bg-surface-2" />
          <div className="h-28 animate-pulse rounded-xl bg-surface-2" />
        </div>
      )}
      {error && <p className="mt-8 text-sm text-warning">{error}</p>}
      {!loading && !error && searches.length === 0 && (
        <div className="mt-8 rounded-xl border border-hairline bg-surface-1 px-5 py-8">
          <p className="text-base text-fg-secondary">Você ainda não fez uma busca.</p>
          <button type="button" className={`${primaryClass} mt-5`} onClick={onStart}>
            Fazer minha primeira busca
          </button>
        </div>
      )}

      <ul className="mt-6 grid gap-3">
        {searches.map((search) => {
          const progress = honestMiningProgress({ job: search });
          const percent = progress.percent;
          const active = isActiveStatus(search.status);
          return (
            <li key={search.id}>
              <button
                type="button"
                onClick={() => onOpen(search.id)}
                className="w-full rounded-lg border border-hairline bg-surface-1 p-4 text-left shadow-card transition-colors hover:bg-surface-2"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-base font-medium text-fg">
                      {search.idea?.trim() || "Busca sem nome"}
                    </p>
                    <p className="mt-1 text-sm text-fg-muted">{when(search.created_at)}</p>
                    <div className="mt-2">
                      <ModeBadge label={jobModeLabel(search)} />
                    </div>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-2.5 py-1 type-caption",
                      search.status === "done" && "bg-success-soft text-success",
                      active && "bg-surface-3 text-fg",
                      (search.status === "failed" ||
                        search.status === "timeout" ||
                        search.status === "cancelled") &&
                        "bg-warning-soft text-warning",
                    )}
                  >
                    {statusLabel(search.status)}
                  </span>
                </div>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-3">
                  <div
                    className="h-full rounded-full bg-accent transition-[width] duration-500"
                    style={{ width: `${active ? Math.max(percent, 4) : percent}%` }}
                  />
                </div>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-fg-secondary">
                  <span>{formatInt(counts[search.id] ?? 0)} ofertas</span>
                </div>
                {active ? (
                  <TokenMeter job={search} />
                ) : (
                  <TokenReceipt job={search} offers={counts[search.id] ?? 0} />
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
