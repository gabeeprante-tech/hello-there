import { memo, useEffect, useRef, useState, type CSSProperties } from "react";

/**
 * Real Meta Ads Library capture, 14 Dec 2026, US, "online course".
 * The sheet is tiled and flies past. Numbers update in one place.
 * Loop: 8s run, 1.5s hold, then reset.
 */
const LOOP_MS = 9500;
const RUN_MS = 8000;
const SNAPS = [480, 1050, 1680, 2400, 3200, 4100, 5100, 6200];
const ANALYSED_END = 12480;
const TILES = 4;

const numberFormat = new Intl.NumberFormat("pt-BR");

const CHIPS = [
  { name: "Saúde", n: "47", color: "#E8B15A" },
  { name: "Beleza", n: "32", color: "#3DDC97" },
  { name: "Finanças", n: "61", color: "#A78BFA" },
  { name: "Casa", n: "28", color: "#F472B6" },
  { name: "Curso", n: "54", color: "#22D3EE" },
  { name: "Fitness", n: "39", color: "#F0C36A" },
  { name: "Pets", n: "22", color: "#34D399" },
  { name: "Auto", n: "41", color: "#FB7185" },
] as const;

const AGENTS = [
  {
    id: "a1",
    color: "#E8B15A",
    lead: "Agente 1 · Saúde",
    x0: "6%",
    y0: "22%",
    x1: "18%",
    y1: "58%",
    x2: "62%",
    y2: "40%",
    x3: "34%",
    y3: "70%",
  },
  {
    id: "a2",
    color: "#3DDC97",
    x0: "78%",
    y0: "16%",
    x1: "48%",
    y1: "46%",
    x2: "22%",
    y2: "68%",
    x3: "70%",
    y3: "34%",
  },
  {
    id: "a3",
    color: "#A78BFA",
    x0: "40%",
    y0: "12%",
    x1: "72%",
    y1: "62%",
    x2: "14%",
    y2: "38%",
    x3: "56%",
    y3: "74%",
  },
  {
    id: "a4",
    color: "#F472B6",
    lead: "Agente 4 · Finanças",
    x0: "84%",
    y0: "48%",
    x1: "28%",
    y1: "30%",
    x2: "66%",
    y2: "66%",
    x3: "16%",
    y3: "52%",
  },
  {
    id: "a5",
    color: "#22D3EE",
    x0: "24%",
    y0: "78%",
    x1: "80%",
    y1: "28%",
    x2: "42%",
    y2: "54%",
    x3: "12%",
    y3: "24%",
  },
  {
    id: "a6",
    color: "#F0C36A",
    x0: "58%",
    y0: "20%",
    x1: "10%",
    y1: "64%",
    x2: "76%",
    y2: "72%",
    x3: "36%",
    y3: "36%",
  },
  {
    id: "a7",
    color: "#34D399",
    lead: "Agente 7 · Beleza",
    x0: "14%",
    y0: "40%",
    x1: "60%",
    y1: "22%",
    x2: "82%",
    y2: "58%",
    x3: "30%",
    y3: "76%",
  },
  {
    id: "a8",
    color: "#FB7185",
    x0: "70%",
    y0: "74%",
    x1: "20%",
    y1: "18%",
    x2: "50%",
    y2: "48%",
    x3: "86%",
    y3: "30%",
  },
  {
    id: "a9",
    color: "#38BDF8",
    x0: "32%",
    y0: "28%",
    x1: "88%",
    y1: "60%",
    x2: "18%",
    y2: "72%",
    x3: "54%",
    y3: "16%",
  },
  {
    id: "a10",
    color: "#FBBF24",
    x0: "90%",
    y0: "36%",
    x1: "40%",
    y1: "70%",
    x2: "12%",
    y2: "28%",
    x3: "74%",
    y3: "52%",
  },
] as const;

function Shot({ kind }: { kind: "desk" | "mobile" }) {
  const webp = kind === "desk" ? "/demo/ads-library.webp" : "/demo/ads-library-mobile.webp";
  const jpg = kind === "desk" ? "/demo/ads-library.jpg" : "/demo/ads-library-mobile.jpg";
  const width = kind === "desk" ? 1440 : 489;
  const height = kind === "desk" ? 2225 : 1906;
  return (
    <>
      {Array.from({ length: TILES }, (_, index) => (
        <picture key={`${kind}-${index}`} className={`shot shot-${kind}`}>
          <source srcSet={webp} type="image/webp" />
          <img
            src={jpg}
            alt={
              index === 0 && kind === "desk"
                ? "Biblioteca de Anúncios da Meta. Nomes e rostos estão ocultos."
                : ""
            }
            width={width}
            height={height}
          />
        </picture>
      ))}
    </>
  );
}

export const AdsLibraryDemo = memo(function AdsLibraryDemo({ query }: { query: string }) {
  const frameRef = useRef<HTMLElement>(null);
  const analysedRef = useRef<HTMLElement>(null);
  const winsRef = useRef<HTMLElement>(null);
  const timeRef = useRef<HTMLElement>(null);
  const [armed, setArmed] = useState(false);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        if (entry.isIntersecting) {
          setArmed(true);
          setLive(true);
        } else {
          setLive(false);
        }
      },
      { threshold: 0.35 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!live) return;
    const el = frameRef.current;
    let raf = 0;
    let last = 0;
    let cycle = Number(el?.dataset["cycle"] ?? "0");
    const origin = performance.now();

    const step = (now: number) => {
      const t = (now - origin) % LOOP_MS;
      if (last > 0 && t < last) {
        cycle += 1;
        if (el) el.dataset["cycle"] = String(cycle);
      }
      last = t;
      const runT = Math.min(t, RUN_MS);
      const progress = runT / RUN_MS;
      const analysed =
        t >= RUN_MS ? ANALYSED_END : Math.round((1 - (1 - progress) ** 2.4) * ANALYSED_END);
      const wins = SNAPS.reduce((count, snap) => (t >= snap ? count + 1 : count), 0);
      const elapsed = t >= RUN_MS ? 4.2 : (runT / RUN_MS) * 4.2;
      if (analysedRef.current) analysedRef.current.textContent = numberFormat.format(analysed);
      if (winsRef.current) winsRef.current.textContent = String(wins);
      if (timeRef.current) {
        timeRef.current.textContent = elapsed.toLocaleString("pt-BR", {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
        });
      }
      if (el) {
        el.dataset["found"] = String(wins);
        let lock = "";
        for (let index = SNAPS.length - 1; index >= 0; index -= 1) {
          const snap = SNAPS[index] ?? 0;
          if (t >= snap && t < snap + 260) {
            lock = String(index);
            break;
          }
        }
        el.dataset["lock"] = lock;
      }
      raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [live]);

  return (
    <figure
      ref={frameRef}
      className="library-frame"
      data-armed={armed ? "true" : "false"}
      data-live={live ? "true" : "false"}
    >
      <figcaption className="sr-only">
        Biblioteca de Anúncios da Meta, busca “{query}”. A leitura é automática e muito rápida.
        Nomes e rostos estão ocultos.
      </figcaption>
      <div className="library-chrome">
        <span className="library-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="library-url">facebook.com/ads/library</span>
      </div>
      <div className="hud" aria-hidden="true">
        <b ref={analysedRef}>12.480</b>
        <span> anúncios analisados</span>
        <span className="hud-sep"> · </span>
        <b ref={winsRef}>8</b>
        <span> escaladas</span>
        <span className="hud-sep"> · </span>
        <span>
          em <b ref={timeRef}>4,2</b>s
        </span>
      </div>
      <div className="library-stage">
        <div className="library-scroll">
          <Shot kind="desk" />
          <Shot kind="mobile" />
          <div className="veil" />
        </div>
        <div className="streak" />
        <div className="scanline" />
        <span className="tick tick-a">analisado</span>
        <span className="tick tick-b">analisado</span>
        <span className="tick tick-c">analisado</span>
        {CHIPS.map((chip, index) => (
          <div
            key={chip.name}
            className={`lock lock-${index} slot-${index % 3}`}
            style={{ color: chip.color }}
          >
            <span className="ring" />
            <span className="library-badge">Scaled · {chip.n} ads</span>
          </div>
        ))}
        {AGENTS.map((agent, index) => (
          <div
            key={agent.id}
            className={`agent ${agent.id}${"lead" in agent ? " lead" : ""}${index > 5 ? " desk-only" : ""}`}
            style={
              {
                color: agent.color,
                "--i": index,
                "--x0": agent.x0,
                "--y0": agent.y0,
                "--x1": agent.x1,
                "--y1": agent.y1,
                "--x2": agent.x2,
                "--y2": agent.y2,
                "--x3": agent.x3,
                "--y3": agent.y3,
              } as CSSProperties
            }
          >
            <span className="trail" />
            {"lead" in agent ? (
              <>
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M1.4 1.1 1.6 12.4 5.2 9.2 7.9 14.4 9.8 13.5 7.1 8.3 12 8 1.4 1.1Z"
                  />
                </svg>
                <span className="agent-tag">
                  <i />
                  {agent.lead}
                </span>
              </>
            ) : (
              <span className="dot" />
            )}
          </div>
        ))}
        <div className="tray">
          <span className="tray-label">Ofertas encontradas</span>
          <div className="tray-row">
            {CHIPS.map((chip) => (
              <span key={chip.name} className="chip" style={{ "--c": chip.color } as CSSProperties}>
                {chip.name} · {chip.n}
              </span>
            ))}
          </div>
        </div>
        <div className="library-bar" aria-hidden="true">
          <span className="library-thumb" />
        </div>
      </div>
    </figure>
  );
});
