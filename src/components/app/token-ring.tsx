import { formatInt } from "@/lib/offers";
import { tokenFillRatio, tokenRingTone } from "@/lib/minely";

const SIZE = 32;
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
  const label = `${formatInt(balance)} / ${formatInt(capacity)} tokens`;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-haspopup="dialog"
      aria-label={`${label}. Abrir Tokens e Planos`}
      title={label}
      className="group relative grid min-h-9 min-w-9 place-items-center rounded-full"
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
      <span
        role="tooltip"
        className="pointer-events-none absolute right-0 top-[calc(100%+6px)] z-40 whitespace-nowrap rounded-md border border-hairline bg-[#141416] px-2 py-1 text-xs text-fg opacity-0 shadow-card transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
      >
        {label}
      </span>
    </button>
  );
}
