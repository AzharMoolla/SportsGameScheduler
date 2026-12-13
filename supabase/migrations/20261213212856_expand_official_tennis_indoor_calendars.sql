insert into public.leagues(sport_id,provider_key,provider_league_id,name,is_public)
select s.id,'official_calendar',v.external_id,v.name,true
from (values ('athletics','world-indoor-tour-2027','World Athletics Indoor Tour'),('tennis','wta-2027','WTA Tour')) v(sport_key,external_id,name)
join public.sports s on s.key=v.sport_key on conflict(provider_key,provider_league_id) do nothing;

insert into public.source_targets(source_provider_id,target_key,source_type,url,sport_key,league_id,expected_name,source_confidence,is_active,dry_run,priority,cadence_minutes,terms_note,metadata)
select p.id,v.target_key,'ics',v.url,v.sport_key,l.id,v.name,'official',true,false,v.priority,1440,
'Public factual calendar dates only, attributed to official sources; not individual match/session start times. No article text or imagery.',
jsonb_build_object('upstream_url',v.upstream,'date_only',true)
from (values
('official_wta_2027','https://silbosports.com/calendars/wta-2027.ics','tennis','wta-2027','WTA tournament dates 2027',22,'https://www.wtatennis.com/tournaments?status=all&year=2027'),
('official_world_indoor_2027','https://silbosports.com/calendars/world-athletics-indoor-2027.ics','athletics','world-indoor-tour-2027','World Athletics Indoor Tour dates',23,'https://worldathletics.org/competitions/world-athletics-indoor-tour')) v(target_key,url,sport_key,league_key,name,priority,upstream)
join public.source_providers p on p.provider_key='silbo_official_calendar_facts'
join public.leagues l on l.provider_key='official_calendar' and l.provider_league_id=v.league_key
on conflict(target_key) do nothing;

select cron.schedule('hydrate-official-date-calendars','31 5 * * *',$job$select private.enqueue_hydration('ics-feed-ingest','{"limit":4}'::jsonb);$job$);
