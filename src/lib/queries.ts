import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import { getLandingData } from "@/lib/landing.functions";

/** Public pages: latest run + public samples, read on the server as a signed-out visitor. */
export const landingQuery = queryOptions({
  queryKey: ["landing"],
  queryFn: () => getLandingData(),
  staleTime: 60_000,
});

/** Signed-in pages (browser only): the latest run, by max run_date. */
export const latestRunQuery = queryOptions({
  queryKey: ["latest-run"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("runs")
      .select(
        "id, run_date, niches, advertisers_analyzed, offers_count, days_collected, total_active_ads",
      )
      .order("run_date", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data;
  },
  staleTime: 60_000,
});

/** The signed-in user's e-mail, or null. Browser only; refreshed by the root auth listener. */
export const sessionQuery = queryOptions({
  queryKey: ["session"],
  queryFn: async () => {
    const { data } = await supabase.auth.getSession();
    return data.session?.user.email ?? null;
  },
  staleTime: 30_000,
});
