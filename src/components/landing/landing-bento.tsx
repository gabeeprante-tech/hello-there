import { useEffect, useState } from "react";

import { ScaleTierBadge } from "@/components/app/scale-tier-badge";
import { platformDot } from "@/components/product/offer-card";
import { activeAdsLabel } from "@/lib/scale-tier";
import { cn } from "@/lib/utils";

const NODES = [
  { label: "Descoberta", x: 22, y: 28 },
  { label: "Busca", x: 74, y: 26 },
  { label: "Análise", x: 24, y: 72 },
  { label: "Verificação", x: 72, y: 74 },
] as const;

const AGENTS = [
  { label: "Busca", color: "#5b8cff" },
  { label: "Biblioteca", color: "#818cf8" },
  { label: "Criativos", color: "#34d399" },
  { label: "IA", color: "#38bdf8" },
] as const;

const TICKS = [
  '"emagrecimento": 27 anúncios ativos · checkout Kiwify R$ 97',
  '"confeitaria": 18 anúncios ativos · página conferida',
  '"crochê": 11 anúncios ativos · checkout Hotmart',
] as const;

const PREVIEW_OFFERS = [
  {
    name: "Renda extra com IA",
    image: "/feed-preview/bento-renda-extra-ia.webp",
    ads: 485,
    price: "R$ 197",
    checkout: "Kiwify",
  },
  {
    name: "Crochê para renda extra",
    image: "/feed-preview/bento-croche-artesanal.webp",
    ads: 128,
    price: "R$ 97",
    checkout: "Kiwify",
  },
] as const;

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function LandingBento() {
  return (
    <section id="como-funciona" className="section-y reveal page-x">
      <div className="mx-auto max-w-[1120px]">
        <p className="type-eyebrow text-center">Por dentro do Minely</p>
        <h2 className="type-h2 mx-auto mt-3 max-w-[18ch] text-center">
          Os dois motores que fazem a mineração.
        </h2>
        <div className="mt-10 grid gap-4 lg:grid-cols-2">
          <AgentPreview />
          <FeedPreview />
        </div>
        <ol className="mt-8 grid gap-3 md:grid-cols-3">
          {[
            ["01", "Varredura em paralelo"],
            ["02", "Leitura de página e checkout"],
            ["03", "Classificação por escala"],
          ].map(([n, label]) => (
            <li
              key={n}
              className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-surface-1 px-4 py-3"
            >
              <span className="type-num text-sm text-accent">{n}</span>
              <span className="text-sm text-fg">{label}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function AgentPreview() {
  const [tick, setTick] = useState(0);
  const reduced = prefersReducedMotion();

  useEffect(() => {
    if (reduced) return;
    const timer = window.setInterval(() => setTick((value) => value + 1), 1800);
    return () => window.clearInterval(timer);
  }, [reduced]);

  const line = TICKS[tick % TICKS.length] ?? TICKS[0];

  return (
    <article className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-surface-1 p-4 md:p-5">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-[radial-gradient(ellipse_at_50%_0%,rgba(91,140,255,0.16),transparent_70%)]"
        aria-hidden="true"
      />
      <p className="relative text-sm font-medium text-fg">Mesa de agentes ao vivo</p>
      <p className="relative mt-1 text-sm text-fg-secondary">
        Quatro agentes leem o nicho ao mesmo tempo.
      </p>
      <div className="agent-desk relative mt-4 h-[220px] overflow-hidden rounded-xl border border-white/[0.08] bg-[#0a0a0e]">
        {!reduced && <span className="agent-desk-sweep" aria-hidden="true" />}
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {AGENTS.map((agent, index) => {
            const node = NODES[(tick + index) % NODES.length] ?? NODES[0];
            return (
              <line
                key={agent.label}
                x1={node.x}
                y1={node.y}
                x2="50"
                y2="50"
                stroke={agent.color}
                strokeOpacity="0.35"
                strokeWidth="0.4"
              />
            );
          })}
        </svg>
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-xs text-fg">
          nicho
        </div>
        {NODES.map((node) => (
          <span
            key={node.label}
            className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10 bg-[#121218] px-2 py-1 text-[10px] text-fg-secondary"
            style={{ left: `${node.x}%`, top: `${node.y}%` }}
          >
            {node.label}
          </span>
        ))}
        {AGENTS.map((agent, index) => {
          const node = NODES[(tick + index) % NODES.length] ?? NODES[0];
          return (
            <span
              key={agent.label}
              className={cn("agent-cursor absolute", !reduced && "agent-cursor-active")}
              style={{
                left: `${node.x + (index % 2 === 0 ? -6 : 6)}%`,
                top: `${node.y + 8}%`,
                color: agent.color,
              }}
            >
              <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M1.4 1.1 1.6 12.4 5.2 9.2 7.9 14.4 9.8 13.5 7.1 8.3 12 8 1.4 1.1Z"
                />
              </svg>
              <span className="agent-cursor-tag">{agent.label}</span>
            </span>
          );
        })}
      </div>
      <p className="relative mt-3 truncate text-xs text-fg-secondary" aria-live="polite">
        {line}
      </p>
    </article>
  );
}

function FeedPreview() {
  return (
    <article className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-surface-1 p-4 md:p-5">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-[radial-gradient(ellipse_at_50%_0%,rgba(91,140,255,0.16),transparent_70%)]"
        aria-hidden="true"
      />
      <p className="relative text-sm font-medium text-fg">Feed visual de ofertas quentes</p>
      <p className="relative mt-1 text-sm text-fg-secondary">
        O criativo vem primeiro. A escala fica legível embaixo.
      </p>
      <div className="relative mt-4 grid gap-3 sm:grid-cols-2">
        {PREVIEW_OFFERS.map((offer) => (
          <div
            key={offer.name}
            className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#0d0d11]"
          >
            <div className="aspect-[3/4] w-full overflow-hidden">
              <img
                src={offer.image}
                alt=""
                width={720}
                height={960}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="px-3 py-2.5">
              <div className="flex items-end justify-between gap-2">
                <p className="leading-none">
                  <span className="block text-[17px] font-semibold tabular-nums text-fg">
                    {offer.ads}
                  </span>
                  <span className="mt-1 block text-[11px] text-fg-muted">
                    {activeAdsLabel(offer.ads)}
                  </span>
                </p>
                <ScaleTierBadge activeAds={offer.ads} />
              </div>
              <p className="mt-2 truncate text-sm font-semibold text-fg">{offer.name}</p>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-fg-secondary">
                <span
                  className="size-1.5 rounded-full"
                  style={{ background: platformDot(offer.checkout) }}
                />
                {offer.checkout} · {offer.price}
              </p>
            </div>
          </div>
        ))}
      </div>
    </article>
  );
}
