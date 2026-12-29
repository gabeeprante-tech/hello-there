export type DemoCreative = {
  image: string;
  niche: string;
  tier: "HOT" | "ESCALANDO";
};

const decodedCreatives = new Map<string, HTMLImageElement>();
let preloadStarted = false;

export function cardCreativeSrc(image: string): string {
  const file = image.split("/").pop() ?? image;
  return `/feed-preview/card-${file}`;
}

export function isCreativeDecoded(image: string): boolean {
  return decodedCreatives.has(cardCreativeSrc(image));
}

export async function decodeCreative(image: string): Promise<boolean> {
  const src = cardCreativeSrc(image);
  if (decodedCreatives.has(src)) return true;
  if (typeof Image === "undefined") return false;
  const img = new Image();
  img.decoding = "async";
  img.src = src;
  try {
    await img.decode();
  } catch {
    return false;
  }
  decodedCreatives.set(src, img);
  return true;
}

export function preloadDemoCreatives(): void {
  if (preloadStarted || typeof window === "undefined") return;
  preloadStarted = true;
  for (const creative of DEMO_CREATIVES) {
    void decodeCreative(creative.image);
  }
}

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
  ready?: (image: string) => boolean,
): { creative: DemoCreative; cursor: number } | null {
  const visible = new Set(visibleImages);
  for (let step = 0; step < deck.length; step += 1) {
    const index = (cursor + step) % deck.length;
    const creative = deck[index];
    if (!creative) continue;
    if (visible.has(creative.image)) continue;
    if (previousNiche && creative.niche === previousNiche) continue;
    if (ready && !ready(creative.image)) continue;
    return { creative, cursor: index + 1 };
  }
  if (ready) return null;
  const fallback = deck[cursor % deck.length] ?? DEMO_CREATIVES[0]!;
  return { creative: fallback, cursor: cursor + 1 };
}
