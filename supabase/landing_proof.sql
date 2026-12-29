-- Apply this file on the Minely Supabase project before the landing proof block can appear.
-- Anonymous visitors cannot read public.hot_offers. This function returns only
-- aggregate counts and one catalog offer. It does not return who searched.

create or replace function public.landing_proof()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with recent as (
    select niche, active_ads, last_seen, updated_at
    from public.hot_offers
    where coalesce(last_seen, updated_at) >= now() - interval '7 days'
      and active_ads is not null
      and active_ads >= 30
  ),
  picked as (
    select
      niche,
      offer_name,
      active_ads,
      months_running,
      earliest_start,
      coalesce(last_seen, updated_at) as seen_at,
      case
        when creative_thumb_url ~ '^https?://' then creative_thumb_url
        else null
      end as creative_thumb_url
    from public.hot_offers
    where active_ads is not null
      and active_ads >= 30
      and coalesce(last_seen, updated_at) is not null
    order by coalesce(last_seen, updated_at) desc, active_ads desc
    limit 1
  )
  select jsonb_build_object(
    'offers_7d', (select count(*)::int from recent),
    'niches_7d', (
      select count(distinct niche)::int
      from recent
      where niche is not null and btrim(niche) <> ''
    ),
    'offer', (
      select jsonb_build_object(
        'niche', niche,
        'offer_name', offer_name,
        'active_ads', active_ads,
        'months_running', months_running,
        'days_running', case
          when earliest_start is null then null
          else greatest(0, floor(extract(epoch from (now() - earliest_start::timestamptz)) / 86400))::int
        end,
        'seen_at', seen_at,
        'creative_thumb_url', creative_thumb_url
      )
      from picked
    )
  );
$$;

revoke all on function public.landing_proof() from public;
grant execute on function public.landing_proof() to anon, authenticated;
