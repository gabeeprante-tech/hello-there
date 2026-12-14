import { useEffect, useRef, useState, type CSSProperties } from "react";

/**
 * Real Meta Ads Library capture, 14 Dec 2026, country US, query "online course".
 * Three rows. Names, avatars and faces are softly blurred. The frame is fixed;
 * the sheet inside it scrolls.
 */
const WINS = [
  {
    id: "c0",
    label: "Scaled · 47 ads",
    color: "#E8B15A",
    l: "2.78%",
    t: "14.52%",
    w: "30.93%",
    h: "25.62%",
    ml: "5.73%",
    mt: "0.84%",
    mw: "91.07%",
    mh: "29.91%",
  },
  {
    id: "c1",
    label: "Scaled · 32 ads",
    color: "#3DDC97",
    l: "34.54%",
    t: "14.52%",
    w: "30.93%",
    h: "23.55%",
    desk: true,
  },
  {
    id: "c2",
    label: "Scaled · 61 ads",
    color: "#A78BFA",
    l: "66.3%",
    t: "14.52%",
    w: "30.93%",
    h: "26.97%",
    desk: true,
  },
  {
    id: "c3",
    label: "Scaled · 28 ads",
    color: "#F472B6",
    l: "2.78%",
    t: "42.57%",
    w: "30.93%",
    h: "23.91%",
    ml: "5.73%",
    mt: "33.58%",
    mw: "91.07%",
    mh: "27.92%",
  },
  {
    id: "c4",
    label: "Scaled · 54 ads",
    color: "#22D3EE",
    l: "2.78%",
    t: "70.79%",
    w: "30.93%",
    h: "27.96%",
    ml: "5.73%",
    mt: "66.53%",
    mw: "91.07%",
    mh: "32.64%",
  },
] as const;

const DIMS = [
  { l: "34.54%", t: "42.57%", w: "30.93%", h: "22.75%" },
  { l: "66.3%", t: "42.57%", w: "30.93%", h: "27.15%" },
  { l: "34.54%", t: "70.79%", w: "30.93%", h: "24.63%" },
  { l: "66.3%", t: "70.79%", w: "30.93%", h: "23.37%" },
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
        Biblioteca de Anúncios da Meta, busca “{query}”. A página rola dentro da janela enquanto os
        agentes marcam ofertas escaladas. Nomes e rostos estão ocultos.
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
        <div className="library-scroll">
          <picture className="shot shot-desk">
            <source srcSet="/demo/ads-library.webp" type="image/webp" />
            <img
              src="/demo/ads-library.jpg"
              alt="Biblioteca de Anúncios da Meta com três fileiras de anúncios ativos. Nomes e rostos estão ocultos."
              width={1440}
              height={2225}
            />
          </picture>
          <picture className="shot shot-mobile">
            <source srcSet="/demo/ads-library-mobile.webp" type="image/webp" />
            <img src="/demo/ads-library-mobile.jpg" alt="" width={489} height={1906} />
          </picture>
          {DIMS.map((dim) => (
            <div
              key={`${dim.t}-${dim.l}`}
              className="dim desk-only"
              style={{ "--l": dim.l, "--t": dim.t, "--w": dim.w, "--h": dim.h } as CSSProperties}
            />
          ))}
          {WINS.map((win) => (
            <div
              key={win.id}
              className={"desk" in win ? `win win-${win.id} desk-only` : `win win-${win.id}`}
              style={
                {
                  "--c": win.color,
                  "--l": win.l,
                  "--t": win.t,
                  "--w": win.w,
                  "--h": win.h,
                  "--ml": "ml" in win ? win.ml : win.l,
                  "--mt": "mt" in win ? win.mt : win.t,
                  "--mw": "mw" in win ? win.mw : win.w,
                  "--mh": "mh" in win ? win.mh : win.h,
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
        <div className="library-bar" aria-hidden="true">
          <span className="library-thumb" />
        </div>
      </div>
    </figure>
  );
}
