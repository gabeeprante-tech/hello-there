import { useEffect, useRef, useState, type CSSProperties } from "react";

/**
 * Real Meta Ads Library capture, 14 Dec 2026, country US, query "online course".
 * Names, avatars and faces are softly blurred. The frame is a fixed 16:10 window
 * on desktop and a single column of two cards on small screens.
 */
const WINS = [
  {
    id: "c0",
    label: "Scaled · 47 ads",
    color: "#E8B15A",
    l: "2.78%",
    t: "35.22%",
    w: "30.93%",
    h: "63.34%",
    ml: "5.06%",
    mt: "1.43%",
    mw: "93.88%",
    mh: "47.98%",
  },
  {
    id: "c1",
    label: "Scaled · 32 ads",
    color: "#3DDC97",
    l: "34.54%",
    t: "35.22%",
    w: "30.93%",
    h: "58.23%",
    ml: "5.06%",
    mt: "53.96%",
    mw: "93.88%",
    mh: "44.78%",
  },
  {
    id: "c2",
    label: "Scaled · 61 ads",
    color: "#A78BFA",
    l: "66.3%",
    t: "35.22%",
    w: "30.93%",
    h: "64.78%",
    ml: "0%",
    mt: "0%",
    mw: "0%",
    mh: "0%",
    desk: true,
  },
] as const;

const TOASTS = [
  "1 oferta escalada encontrada",
  "2 ofertas escaladas encontradas",
  "3 ofertas escaladas encontradas",
  "4 ofertas escaladas encontradas",
  "5 ofertas escaladas encontradas",
] as const;

function CursorPin({ name, color }: { name: string; color: string }) {
  return (
    <div className="pin" style={{ color }}>
      <span className="ripple" />
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path
          fill="currentColor"
          d="M1.4 1.1 1.6 12.4 5.2 9.2 7.9 14.4 9.8 13.5 7.1 8.3 12 8 1.4 1.1Z"
        />
      </svg>
      <span className="agent-tag">
        <i />
        {name}
      </span>
    </div>
  );
}

export function AdsLibraryDemo({ query }: { query: string }) {
  const frameRef = useRef<HTMLElement>(null);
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

  return (
    <figure
      ref={frameRef}
      className="library-frame"
      data-armed={armed ? "true" : "false"}
      data-live={live ? "true" : "false"}
    >
      <figcaption className="sr-only">
        Biblioteca de Anúncios da Meta, busca “{query}”. Vários agentes marcam os anúncios
        escalados. Nomes e rostos estão ocultos.
      </figcaption>
      <div className="library-chrome">
        <span className="library-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="library-url">facebook.com/ads/library</span>
      </div>
      <div className="library-toast" aria-hidden="true">
        {TOASTS.map((line, index) => (
          <span key={line} className={`toast-line t${index + 1}`}>
            {line}
          </span>
        ))}
      </div>
      <div className="library-stage">
        <picture className="shot shot-desk">
          <source srcSet="/demo/ads-library.webp" type="image/webp" />
          <img
            src="/demo/ads-library.jpg"
            alt="Biblioteca de Anúncios da Meta, com a busca e a primeira fileira de anúncios. Nomes e rostos estão ocultos."
            width={1440}
            height={900}
          />
        </picture>
        <picture className="shot shot-mobile">
          <source srcSet="/demo/ads-library-mobile.webp" type="image/webp" />
          <img src="/demo/ads-library-mobile.jpg" alt="" width={474} height={1188} />
        </picture>
        {WINS.map((win) => (
          <div
            key={win.id}
            className={win.id === "c2" ? "dim dim-c2 desk-only" : `dim dim-${win.id}`}
            style={
              {
                "--l": win.l,
                "--t": win.t,
                "--w": win.w,
                "--h": win.h,
                "--ml": win.ml,
                "--mt": win.mt,
                "--mw": win.mw,
                "--mh": win.mh,
              } as CSSProperties
            }
          />
        ))}
        {WINS.map((win) => (
          <div
            key={`${win.id}-win`}
            className={win.id === "c2" ? "win win-c2 desk-only" : `win win-${win.id}`}
            style={
              {
                "--c": win.color,
                "--l": win.l,
                "--t": win.t,
                "--w": win.w,
                "--h": win.h,
                "--ml": win.ml,
                "--mt": win.mt,
                "--mw": win.mw,
                "--mh": win.mh,
              } as CSSProperties
            }
          >
            <span className="ring" />
            <span className="library-badge">{win.label}</span>
          </div>
        ))}
        <div className="agent a1">
          <CursorPin name="Agente 1 · Saúde" color="#E8B15A" />
        </div>
        <div className="agent a2">
          <CursorPin name="Agente 2 · Beleza" color="#3DDC97" />
        </div>
        <div className="agent a3">
          <CursorPin name="Agente 3 · Finanças" color="#A78BFA" />
        </div>
        <div className="agent a4 desk-only">
          <CursorPin name="Agente 4 · Culinária" color="#F472B6" />
        </div>
        <div className="agent a5 desk-only">
          <CursorPin name="Agente 5 · Educação" color="#22D3EE" />
        </div>
      </div>
    </figure>
  );
}
