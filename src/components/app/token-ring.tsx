import { formatInt } from "@/lib/offers";
import { tokenFillRatio, tokenRingTone } from "@/lib/minely";

const SIZE = 28;
const STROKE = 3;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function TokenRingButton({
  balance,
  capacity,
  onClick,
}: {
  balance: number;
  capacity: number;
  onClick: () => void;
}) {
  const ratio = tokenFillRatio(balance, capacity);
  const tone = tokenRingTone(ratio, balance);
  const offset = CIRCUMFERENCE * (1 - ratio);
  const stroke = tone === "ok" ? "#7fd9a2" : tone === "low" ? "#e6c36a" : "#c45c5c";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-haspopup="dialog"
      aria-label={`${formatInt(balance)} de ${formatInt(capacity)} tokens. Abrir Tokens e Planos`}
      title={`${formatInt(balance)} / ${formatInt(capacity)} tokens`}
      className="flex min-h-9 max-w-full items-center gap-1.5 rounded-full border border-hairline bg-surface-1 py-1 pl-1 pr-2.5"
    >
      <svg
        width={SIZE}
        height={SIZE}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="shrink-0 -rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth={STROKE}
        />
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke={stroke}
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-500 ease-out"
        />
      </svg>
      <span className="type-num text-sm text-fg md:hidden">{formatInt(balance)}</span>
      <span className="type-num hidden text-sm text-fg md:inline">
        {formatInt(balance)} / {formatInt(capacity)}
      </span>
    </button>
  );
}
