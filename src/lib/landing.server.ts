import { createClient } from "@supabase/supabase-js";

import { toNicheCounts, type OfferCardData, type RunSummary } from "@/lib/offers";

export type LandingData = { run: RunSummary | null; samples: OfferCardData[] };

function publicClient() {
  const url = process.env["SUPABASE_URL"] || process.env["VITE_SUPABASE_URL"];
  const key = process.env["SUPABASE_ANON_KEY"] || process.env["VITE_SUPABASE_ANON_KEY"];
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });
}

/**
 * The marketing page stays up even when the public catalog is empty.
 * Hot offers are authenticated, so a signed-out visit does not read them.
 */
export async function fetchLandingData(): Promise<LandingData> {
  const supabase = publicClient();
  if (!supabase) return { run: null, samples: [] };

  const { data: run, error: runError } = await supabase
    .from("runs")
    .select(
      "id, run_date, niches, advertisers_analyzed, offers_count, days_collected, total_active_ads, niche_counts",
    )
    .order("run_date", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (runError || !run) return { run: null, samples: [] };

  const { data: samples, error: samplesError } = await supabase
    .from("offers")
    .select(
      "id, rank, niche, advertiser, product, active_ads, months_running, price, price_status, checkout_platform",
    )
    .eq("run_id", run.id)
    .eq("is_public_sample", true)
    .order("rank", { ascending: true })
    .limit(60);
  if (samplesError) return { run: null, samples: [] };

  return {
    run: { ...run, niche_counts: toNicheCounts(run.niche_counts) },
    samples: (samples ?? []) as OfferCardData[],
  };
}
