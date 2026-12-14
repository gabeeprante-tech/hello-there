/**
 * Real Meta Ads Library capture, 14 Dec 2026.
 * https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=US&q=online%20course&search_type=keyword_unordered&media_type=all
 * Names, avatars and faces in the creative are pixelated. Highlight boxes match the six cards in that frame.
 */
import type { CSSProperties } from "react";

const WINS = [
  { l: "2.78%", t: "22.99%", w: "30.93%", h: "34.95%", label: "Scaled · 47 ads", cursor: "c1" },
  { l: "34.54%", t: "61.26%", w: "30.93%", h: "31.03%", label: "Scaled · 32 ads", cursor: "c2" },
  { l: "66.3%", t: "61.26%", w: "30.93%", h: "37.04%", label: "Scaled · 61 ads", cursor: "c3" },
] as const;

function Cursor({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" aria-hidden="true">
      <path
        fill="#5B8CFF"
        d="M2.2 1.4 2.4 12.2 5.8 9.2 8.4 14.2 10.2 13.3 7.6 8.4 12.2 8.1 2.2 1.4Z"
      />
    </svg>
  );
}

export function AdsLibraryDemo({ query }: { query: string }) {
  return (
    <figure className="library-shot mt-10 md:mt-14">
      <figcaption className="sr-only">
        Biblioteca de Anúncios da Meta, busca “{query}”. Cursores marcam anúncios escalados. Nomes e
        rostos estão ocultos.
      </figcaption>
      <picture>
        <source
          media="(max-width: 767px)"
          srcSet="/demo/ads-library-mobile.webp"
          type="image/webp"
        />
        <source media="(max-width: 767px)" srcSet="/demo/ads-library-mobile.jpg" />
        <source srcSet="/demo/ads-library.webp" type="image/webp" />
        <img
          src="/demo/ads-library.jpg"
          alt="Biblioteca de Anúncios da Meta com anúncios ativos. Nomes e rostos estão ocultos."
          width={1440}
          height={1631}
        />
      </picture>
      {WINS.map((win) => (
        <div
          key={win.label}
          className="library-hl"
          style={{ "--l": win.l, "--t": win.t, "--w": win.w, "--h": win.h } as CSSProperties}
        >
          <span className="library-badge">{win.label}</span>
        </div>
      ))}
      <Cursor className="mine-cursor c1" />
      <Cursor className="mine-cursor c2" />
      <Cursor className="mine-cursor c3" />
    </figure>
  );
}
