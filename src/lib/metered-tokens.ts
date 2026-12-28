export const TOKEN_BASE = 25;
export const TOKEN_PER_PAGE = 2;
export const TOKEN_PER_OFFER = 5;
export const MIN_SEARCH_CAP = 40;
export const MAX_SEARCH_CAP = 500;
export const DEFAULT_SEARCH_CAP = 100;

export const SEARCH_CAP_PRESETS = [
  { cap: 60, label: "Econômica · até 60" },
  { cap: 100, label: "Padrão · até 100" },
  { cap: 180, label: "Profunda · até 180" },
] as const;

export const METERED_FORMULA_LINE =
  "Consumo real: 25 base + 2/página + 5/oferta · sobras voltam pro saldo";

export const METERED_FORMULA_LONG =
  "25 base + 2 por página conferida + 5 por oferta validada · teto escolhível com devolução automática do que não usar";

/** Keeps a search cap inside the live 40–500 range. */
export function clampSearchCap(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_SEARCH_CAP;
  return Math.min(MAX_SEARCH_CAP, Math.max(MIN_SEARCH_CAP, Math.round(value)));
}

export function meteredCharge(pages: number, offers: number): number {
  const safePages = Number.isFinite(pages) ? Math.max(0, Math.floor(pages)) : 0;
  const safeOffers = Number.isFinite(offers) ? Math.max(0, Math.floor(offers)) : 0;
  return TOKEN_BASE + TOKEN_PER_PAGE * safePages + TOKEN_PER_OFFER * safeOffers;
}

export function cappedCharge(pages: number, offers: number, cap: number): number {
  return Math.min(clampSearchCap(cap), meteredCharge(pages, offers));
}

export function refundTokens(reserved: number, charged: number): number {
  const safeReserved = Number.isFinite(reserved) ? Math.max(0, Math.floor(reserved)) : 0;
  const safeCharged = Number.isFinite(charged) ? Math.max(0, Math.floor(charged)) : 0;
  return Math.max(0, safeReserved - safeCharged);
}

export function continueSearchCap(reserved: number): number {
  const base = Number.isFinite(reserved)
    ? Math.max(MIN_SEARCH_CAP, Math.round(reserved))
    : DEFAULT_SEARCH_CAP;
  return Math.min(MAX_SEARCH_CAP, base + 50);
}

export function receiptLabel(input: { used: number; refunded: number; offers: number }): string {
  const used = Math.max(0, Math.floor(input.used));
  const refunded = Math.max(0, Math.floor(input.refunded));
  const offers = Math.max(0, Math.floor(input.offers));
  if (used === 0) return "0 tokens cobrados · estorno integral";
  if (refunded === 0) return `${used} tokens usados · teto atingido`;
  const offerWord = offers === 1 ? "oferta" : "ofertas";
  return `${used} tokens usados · ${refunded} devolvidos · ${offers} ${offerWord}`;
}

export function isInsufficientTokens(message: string): boolean {
  const text = message.toLowerCase();
  return text.includes("insufficient_tokens") || text.includes("insufficient");
}
