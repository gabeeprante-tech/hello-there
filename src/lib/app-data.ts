import { supabase } from "@/integrations/supabase/client";
import { toNicheCounts, type Offer, type RunSummary } from "@/lib/offers";

/** Latest run plus its offers. RLS decides the rows: anon sees samples, a session sees all. */
export async function loadAppData(): Promise<{ run: RunSummary | null; offers: Offer[] }> {
  const { data: run, error } = await supabase
    .from("runs")
    .select(
      "id, run_date, niches, advertisers_analyzed, offers_count, days_collected, total_active_ads, niche_counts",
    )
    .order("run_date", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!run) return { run: null, offers: [] };

  const { data: offers, error: offersError } = await supabase
    .from("offers")
    .select("*")
    .eq("run_id", run.id)
    .order("rank", { ascending: true });
  if (offersError) throw new Error(offersError.message);

  return {
    run: { ...run, niche_counts: toNicheCounts(run.niche_counts) },
    offers: offers ?? [],
  };
}
