-- A bounded, public-only inventory; caller RLS applies, never a service-role view.
-- Polling timestamps are deliberately not advertised as sitemap content lastmod.
create function public.public_seo_inventory()
returns jsonb language sql stable security invoker set search_path='' as $$
 with fixtures as materialized (
  select id,league_id from public.events
  where visibility='public' and canonical_event_id is null and custom_league_id is null
    and status in('scheduled','live','postponed','cancelled')
    and starts_at>=now()-interval '3 hours' and starts_at<=now()+interval '180 days'
 ), routes as (
  select '/events/'||id::text as path,null::timestamptz as modified from fixtures
  union
  select '/leagues/'||l.id::text,null::timestamptz from public.leagues l
   where l.is_public and exists(select 1 from fixtures f where f.league_id=l.id)
  union
  select '/teams/'||c.id::text,null::timestamptz from public.competitors c
   where c.kind='team' and exists(select 1 from public.event_competitors ec join fixtures f on f.id=ec.event_id where ec.competitor_id=c.id)
  union
  select '/blog/'||b.slug,b.updated_at from public.blog_posts b
   where b.status='published' and b.published_at<=now() and b.slug ~ '^[a-z0-9-]+$'
 ) select coalesce(jsonb_agg(jsonb_build_object('path',path,'lastModified',modified) order by path),'[]'::jsonb) from routes;
$$;
revoke all on function public.public_seo_inventory() from public;
grant execute on function public.public_seo_inventory() to anon,authenticated,service_role;
