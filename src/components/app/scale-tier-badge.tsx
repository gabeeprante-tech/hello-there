import { Activity, Flame, TrendingUp } from "lucide-react";

import { getScaleTier, type ScaleTierId } from "@/lib/scale-tier";
import { cn } from "@/lib/utils";

const TIER_CLASS: Record<ScaleTierId, string> = {
  hot: "border-[#fb923c]/40 bg-[#fb923c]/12 text-[#fb923c]",
  escalando: "border-[#5b8cff]/40 bg-[#5b8cff]/12 text-[#9bb8ff]",
  tracao: "border-[#34d399]/35 bg-[#34d399]/10 text-[#34d399]",
  inicio: "border-white/10 bg-white/[0.03] text-fg-muted",
};

export function ScaleTierBadge({
  activeAds,
  tier: tierLabel,
}: {
  activeAds: number | null | undefined;
  tier?: "HOT" | "ESCALANDO";
}) {
  const tier =
    tierLabel === "HOT"
      ? { id: "hot" as const, label: "HOT" }
      : tierLabel === "ESCALANDO"
        ? { id: "escalando" as const, label: "ESCALANDO" }
        : getScaleTier(activeAds);
  if (!tier) return null;
  const Icon = tier.id === "hot" ? Flame : tier.id === "escalando" ? TrendingUp : Activity;
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1 rounded-full border px-2 text-[10px] font-semibold tracking-wide",
        TIER_CLASS[tier.id],
      )}
    >
      {tier.id !== "inicio" && <Icon aria-hidden="true" className="size-3" />}
      {tier.label}
    </span>
  );
}
