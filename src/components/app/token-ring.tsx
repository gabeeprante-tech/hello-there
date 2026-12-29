import { useId } from "react";

import { formatInt } from "@/lib/offers";
import { tokenFillRatio, tokenRingTone } from "@/lib/minely";

const SIZE = 32;
const STROKE = 3;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function TokenRingButton({
  balance,
  capacity,
  loading = false,
  onClick,
}: {
  balance: number;
  capacity: number;
  loading?: boolean;
  onClick: () => void;
}) {
  const gradientId = useId();
  const ratio = loading ? 0 : tokenFillRatio(balance, capacity);
  const tone = loading ? "empty" : tokenRingTone(ratio, balance);
  const offset = CIRCUMFERENCE * (1 - ratio);
  const stroke =
    loading || tone === "ok"
      ? `url(#${gradientId})`
      : tone === "low"
        ? "#e6c36a"
        : "rgba(255,255,255,0.38)";
  const glow =
    loading || tone === "empty"
      ? "none"
      : tone === "low"
        ? "drop-shadow(0 0 4px rgba(230,195,106,0.4))"
        : "drop-shadow(0 0 5px rgba(91,140,255,0.55))";
  const core = 5 + ratio * 5;
  const label = loading
    ? "Carregando saldo"
    : `${formatInt(balance)} / ${formatInt(capacity)} tokens`;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-haspopup="dialog"
      aria-busy={loading}
      aria-label={
        loading ? "Carregando saldo. Abrir Tokens e Planos" : `${label}. Abrir Tokens e Planos`
      }
      title={loading ? undefined : label}
      className="group relative grid min-h-10 min-w-10 place-items-center rounded-full"
    >
      <span className="orb-halo orb-halo-cyan" aria-hidden="true" />
      <span className="orb-halo orb-halo-red" aria-hidden="true" />
      <svg
        width={SIZE}
        height={SIZE}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="shrink-0 -rotate-90"
        style={{ filter: glow }}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#9bb8ff" />
            <stop offset="100%" stopColor="#5b8cff" />
          </linearGradient>
        </defs>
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
          className={
            loading
              ? "animate-pulse transition-[stroke-dashoffset] duration-500 ease-out"
              : "transition-[stroke-dashoffset] duration-500 ease-out"
          }
        />
      </svg>
      <span
        aria-hidden="true"
        data-token-core=""
        className={
          loading
            ? "pointer-events-none absolute animate-pulse rounded-full"
            : "pointer-events-none absolute rounded-full transition-[width,height,opacity] duration-500 ease-out"
        }
        style={{
          width: loading ? 7 : core,
          height: loading ? 7 : core,
          opacity: loading ? 0.45 : tone === "empty" ? 0.35 : 0.45 + ratio * 0.55,
          background:
            "radial-gradient(circle at 35% 30%, #e7eeff 0%, #7aa1ff 42%, #5b8cff 72%, #3d6fe0 100%)",
          boxShadow: tone === "ok" && !loading ? "0 0 8px rgba(91,140,255,0.55)" : "none",
        }}
      />
      {!loading && (
        <span
          role="tooltip"
          className="pointer-events-none absolute right-0 top-[calc(100%+6px)] z-40 whitespace-nowrap rounded-md border border-hairline bg-[#141416] px-2 py-1 text-xs text-fg opacity-0 shadow-card transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
        >
          {label}
        </span>
      )}
    </button>
  );
}
