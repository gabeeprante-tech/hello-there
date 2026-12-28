export type ScaleTierId = "hot" | "escalando" | "tracao" | "inicio";

export type ScaleTier = {
  id: ScaleTierId;
  label: string;
};

export function getScaleTier(activeAds: number | null | undefined): ScaleTier | null {
  if (activeAds == null || !Number.isFinite(activeAds) || activeAds < 0) return null;
  if (activeAds >= 300) return { id: "hot", label: "HOT" };
  if (activeAds >= 100) return { id: "escalando", label: "ESCALANDO" };
  if (activeAds >= 30) return { id: "tracao", label: "TRAÇÃO" };
  return { id: "inicio", label: "INÍCIO" };
}

export function activeAdsLabel(activeAds: number): string {
  return activeAds === 1 ? "anúncio ativo" : "anúncios ativos";
}
