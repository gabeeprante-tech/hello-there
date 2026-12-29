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

  return (
    <section
      className="landing-proof page-x"
      aria-label="Prova da coleta"
      aria-busy={proof === undefined}
    >
      <div className="mx-auto grid w-full max-w-[960px] gap-4 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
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
              {proof.niches7d > 0 && (
                <p className="mt-2 text-sm text-fg-secondary">
                  {formatInt(proof.niches7d)} nichos monitorados
                </p>
              )}
            </div>
            {proof.offer ? (
              <ProofOffer offer={proof.offer} />
            ) : (
              <div className="landing-proof-card" />
            )}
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
      <div className="min-w-0">
        <p className="type-eyebrow">{minedLabel(offer.seenAt)}</p>
        <p className="mt-2 truncate text-base font-medium text-fg">
          {offer.offerName ?? offer.niche}
        </p>
        {offer.niche && offer.offerName && (
          <p className="mt-1 truncate text-sm text-fg-secondary">{offer.niche}</p>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <ScaleTierBadge activeAds={offer.activeAds} />
          <span className="text-sm text-fg-secondary">
            {formatInt(offer.activeAds)} {activeAdsLabel(offer.activeAds)}
          </span>
        </div>
        <p className="mt-2 text-sm text-fg-muted">{[days, seen].filter(Boolean).join(" · ")}</p>
      </div>
    </article>
  );
}
