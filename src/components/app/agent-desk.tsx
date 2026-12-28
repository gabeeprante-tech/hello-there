import { Check } from "lucide-react";

import type { AgentBoard, AgentId } from "@/lib/agent-board";
import { cn } from "@/lib/utils";

const TONE: Record<AgentId, string> = {
  busca: "#5b8cff",
  biblioteca: "#818cf8",
  criativos: "#34d399",
  ia: "#38bdf8",
};

const SPOTS = [
  { left: "8%", top: "16%" },
  { left: "68%", top: "14%" },
  { left: "10%", top: "68%" },
  { left: "66%", top: "66%" },
];

export function AgentDesk({ board }: { board: AgentBoard }) {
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
    <div className="mt-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-fg">Mesa de agentes</p>
        {board.mode === "queued" && <span className="text-xs text-fg-muted">Aguardando fila</span>}
      </div>
      <div className="agent-desk relative mt-3 min-h-[220px] overflow-hidden rounded-xl border border-white/10 bg-[#0a0a0e] md:min-h-[260px]">
        <div className="absolute inset-0 grid place-items-center px-4">
          {board.query && (
            <div
              className={cn(
                "max-w-[70%] rounded-full border border-accent/40 bg-accent/10 px-3 py-1.5 text-center text-sm text-fg",
                board.mode === "queued" && "agent-desk-pulse",
              )}
            >
              {board.query}
            </div>
          )}
        </div>
        {board.nodes.length > 0 && (
          <div className="absolute inset-x-3 bottom-3 flex flex-wrap justify-center gap-1.5">
            {board.nodes.map((node) => (
              <span
                key={node.id}
                className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-white/10 bg-[#121218] px-2 py-1 text-[11px] text-fg-secondary"
              >
                {node.image && (
                  <img src={node.image} alt="" className="size-4 rounded-full object-cover" />
                )}
                <span className="truncate">{node.label}</span>
                {node.detail && <span className="text-fg-muted">{node.detail}</span>}
              </span>
            ))}
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 hidden md:block" aria-hidden="true">
          {board.agents.map((agent, index) => (
            <AgentCursor
              key={agent.id}
              label={agent.label}
              color={TONE[agent.id]}
              state={agent.state}
              spot={
                agent.state === "active" && board.nodes.length > 0
                  ? { left: "36%", top: "74%" }
                  : (SPOTS[index] ?? SPOTS[0]!)
              }
            />
          ))}
        </div>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2 md:hidden">
        {board.agents.map((agent) => (
          <span
            key={agent.id}
            className={cn(
              "inline-flex h-9 items-center gap-2 rounded-lg border px-2 text-xs",
              agent.state === "active"
                ? "border-accent/40 bg-accent/10 text-fg"
                : "border-white/10 text-fg-secondary",
            )}
          >
            <i
              className="size-2 rounded-full"
              style={{ background: TONE[agent.id] }}
              aria-hidden="true"
            />
            {agent.label}
            {agent.state === "done" && <Check aria-hidden="true" className="ml-auto size-3.5" />}
          </span>
        ))}
      </div>
    </div>
  );
}

function AgentCursor({
  label,
  color,
  state,
  spot,
}: {
  label: string;
  color: string;
  state: AgentBoard["agents"][number]["state"];
  spot: { left: string; top: string };
}) {
  return (
    <div
      className={cn("agent-cursor absolute", state === "active" && "agent-cursor-active")}
      style={{ left: spot.left, top: spot.top, color }}
    >
      <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true">
        <path
          fill="currentColor"
          d="M1.4 1.1 1.6 12.4 5.2 9.2 7.9 14.4 9.8 13.5 7.1 8.3 12 8 1.4 1.1Z"
        />
      </svg>
      <span className="agent-cursor-tag">
        <i />
        {label}
        {state === "standby" ? " · fila" : ""}
      </span>
    </div>
  );
}
