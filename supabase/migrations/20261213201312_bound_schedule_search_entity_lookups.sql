create or replace function public.search_public_schedule(query_text text)
returns table(event_id uuid,title text,starts_at timestamptz,starts_at_tbd boolean,sport_key text,league_name text)
language sql stable security invoker set search_path='' as $$
with competitors_matching as materialized (select c.id from public.competitors c where strpos(lower(c.name),lower(trim(query_text)))>0),
participant_events as materialized (select ec.event_id from public.event_competitors ec where ec.competitor_id in(select id from competitors_matching))
select e.id,e.title,e.starts_at,e.starts_at_tbd,s.key,l.name
from public.events e join public.sports s on s.id=e.sport_id left join public.leagues l on l.id=e.league_id
where char_length(trim(query_text)) between 2 and 80
and e.visibility='public' and e.canonical_event_id is null
and e.status not in('finished','cancelled','postponed')
and (e.starts_at>=case when e.starts_at_tbd then date_trunc('day',now()) else now() end
or (e.status='live' and e.starts_at>=now()-interval '6 hours'))
and (strpos(lower(e.title),lower(trim(query_text)))>0 or strpos(lower(coalesce(l.name,'')),lower(trim(query_text)))>0
or e.home_competitor_id in(select id from competitors_matching)
or e.away_competitor_id in(select id from competitors_matching)
or e.id in(select event_id from participant_events))
order by e.starts_at,e.title,e.id limit 12;
$$;
revoke all on function public.search_public_schedule(text) from public;
grant execute on function public.search_public_schedule(text) to anon,authenticated,service_role;
comment on function public.search_public_schedule(text) is 'Bounded literal team/player/league/event search over public upcoming canonical fixtures only.';
