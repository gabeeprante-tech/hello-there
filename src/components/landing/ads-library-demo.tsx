import {
  memo,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from "react";

import {
  DEMO_CREATIVES,
  cardCreativeSrc,
  isCreativeDecoded,
  nextDemoCreative,
  preloadDemoCreatives,
  shuffleCreatives,
  type DemoCreative,
} from "@/lib/demo-creatives";

/**
 * Real Meta Ads Library capture, 14 Dec 2026, US, "online course".
 * The sheet is tiled and flies past. Numbers update in one place.
 * Loop: 8s run, 1.5s hold, then reset.
 */
const LOOP_MS = 9500;
const RUN_MS = 8000;
const SNAPS = [480, 1050, 1680, 2400, 3200, 4100, 5100, 6200];
const SLOT_COUNT = 4;
const ENTER_DELAY_MS = 100;
const EXIT_MS = 240;
const LOOP_FADE_AT = 8940;
const RESET_COVER_AT = 9120;
const ANALYSED_END = 12480;
const TILES = 4;

const numberFormat = new Intl.NumberFormat("pt-BR");

function paintReels(root: HTMLElement | null, value: number, width: number) {
  if (!root) return;
  const text = String(Math.max(0, value)).padStart(width, "0").slice(-width);
  const cols = root.querySelectorAll<HTMLElement>("[data-col]");
  let seen = false;
  cols.forEach((col, index) => {
    const digit = text[index] ?? "0";
    col.style.transform = `translate3d(0, ${-Number(digit) * 10}%, 0)`;
    const reel = col.closest(".reel");
    const leading = !seen && digit === "0" && index < cols.length - 1;
    if (!leading) seen = true;
    if (reel instanceof HTMLElement) reel.toggleAttribute("data-blank", leading);
  });
  const dot = root.querySelector("[data-dot]");
  if (dot instanceof HTMLElement) {
    const after = Number(dot.dataset["after"] ?? "-1");
    const hide = [...cols]
      .slice(0, after + 1)
      .every((col) => col.closest(".reel")?.hasAttribute("data-blank"));
    dot.toggleAttribute("data-blank", hide);
  }
}

type FloatCard = {
  id: string;
  image: string;
  niche: string;
  tier: string;
  slot: number;
  lock: number;
  phase: "in" | "out" | "loop";
};

function flightOffset(lock: DOMRect | null, dest: DOMRect, slot: number): { x: number; y: number } {
  const mobile = window.innerWidth < 768;
  const fallback = mobile ? 100 : 220;
  const left = slot % 2 === 0;
  let x = lock
    ? lock.left + lock.width / 2 - (dest.left + dest.width / 2)
    : left
      ? fallback
      : -fallback;
  let y = lock ? lock.top + lock.height / 2 - (dest.top + dest.height / 2) : 0;
  const startX = dest.left + dest.width / 2 + x;
  const startY = dest.top + dest.height / 2 + y;
  const pad = 8;
  x += Math.min(Math.max(startX, pad), window.innerWidth - pad) - startX;
  y += Math.min(Math.max(startY, pad), window.innerHeight - pad) - startY;
  return { x: Math.round(x), y: Math.round(y) };
}

function Reels({
  digits,
  reelRef,
  dotAfter,
}: {
  digits: string;
  reelRef: RefObject<HTMLElement | null>;
  dotAfter?: number;
}) {
  return (
    <span className="reels" ref={reelRef} aria-hidden="true">
      {digits.split("").map((digit, index) => (
        <span key={index} className="contents">
          <span className="reel">
            <span
              className="reel-col"
              data-col
              style={{ transform: `translate3d(0, ${-Number(digit) * 10}%, 0)` }}
            >
              {"0123456789".split("").map((n) => (
                <span key={n}>{n}</span>
              ))}
            </span>
          </span>
          {dotAfter === index ? (
            <span className="reel-dot" data-dot data-after={index}>
              {"."}
            </span>
          ) : null}
        </span>
      ))}
    </span>
  );
}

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

const CAPTURES = [
  "🔥 HOT · 485 ativos",
  "✓ Kiwify · R$ 197",
  "📈 ESCALANDO · 164 ativos",
  "✓ Hotmart · R$ 97",
  "🔥 HOT · 312 ativos",
  "✓ Kiwify · R$ 197",
  "📈 ESCALANDO · 164 ativos",
  "🔥 HOT · 485 ativos",
] as const;

const LOCK_MS = 950;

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
  const summaryRef = useRef<HTMLElement>(null);
  const analysedRef = useRef<HTMLElement>(null);
  const winsRef = useRef<HTMLElement>(null);
  const timeWholeRef = useRef<HTMLElement>(null);
  const timeFracRef = useRef<HTMLElement>(null);
  const scanRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [armed, setArmed] = useState(false);
  const [live, setLive] = useState(false);
  const deckRef = useRef<DemoCreative[]>(shuffleCreatives(DEMO_CREATIVES));
  const cursorRef = useRef(0);
  const nicheRef = useRef<string | null>(null);
  const floatsRef = useRef<FloatCard[]>([]);
  const timersRef = useRef<number[]>([]);
  const [floats, setFloats] = useState<FloatCard[]>([]);

  const commitFloats = (next: FloatCard[]) => {
    floatsRef.current = next;
    setFloats(next);
  };

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const preload = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        preloadDemoCreatives();
        preload.disconnect();
      },
      { rootMargin: "600px 0px" },
    );
    preload.observe(el);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return () => preload.disconnect();
    }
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
    return () => {
      preload.disconnect();
      observer.disconnect();
      for (const timer of timersRef.current) window.clearTimeout(timer);
      timersRef.current = [];
    };
  }, []);

  useLayoutEffect(() => {
    const frame = frameRef.current;
    const stage = stageRef.current;
    if (!frame || !stage) return;
    for (const card of floats) {
      if (card.phase !== "in") continue;
      const node = stage.querySelector<HTMLElement>(`[data-float="${card.id}"]`);
      if (!node || node.dataset["aimed"] === "true") continue;
      const lock = frame.querySelector(`.lock-${card.lock}`)?.getBoundingClientRect() ?? null;
      const from = flightOffset(lock, node.getBoundingClientRect(), card.slot);
      node.style.setProperty("--from-x", `${from.x}px`);
      node.style.setProperty("--from-y", `${from.y}px`);
      node.dataset["aimed"] = "true";
    }
  }, [floats]);

  useEffect(() => {
    if (!live) return;
    const el = frameRef.current;
    let raf = 0;
    let last = 0;
    let lastPaint = 0;
    let lastScan = "";
    let lastLock = "";
    let lastAnalysed = -1;
    let lastWins = -1;
    let lastTime = "";
    let cycle = Number(el?.dataset["cycle"] ?? "0");
    const origin = performance.now();

    const stepFrame = (now: number) => {
      const t = (now - origin) % LOOP_MS;
      const wrapped = last > 0 && t < last;
      if (wrapped) {
        cycle += 1;
        if (el) {
          el.dataset["cycle"] = String(cycle);
          el.dataset["reset"] = "reveal";
        }
        el?.classList.add("hud-snap");
        const reveal = window.setTimeout(() => {
          if (el) el.dataset["reset"] = "";
        }, 400);
        timersRef.current.push(reveal);
      } else if (el?.classList.contains("hud-snap")) {
        el.classList.remove("hud-snap");
      }
      if (el) {
        const reset =
          t >= RESET_COVER_AT
            ? "cover"
            : t >= LOOP_FADE_AT && el.dataset["reset"] !== "reveal"
              ? "fade"
              : el.dataset["reset"] === "reveal"
                ? "reveal"
                : "";
        if ((el.dataset["reset"] ?? "") !== reset) el.dataset["reset"] = reset;
      }
      last = t;
      const runT = Math.min(t, RUN_MS);
      const progress = runT / RUN_MS;
      const analysed =
        t >= RUN_MS ? ANALYSED_END : Math.round((1 - (1 - progress) ** 2.4) * ANALYSED_END);
      const wins = SNAPS.reduce((count, snap) => (t >= snap ? count + 1 : count), 0);
      const elapsed = t >= RUN_MS ? 4.2 : (runT / RUN_MS) * 4.2;
      const timeLabel = elapsed.toLocaleString("pt-BR", {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      });
      if (analysed !== lastAnalysed || wins !== lastWins || timeLabel !== lastTime) {
        if (summaryRef.current) {
          summaryRef.current.textContent = `${numberFormat.format(analysed)} anúncios analisados · ${wins} escaladas · em ${timeLabel}s`;
        }
        paintReels(analysedRef.current, analysed, 5);
        paintReels(winsRef.current, wins, 1);
        const [whole = "0", frac = "0"] = timeLabel.split(",");
        paintReels(timeWholeRef.current, Number(whole), 1);
        paintReels(timeFracRef.current, Number(frac), 1);
        lastAnalysed = analysed;
        lastWins = wins;
        lastTime = timeLabel;
      }
      const scan = `${String(Math.max(wins, 1)).padStart(2, "0")}/${String(SNAPS.length).padStart(2, "0")}`;
      if (scan !== lastScan && scanRef.current) {
        scanRef.current.textContent = `SCAN ${scan}`;
        lastScan = scan;
      }
      if (el) {
        const prevWins = Number(el.dataset["found"] ?? "0");
        if (prevWins !== wins) el.dataset["found"] = String(wins);
        if (wins !== prevWins) {
          if (wins === 0) {
            commitFloats([]);
            nicheRef.current = null;
          } else if (wins > prevWins) {
            const slot = (wins - 1) % SLOT_COUNT;
            const lockIndex = wins - 1;
            const outgoing = floatsRef.current.find(
              (card) => card.slot === slot && card.phase === "in",
            );
            if (outgoing) {
              commitFloats(
                floatsRef.current.map((card) =>
                  card.id === outgoing.id ? { ...card, phase: "out" } : card,
                ),
              );
              const drop = window.setTimeout(() => {
                commitFloats(floatsRef.current.filter((card) => card.id !== outgoing.id));
              }, EXIT_MS);
              timersRef.current.push(drop);
            }
            const enter = window.setTimeout(() => {
              const visible = floatsRef.current
                .filter((card) => card.phase !== "out")
                .map((card) => card.image);
              const picked = nextDemoCreative(
                deckRef.current,
                cursorRef.current,
                visible,
                nicheRef.current,
                isCreativeDecoded,
              );
              if (!picked) return;
              cursorRef.current = picked.cursor;
              if (cursorRef.current >= deckRef.current.length) {
                deckRef.current = shuffleCreatives(DEMO_CREATIVES);
                cursorRef.current = 0;
              }
              nicheRef.current = picked.creative.niche;
              commitFloats([
                ...floatsRef.current.filter((card) => card.phase !== "out" || card.slot !== slot),
                {
                  id: `${cycle}-${wins}`,
                  image: picked.creative.image,
                  niche: picked.creative.niche,
                  tier: picked.creative.tier,
                  slot,
                  lock: lockIndex,
                  phase: "in",
                },
              ]);
            }, ENTER_DELAY_MS);
            timersRef.current.push(enter);
          }
        }
        if (t >= LOOP_FADE_AT && floatsRef.current.some((card) => card.phase === "in")) {
          commitFloats(floatsRef.current.map((card) => ({ ...card, phase: "loop" })));
        }
        if (now - lastPaint > 180 || wins !== prevWins) {
          lastPaint = now;
          const tray = el.querySelector<HTMLElement>(".tray-row");
          if (tray)
            tray.dataset["overflow"] = tray.scrollWidth > tray.clientWidth + 1 ? "true" : "false";
          const chips = el.querySelectorAll<HTMLElement>(".chip");
          chips.forEach((chip, index) => {
            chip.classList.toggle("chip-stale", wins > 3 && index < wins - 3);
          });
          const frameBox = el.getBoundingClientRect();
          el.parentElement?.querySelectorAll<HTMLElement>(".agent.lead").forEach((agent) => {
            const box = agent.getBoundingClientRect();
            agent.classList.toggle("tag-left", box.left > frameBox.left + frameBox.width / 2);
          });
        }
        let lock = "";
        for (let index = SNAPS.length - 1; index >= 0; index -= 1) {
          const snap = SNAPS[index] ?? 0;
          if (t >= snap && t < snap + LOCK_MS) {
            lock = String(index);
            break;
          }
        }
        if (lock !== lastLock) {
          el.dataset["lock"] = lock;
          lastLock = lock;
        }
        if (wins === 0) {
          el.classList.remove("win-hit-a", "win-hit-b");
        } else if (wins !== prevWins) {
          el.classList.toggle("win-hit-a", wins % 2 === 1);
          el.classList.toggle("win-hit-b", wins % 2 === 0);
        }
      }
      raf = requestAnimationFrame(stepFrame);
    };

    raf = requestAnimationFrame(stepFrame);
    return () => cancelAnimationFrame(raf);
  }, [live]);

  return (
    <div
      className="demo-live"
      data-armed={armed ? "true" : "false"}
      data-live={live ? "true" : "false"}
    >
      <div className="frame-glow" aria-hidden="true" />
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
        <div className="hud">
          <span className="sr-only" ref={summaryRef}>
            12.480 anúncios analisados · 8 escaladas · em 4,2s
          </span>
          <Reels digits="12480" reelRef={analysedRef} dotAfter={1} />
          <span aria-hidden="true"> anúncios analisados</span>
          <span className="hud-sep" aria-hidden="true">
            {" "}
            ·{" "}
          </span>
          <span className="hud-wins">
            <Reels digits="8" reelRef={winsRef} />
            <span aria-hidden="true"> escaladas</span>
          </span>
          <span className="hud-sep" aria-hidden="true">
            {" · em "}
          </span>
          <span className="hud-time" aria-hidden="true">
            <Reels digits="4" reelRef={timeWholeRef} />
            {","}
            <Reels digits="2" reelRef={timeFracRef} />
            {"s"}
          </span>
        </div>
        <div className="hud-frame" aria-hidden="true">
          <span className="hud-micro hud-micro-tl" ref={scanRef}>
            SCAN 01/08
          </span>
        </div>
        <div className="library-stage">
          <div className="library-scroll">
            <Shot kind="desk" />
            <Shot kind="mobile" />
            <div className="veil" />
          </div>
          <div className="streak" />
          <div className="scanline" aria-hidden="true">
            <div className="scanline-mover">
              <div className="scanline-beam">
                <span className="scanline-trail" />
                <span className="scanline-core" />
              </div>
            </div>
          </div>
          <span className="tick tick-a">analisado</span>
          <span className="tick tick-b">analisado</span>
          <span className="tick tick-c">analisado</span>
          {CHIPS.map((chip, index) => (
            <div
              key={chip.name}
              className={`lock lock-${index} slot-${index % 3}`}
              style={{ color: chip.color, "--badge": chip.color } as CSSProperties}
            >
              <span className="reticle" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
              </span>
              <span className="shockwave" aria-hidden="true" />
              <span className="ring" />
              <span className="capture-burst">{CAPTURES[index] ?? ""}</span>
              <span className="library-badge">Scaled · {chip.n} ads</span>
            </div>
          ))}
          <div className="tray">
            <span className="tray-label">Ofertas encontradas</span>
            <div className="tray-row">
              {CHIPS.map((chip) => (
                <span
                  key={chip.name}
                  className="chip"
                  style={{ "--c": chip.color } as CSSProperties}
                >
                  {chip.name} · {chip.n}
                </span>
              ))}
            </div>
          </div>
          <div className="library-bar" aria-hidden="true">
            <span className="library-thumb" />
          </div>
        </div>
        <div className="library-reset" aria-hidden="true" />
      </figure>
      <div className="float-stage" ref={stageRef} aria-hidden="true">
        {floats.map((card) => (
          <figure
            key={card.id}
            data-float={card.id}
            className={`float-card float-slot-${card.slot} is-${card.phase}`}
            style={{ "--slot": card.slot } as CSSProperties}
          >
            <div className="float-card-inner">
              <img
                src={cardCreativeSrc(card.image)}
                alt=""
                width={384}
                height={512}
                loading="eager"
                decoding="async"
              />
              <span className={`float-tier${card.tier === "HOT" ? " is-hot" : " is-scale"}`}>
                {card.tier}
              </span>
              <figcaption>{card.niche}</figcaption>
            </div>
          </figure>
        ))}
      </div>
      <div className="agent-field" aria-hidden="true">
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
      </div>
    </div>
  );
});
