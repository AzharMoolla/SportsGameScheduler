-- Attributed factual dates only; no session times or participants are inferred.
insert into public.source_providers(provider_key,name,source_type,homepage_url,notes)
values('silbo_official_calendar_facts','Silbo official calendar date adapters','curated','https://silbosports.com/about','Bounded factual names, dates and locations from official published calendars. Original source attribution on each event. No article text or imagery.')
on conflict(provider_key) do update set notes=excluded.notes;
insert into public.leagues(sport_id,provider_key,provider_league_id,name,is_public)
select s.id,'official_calendar',v.external_id,v.name,true from (values ('athletics','diamond-league','Diamond League'),('tennis','australian-summer-2027','Australian summer tennis')) v(sport_key,external_id,name) join public.sports s on s.key=v.sport_key
on conflict(provider_key,provider_league_id) do nothing;
insert into public.source_targets(source_provider_id,target_key,source_type,url,sport_key,league_id,expected_name,source_confidence,is_active,dry_run,priority,cadence_minutes,terms_note,metadata)
select p.id,v.target_key,'ics',v.url,v.sport_key,l.id,v.name,'official',true,false,v.priority,1440,
'Public factual dates and locations with official attribution. All-day ranges only; not individual matches, heats or sessions. No source images or article text. Daily bounded refresh.',jsonb_build_object('upstream_url',v.upstream,'date_only',true,'coverage_scope',v.scope)
from (values
('official_diamond_league_2027','https://silbosports.com/calendars/diamond-league.ics','athletics','diamond-league','Diamond League dates',20,'https://www.diamondleague.com/calendar/','15 published 2027 meetings'),
('official_australian_summer_tennis_2027','https://silbosports.com/calendars/australian-tennis-2027.ics','tennis','australian-summer-2027','Australian summer tennis dates 2027',21,'https://ausopen.com/articles/news/australian-summer-tennis-calendar-locked-2027','Six Australian summer tournament ranges, including Australian Open opening week')) v(target_key,url,sport_key,league_key,name,priority,upstream,scope)
join public.source_providers p on p.provider_key='silbo_official_calendar_facts'
join public.leagues l on l.provider_key='official_calendar' and l.provider_league_id=v.league_key
on conflict(target_key) do nothing;
select cron.schedule('hydrate-official-date-calendars','31 5 * * *',$job$select private.enqueue_hydration('ics-feed-ingest','{"limit":2}'::jsonb);$job$);
