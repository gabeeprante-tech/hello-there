import { useEffect, useMemo, useState } from "react";
import { Check } from "lucide-react";

import type { AgentBoard, AgentId, AgentNode } from "@/lib/agent-board";
import { cn } from "@/lib/utils";

const TONE: Record<AgentId, string> = {
  busca: "#5b8cff",
  biblioteca: "#818cf8",
  criativos: "#34d399",
  ia: "#38bdf8",
};

const NODE_SLOTS = [
  { x: 26, y: 24 },
  { x: 68, y: 24 },
  { x: 26, y: 74 },
  { x: 68, y: 74 },
  { x: 22, y: 50 },
  { x: 74, y: 50 },
  { x: 48, y: 18 },
  { x: 48, y: 84 },
];

const HOME = [
  { x: 16, y: 16 },
  { x: 72, y: 16 },
  { x: 16, y: 82 },
  { x: 72, y: 82 },
];

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function AgentDesk({ board }: { board: AgentBoard }) {
  const [tick, setTick] = useState(0);
  const reduced = prefersReducedMotion();

  useEffect(() => {
    if (board.mode === "done" || reduced) return;
    const timer = window.setInterval(() => setTick((value) => value + 1), 500);
    return () => window.clearInterval(timer);
  }, [board.mode, reduced]);

  const placed = useMemo(
    () =>
      board.nodes.map((node, index) => ({
        node,
        slot: NODE_SLOTS[index % NODE_SLOTS.length]!,
      })),
    [board.nodes],
  );

  const visits = board.agents.map((agent, index) => {
    const targets = agent.targets
      .map((id) => placed.find((item) => item.node.id === id))
      .filter((item): item is { node: AgentNode; slot: { x: number; y: number } } => item != null);
    const cadence = 4 + (index % 2);
    const cursor =
      board.mode === "running" && targets.length > 0
        ? targets[Math.floor((tick + index) / cadence) % targets.length]!
        : null;
    const home = HOME[index] ?? HOME[0]!;
    const outward = cursor && cursor.slot.x >= 50 ? 1 : -1;
    const point = cursor
      ? {
          x: clamp(cursor.slot.x + outward * (8 + index), 12, 82),
          y: clamp(cursor.slot.y + (cursor.slot.y >= 50 ? -12 : 12) + (index % 2) * 6, 12, 86),
        }
      : home;
    return { agent, cursor, point };
  });

  const inspected = new Set(
    visits.flatMap((visit) => (visit.cursor ? [visit.cursor.node.id] : [])),
  );

  if (board.mode === "done") {
    return (
      <div className="agent-desk mt-5 rounded-xl border border-white/10 bg-[#0a0a0e] px-4 py-3">
        <p className="text-sm font-medium text-fg">Mesa de agentes</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {board.agents.map((agent) => (
            <span
              key={agent.id}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/10 px-2.5 text-xs text-fg"
            >
              <Check aria-hidden="true" className="size-3.5 text-accent" />
              {agent.label}
            </span>
          ))}
        </div>
        <p className="mt-3 text-sm text-fg-secondary">
          {board.offerCount === 1
            ? "1 oferta encontrada"
            : `${board.offerCount} ofertas encontradas`}
        </p>
      </div>
    );
  }

  return (
    <div className="mt-0 min-w-0">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-fg">Mesa de agentes</p>
        {board.mode === "queued" && <span className="text-xs text-fg-muted">Aguardando fila</span>}
      </div>
      <div
        className={cn(
          "agent-desk relative mt-2 h-[200px] overflow-hidden rounded-xl border border-white/10 bg-[#0a0a0e] md:h-[196px]",
          board.mode === "running" && "agent-desk-running",
          board.mode === "queued" && "agent-desk-queued",
        )}
      >
        {board.mode === "running" && <span className="agent-desk-sweep" aria-hidden="true" />}
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {visits.map((visit) => {
            if (visit.agent.state !== "active") return null;
            const target = visit.cursor?.slot ?? { x: 50, y: 46 };
            return (
              <line
                key={visit.agent.id}
                x1={visit.point.x}
                y1={visit.point.y}
                x2={target.x}
                y2={target.y}
                stroke={TONE[visit.agent.id]}
                strokeOpacity="0.45"
                strokeWidth="0.35"
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 grid place-items-center px-6">
          {board.query && (
            <div
              className={cn(
                "max-w-[62%] rounded-full border border-accent/40 bg-accent/10 px-3 py-1.5 text-center text-xs text-fg sm:text-sm",
                (board.mode === "queued" || board.mode === "running") && "agent-desk-pulse",
              )}
            >
              {board.query}
            </div>
          )}
        </div>
        {placed.map(({ node, slot }) => (
          <span
            key={node.id}
            data-node={node.id}
            data-inspecting={inspected.has(node.id) ? "true" : undefined}
            className={cn(
              "agent-node absolute inline-flex max-w-[40%] -translate-x-1/2 -translate-y-1/2 items-center gap-1 rounded-full border bg-[#121218] px-2 py-1 text-[10px] text-fg-secondary sm:max-w-[32%] sm:text-[11px]",
              inspected.has(node.id) ? "agent-node-live border-accent/70" : "border-white/10",
            )}
            style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
          >
            {node.image && (
              <img src={node.image} alt="" className="size-4 shrink-0 rounded-full object-cover" />
            )}
            <span className="truncate">{node.label}</span>
            {node.detail && <span className="shrink-0 text-fg-muted">{node.detail}</span>}
          </span>
        ))}
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          {visits.map((visit, index) => (
            <AgentCursor
              key={visit.agent.id}
              label={visit.agent.label}
              action={visit.agent.action}
              color={TONE[visit.agent.id]}
              state={visit.agent.state}
              left={visit.point.x}
              top={visit.point.y}
              delay={index * 0.35}
              floating={visit.agent.state !== "active" || visit.cursor == null}
              tagAbove={visit.point.y > 58}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function AgentCursor({
  label,
  action,
  color,
  state,
  left,
  top,
  delay,
  floating,
  tagAbove,
}: {
  label: string;
  action: string | null;
  color: string;
  state: AgentBoard["agents"][number]["state"];
  left: number;
  top: number;
  delay: number;
  floating: boolean;
  tagAbove: boolean;
}) {
  return (
    <div
      className={cn(
        "agent-cursor absolute",
        state === "active" && "agent-cursor-active",
        floating && "agent-cursor-float",
      )}
      style={{
        left: `${left}%`,
        top: `${top}%`,
        color,
        animationDelay: `${delay}s`,
      }}
    >
      <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true">
        <path
          fill="currentColor"
          d="M1.4 1.1 1.6 12.4 5.2 9.2 7.9 14.4 9.8 13.5 7.1 8.3 12 8 1.4 1.1Z"
        />
      </svg>
      <span
        className={cn(
          "agent-cursor-tag",
          left > 55 && "agent-cursor-tag-flip",
          tagAbove && "agent-cursor-tag-above",
        )}
      >
        <i />
        {label}
        <span className="hidden sm:inline">
          {action ? ` · ${action}` : state === "standby" ? " · fila" : ""}
        </span>
      </span>
    </div>
  );
}
