-- Public discovery only: existing RLS remains authoritative. No provider calls or fan data.
create extension if not exists unaccent with schema extensions;
create extension if not exists pg_trgm with schema extensions;

create function public.discord_search_normalize(value text) returns text
language sql immutable parallel safe security invoker set search_path='' as $$
 select trim(regexp_replace(lower(extensions.unaccent('extensions.unaccent'::regdictionary,coalesce(value,''))), '[^[:alnum:]]+', ' ', 'g'));
$$;
create function public.discord_search_matches(value text,query_text text) returns boolean
language sql immutable parallel safe security invoker set search_path='' as $$
 select public.discord_search_normalize(query_text)<>'' and (
   strpos(replace(public.discord_search_normalize(value),' ',''),replace(public.discord_search_normalize(query_text),' ',''))>0
   or not exists(select 1 from unnest(string_to_array(public.discord_search_normalize(query_text),' ')) word
     where strpos(public.discord_search_normalize(value),word)=0));
$$;
create index discord_competitor_search_trgm on public.competitors using gin
 (replace(public.discord_search_normalize(name),' ','') extensions.gin_trgm_ops);
create index discord_league_search_trgm on public.leagues using gin
 (replace(public.discord_search_normalize(name),' ','') extensions.gin_trgm_ops);

create function public.discord_search_choices(query_text text)
returns table(entity_kind text,entity_id uuid,name text,sport_key text,score real)
language sql stable security invoker set search_path='' set statement_timeout='1000ms' as $$
with q as materialized (
 select public.discord_search_normalize(query_text) term,
 replace(public.discord_search_normalize(query_text),' ','') compact
 where char_length(trim(query_text)) between 2 and 80
), available as materialized (
 select e.id,e.league_id,e.home_competitor_id,e.away_competitor_id from public.events e
 where e.visibility='public' and e.canonical_event_id is null
 and e.status not in('finished','cancelled','postponed')
 and e.starts_at>=case when e.starts_at_tbd then date_trunc('day',now()) else now() end
 and e.starts_at<now()+interval '180 days' and e.last_checked_at>=now()-interval '48 hours'
), participants as materialized (
 select home_competitor_id id from available union select away_competitor_id from available
 union select ec.competitor_id from public.event_competitors ec join available a on a.id=ec.event_id
), candidates as (
 select 'team'::text entity_kind,c.id,c.name,c.sport_id from public.competitors c cross join q
 where q.compact<>'' and (public.discord_search_matches(c.name,q.term)
 or replace(public.discord_search_normalize(c.name),' ','') operator(extensions.%) q.compact)
 and c.id in(select id from participants)
 union all
 select 'league',l.id,l.name,l.sport_id from public.leagues l cross join q
 where q.compact<>'' and (public.discord_search_matches(l.name,q.term)
 or replace(public.discord_search_normalize(l.name),' ','') operator(extensions.%) q.compact)
 and l.id in(select league_id from available)
)
select c.entity_kind,c.id,c.name,s.key,
 (case when replace(public.discord_search_normalize(c.name),' ','')=q.compact then 4
 when public.discord_search_matches(c.name,q.term) then 2 else 0 end
 + extensions.similarity(replace(public.discord_search_normalize(c.name),' ',''),q.compact))::real score
from candidates c cross join q join public.sports s on s.id=c.sport_id
order by score desc,c.name,c.entity_kind,c.id limit 10;
$$;

create or replace function public.search_discord_schedule(query_text text)
returns table(event_id uuid,title text,starts_at timestamptz,starts_at_tbd boolean,sport_key text,league_name text)
language sql stable security invoker set search_path='' set statement_timeout='1200ms' as $$
with q as materialized (
 select trim(query_text) raw,case when trim(query_text)~*'^(team|league):[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
 then split_part(trim(query_text),':',2)::uuid end chosen
 where char_length(trim(query_text)) between 2 and 80
 and (trim(query_text)!~*'^(team|league):' or trim(query_text)~*'^(team|league):[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')
), competitors_matching as materialized (
 select c.id from public.competitors c cross join q
 where case when q.chosen is not null then q.raw like 'team:%' and c.id=q.chosen
 else public.discord_search_matches(c.name,q.raw) end
), participant_events as materialized (
 select ec.event_id from public.event_competitors ec where ec.competitor_id in(select id from competitors_matching)
)
select e.id,e.title,e.starts_at,e.starts_at_tbd,s.key,l.name
from public.events e join public.sports s on s.id=e.sport_id left join public.leagues l on l.id=e.league_id cross join q
where e.visibility='public' and e.canonical_event_id is null
and e.status not in('finished','cancelled','postponed')
and e.starts_at>=case when e.starts_at_tbd then date_trunc('day',now()) else now() end
and e.starts_at<now()+interval '180 days' and e.last_checked_at>=now()-interval '48 hours'
and (case when q.chosen is not null then q.raw like 'league:%' and e.league_id=q.chosen
 else public.discord_search_matches(e.title,q.raw) or public.discord_search_matches(l.name,q.raw) end
 or e.home_competitor_id in(select id from competitors_matching)
 or e.away_competitor_id in(select id from competitors_matching)
 or e.id in(select event_id from participant_events))
order by e.starts_at,e.title,e.id limit 12;
$$;
revoke all on function public.discord_search_normalize(text),public.discord_search_matches(text,text),public.discord_search_choices(text) from public;
grant execute on function public.discord_search_normalize(text),public.discord_search_matches(text,text),public.discord_search_choices(text) to anon,authenticated,service_role;
