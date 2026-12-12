import { createClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";
import type { OfferCardData, RunSummary } from "@/lib/offers";

export type LandingData = { run: RunSummary | null; samples: OfferCardData[] };

function toCounts(value: unknown): Record<string, number> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const counts: Record<string, number> = {};
  for (const [name, count] of Object.entries(value)) {
    if (typeof count === "number" && Number.isFinite(count)) counts[name] = count;
  }
  return Object.keys(counts).length > 0 ? counts : null;
}

/** Signed-out read: the latest run and its public sample offers, as any visitor sees them. */
export async function fetchLandingData(): Promise<LandingData> {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  const supabase = createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      // Opaque sb_ keys are not JWTs: send only apikey, not the default bearer.
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });

  const { data: run, error: runError } = await supabase
    .from("runs")
    .select(
      "id, run_date, niches, advertisers_analyzed, offers_count, days_collected, total_active_ads, niche_counts",
    )
    .order("run_date", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (runError) throw new Error(`runs: ${runError.message}`);
  if (!run) return { run: null, samples: [] };

  const { data: samples, error: samplesError } = await supabase
    .from("offers")
    .select(
      "id, rank, niche, advertiser, product, active_ads, months_running, price, price_status, checkout_platform",
    )
    .eq("run_id", run.id)
    .eq("is_public_sample", true)
    .order("rank", { ascending: true })
    .limit(60);
  if (samplesError) throw new Error(`offers: ${samplesError.message}`);

  return {
    run: { ...run, niche_counts: toCounts(run.niche_counts) },
    samples: samples ?? [],
  };
}
