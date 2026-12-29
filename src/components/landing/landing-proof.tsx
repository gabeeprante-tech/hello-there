import { EyeOff } from "lucide-react";
import { useEffect, useState } from "react";

import { ScaleTierBadge } from "@/components/app/scale-tier-badge";
import {
  fetchLandingProof,
  minedLabel,
  relativeSeenLabel,
  type LandingProof,
} from "@/lib/landing-proof";
import { formatInt } from "@/lib/offers";
import { activeAdsLabel } from "@/lib/scale-tier";

export function LandingProofBlock() {
  const [proof, setProof] = useState<LandingProof | null | undefined>(undefined);

  useEffect(() => {
    let alive = true;
    void fetchLandingProof()
      .then((next) => {
        if (alive) setProof(next);
      })
      .catch(() => {
        if (alive) setProof(null);
      });
    return () => {
      alive = false;
    };
  }, []);

  if (proof === null) return null;

  const offer = proof?.offer ?? null;

  return (
    <section
      className="landing-proof page-x"
      aria-label="Prova da coleta"
      aria-busy={proof === undefined}
    >
      <div
        className={
          offer || proof === undefined
            ? "mx-auto grid w-full max-w-[960px] gap-4 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]"
            : "mx-auto grid w-full max-w-[640px] gap-4"
        }
      >
        {proof === undefined ? (
          <>
            <div className="landing-proof-card landing-proof-skeleton" />
            <div className="landing-proof-card landing-proof-skeleton" />
          </>
        ) : (
          <>
            <div className="landing-proof-card">
              <p className="type-eyebrow">Catálogo ao vivo</p>
              <p className="mt-3 text-2xl font-semibold tracking-tight text-fg md:text-3xl">
                {formatInt(proof.offers7d)} ofertas escaladas mapeadas nos últimos 7 dias
              </p>
            </div>
            {offer ? <ProofOffer offer={offer} /> : null}
          </>
        )}
      </div>
    </section>
  );
}

function ProofOffer({ offer }: { offer: NonNullable<LandingProof["offer"]> }) {
  const seen = relativeSeenLabel(offer.seenAt);
  const days =
    offer.daysRunning != null
      ? `${formatInt(offer.daysRunning)} ${offer.daysRunning === 1 ? "dia" : "dias"} no ar`
      : offer.monthsRunning != null
        ? `${formatInt(offer.monthsRunning)} ${offer.monthsRunning === 1 ? "mês" : "meses"} no ar`
        : null;

  return (
    <article className="landing-proof-card landing-proof-offer">
      <div className="landing-proof-thumb-wrap">
        {offer.thumbUrl ? (
          <img
            src={offer.thumbUrl}
            alt=""
            width={96}
            height={128}
            loading="lazy"
            decoding="async"
            className="landing-proof-thumb"
          />
        ) : (
          <div className="landing-proof-thumb landing-proof-thumb-empty" aria-hidden="true" />
        )}
        <span className="landing-proof-preview">
          <EyeOff aria-hidden="true" className="size-3" />
          prévia
        </span>
      </div>
      <div className="min-w-0">
        <p className="type-eyebrow">{minedLabel(offer.seenAt)}</p>
        <p className="mt-2 text-base font-medium text-fg">
          Oferta de {offer.niche} escalando agora
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <ScaleTierBadge activeAds={offer.activeAds} tier={offer.tier} />
          <span className="text-sm text-fg-secondary">
            {formatInt(offer.activeAds)} {activeAdsLabel(offer.activeAds)}
          </span>
        </div>
        <p className="mt-2 text-sm text-fg-muted">{[days, seen].filter(Boolean).join(" · ")}</p>
      </div>
    </article>
  );
}
