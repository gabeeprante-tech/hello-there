import { RotateCcw } from "lucide-react";

import { formatInt } from "@/lib/offers";
import { analysisSteps } from "@/lib/search";
import type { RunSummary } from "@/lib/offers";

export function AnalysisStream({
  run,
  niche,
  count,
  visibleLines = 99,
  onReplay,
  doneText,
  hideDone = false,
}: {
  run: Pick<RunSummary, "advertisers_analyzed" | "total_active_ads"> | null | undefined;
  niche: string;
  count: number | null;
  visibleLines?: number;
  onReplay?: () => void;
  doneText?: string | undefined;
  hideDone?: boolean;
}) {
  const steps = analysisSteps(run);
  const total = steps.length + (hideDone ? 0 : 1);
  const shown = Math.max(0, Math.min(visibleLines, total));
  const progress = total === 0 ? 0 : Math.round((shown / total) * 100);

  return (
    <div aria-live="polite">
      <div className="flex items-center justify-between gap-3">
        <p className="type-caption text-fg-secondary">Análise</p>
        {onReplay ? (
          <button
            type="button"
            onClick={onReplay}
            aria-label="Replay"
            className="grid size-11 place-items-center rounded-full text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg"
          >
            <RotateCcw className="size-4" />
          </button>
        ) : (
          <span className="size-11" />
        )}
      </div>
      <div className="mb-4 h-px w-full bg-white/10">
        <div className="h-px bg-accent" style={{ width: `${progress}%` }} />
      </div>
      <ul className="space-y-2.5">
        {steps.slice(0, shown).map((step) => (
          <li key={step.time + step.text} className="flex items-baseline gap-3 type-caption">
            <span className="text-accent">›</span>
            <span className="min-w-0 flex-1 text-fg-secondary">{step.text}</span>
            <span className="shrink-0 text-fg-muted">{step.time}</span>
          </li>
        ))}
        {!hideDone && shown > steps.length && (
          <li className="flex items-baseline gap-3 type-caption">
            <span className="text-accent">✓</span>
            <span className="min-w-0 flex-1 text-fg">
              {doneText ?? (
                <>
                  {count != null && <span className="text-accent">{formatInt(count)} </span>}
                  ofertas escaladas em {niche}
                </>
              )}
            </span>
            <span className="shrink-0 text-fg-muted">3.2s</span>
          </li>
        )}
      </ul>
    </div>
  );
}
