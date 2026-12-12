CREATE TABLE public.runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_date date UNIQUE NOT NULL,
  niches text[] NOT NULL,
  advertisers_analyzed int,
  unique_ads int,
  offers_count int,
  days_collected int,
  total_active_ads int,
  niche_counts jsonb,
  notes text,
  created_at timestamptz DEFAULT now()
);
CREATE TABLE public.niches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  slug text UNIQUE NOT NULL,
  sort int DEFAULT 0
);
CREATE TABLE public.offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id uuid NOT NULL REFERENCES public.runs(id) ON DELETE CASCADE,
  rank int NOT NULL, score numeric, niche text NOT NULL, advertiser text NOT NULL, product text,
  active_ads int, earliest_start date, months_running int, days_seen int, days_total int,
  price text,
  price_status text NOT NULL CHECK (price_status IN ('verified_checkout','verified_visible_text','unverified','none')),
  checkout_platform text, checkout_raw text, funnel text, ad_library_url text, landing_url text,
  checkout_url text, example_ad_url text, page_id text, hook text, face_dependent text,
  is_public_sample boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now()
);
CREATE INDEX offers_run_id_rank_idx ON public.offers (run_id, rank);
GRANT SELECT ON public.runs, public.niches, public.offers TO anon, authenticated;
GRANT ALL ON public.runs, public.niches, public.offers TO service_role;
ALTER TABLE public.runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.niches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read runs" ON public.runs FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Anyone can read niches" ON public.niches FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Signed-in users can read all offers" ON public.offers FOR SELECT TO authenticated USING (true);
CREATE POLICY "Visitors can read public sample offers" ON public.offers FOR SELECT TO anon USING (is_public_sample = true);
INSERT INTO public.niches (name, slug, sort) VALUES ('Culinária para vender','culinaria-para-vender',1),('Beleza','beleza',2),('Artesanato','artesanato',3);