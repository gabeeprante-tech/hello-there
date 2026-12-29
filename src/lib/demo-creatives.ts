export type DemoCreative = {
  image: string;
  niche: string;
  tier: "HOT" | "ESCALANDO";
};

export const DEMO_CREATIVES: readonly DemoCreative[] = [
  { image: "/feed-preview/ugc-emagrecimento.webp", niche: "Emagrecimento", tier: "HOT" },
  { image: "/feed-preview/ugc-pets.webp", niche: "Pets", tier: "ESCALANDO" },
  { image: "/feed-preview/ugc-financas.webp", niche: "Finanças", tier: "HOT" },
  { image: "/feed-preview/ugc-beleza.webp", niche: "Skincare", tier: "ESCALANDO" },
  { image: "/feed-preview/ugc-doces.webp", niche: "Doces", tier: "HOT" },
  { image: "/feed-preview/ugc-ingles.webp", niche: "Inglês", tier: "ESCALANDO" },
  { image: "/feed-preview/ugc-maternidade.webp", niche: "Maternidade", tier: "HOT" },
  { image: "/feed-preview/ugc-fitness.webp", niche: "Fitness", tier: "ESCALANDO" },
  { image: "/feed-preview/bento-renda-extra-ia.webp", niche: "Renda extra", tier: "HOT" },
  { image: "/feed-preview/bento-croche-artesanal.webp", niche: "Artesanato", tier: "ESCALANDO" },
];

export function shuffleCreatives(
  pool: readonly DemoCreative[],
  random: () => number = Math.random,
): DemoCreative[] {
  const next = [...pool];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    const current = next[index];
    const other = next[swap];
    if (!current || !other) continue;
    next[index] = other;
    next[swap] = current;
  }
  return next;
}

/** Picks the next creative that is not already on screen and not the previous niche. */
export function nextDemoCreative(
  deck: readonly DemoCreative[],
  cursor: number,
  visibleImages: readonly string[],
  previousNiche: string | null,
): { creative: DemoCreative; cursor: number } {
  const visible = new Set(visibleImages);
  for (let step = 0; step < deck.length; step += 1) {
    const index = (cursor + step) % deck.length;
    const creative = deck[index];
    if (!creative) continue;
    if (visible.has(creative.image)) continue;
    if (previousNiche && creative.niche === previousNiche) continue;
    return { creative, cursor: index + 1 };
  }
  const fallback = deck[cursor % deck.length] ?? DEMO_CREATIVES[0]!;
  return { creative: fallback, cursor: cursor + 1 };
}
