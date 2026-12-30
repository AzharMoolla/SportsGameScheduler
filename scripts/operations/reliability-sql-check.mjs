import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const seed=`
create schema private; create schema extensions;
create extension pgcrypto with schema extensions;
create role anon; create role authenticated; create role service_role;
create role silbo_backup_reader bypassrls;
grant usage on schema private to silbo_backup_reader;
create table public.events(id uuid primary key default extensions.gen_random_uuid(), provider_key text,
 provider_event_id text,visibility text default 'public',custom_league_id uuid,canonical_event_id uuid,
 status text,starts_at timestamptz,metadata jsonb default '{}',version int default 1,last_checked_at timestamptz,
 updated_at timestamptz,starts_at_tbd boolean,league_id uuid,home_competitor_id uuid,away_competitor_id uuid,
 title text,payload_hash text);
grant select, insert, update on public.events to service_role;
create table public.provider_event_sources(event_id uuid,provider_key text,external_id text,status text,
 starts_at timestamptz,last_seen_at timestamptz,raw_payload jsonb,metadata jsonb);
create table public.event_external_ids(event_id uuid,provider_key text,external_id text);
create table public.event_status_history(event_id uuid,old_status text,new_status text,
 old_starts_at timestamptz,new_starts_at timestamptz,source text);
create table public.competitors(
 id uuid primary key default extensions.gen_random_uuid(),
 sport_id uuid not null, league_id uuid, kind text not null, name text not null, logo_url text, country text,
 theme jsonb not null default '{}', provider_key text, provider_competitor_id text,
 unique (provider_key,provider_competitor_id));
grant select,insert,update on public.competitors to service_role;
create table public.recovery_alert_control(id boolean primary key,token_hash text,degraded boolean default false,
 last_sent_reason text,last_sent_at timestamptz,pending_reason text,pending_id uuid,claimed_at timestamptz);
insert into public.recovery_alert_control(id,token_hash)values(true,'testhash');
insert into public.events(provider_key,provider_event_id,status,starts_at,last_checked_at)
 values('apisports','baseball:42','live',now()-interval '8 days',now()-interval '7 days');
`
const checks=`
do $$declare c record; second_count int; ok boolean; a uuid; b uuid;
begin
 assert not has_function_privilege('anon','public.claim_event_reconciliations()','execute');
 assert not has_function_privilege('authenticated','public.finish_event_reconciliation(uuid,uuid,text,jsonb)','execute');
 assert not has_table_privilege('service_role','private.event_reconciliation_queue','select');
 assert has_table_privilege('silbo_backup_reader','private.event_reconciliation_queue','select');
 select * into c from public.claim_event_reconciliations(); assert c.event_id is not null;
 select count(*) into second_count from public.claim_event_reconciliations(); assert second_count=0;
 begin
  perform public.finish_event_reconciliation(c.event_id,c.lease,'confirmed','{"external_id":"baseball:wrong","status":"finished"}');
  raise exception 'Wrong identity was accepted';
 exception when raise_exception then assert sqlerrm='Unconfirmed result cannot close a fixture'; end;
 ok:=public.finish_event_reconciliation(c.event_id,c.lease,'provider_rejected',null); assert ok;
 assert (select status='live' and last_checked_at<now()-interval '6 days' and metadata->'reconciliation'->>'state'='unconfirmed' from public.events where id=c.event_id);
 assert (select next_attempt_at>now()+interval '6 days' from private.event_reconciliation_queue where event_id=c.event_id);
 update private.event_reconciliation_queue set next_attempt_at=now()-interval '1 minute';
 select * into c from public.claim_event_reconciliations();
 ok:=public.finish_event_reconciliation(c.event_id,c.lease,'confirmed',jsonb_build_object('external_id','baseball:42','status','finished','result',jsonb_build_object('home_score',8,'away_score',14)));
 assert ok;
 assert (select status='finished' and not metadata ? 'reconciliation' and version=2 from public.events where id=c.event_id);
 assert not public.finish_event_reconciliation(c.event_id,c.lease,'unconfirmed',null);
 assert not public.finish_event_reconciliation(c.event_id,null,'unconfirmed',null);
 a:=public.claim_recovery_alert('testhash','backup_stale'); assert a is not null;
 update public.recovery_alert_control set claimed_at=now()-interval '6 minutes';
 b:=public.claim_recovery_alert('testhash','backup_failed'); assert a=b;
 assert (select pending_reason='backup_stale' from public.recovery_alert_control);
 update public.recovery_alert_control set last_sent_reason='backup_stale',last_sent_at=now(),pending_id=null,pending_reason=null,claimed_at=null;
 assert public.claim_recovery_alert('testhash','backup_failed') is null;
 assert public.claim_recovery_alert('testhash','backup_stale') is null;
 a:=public.claim_recovery_alert('testhash','backup_recovered'); assert a is not null;
 update public.recovery_alert_control set degraded=false,last_sent_reason='backup_recovered',pending_id=null,pending_reason=null,claimed_at=null;
 assert public.claim_recovery_alert('testhash','backup_recovered') is null;
 assert public.claim_recovery_alert('wronghash','backup_stale') is null;
end $$;
`
const migrations=['20261221223000_reconcile_unresolved_provider_events.sql','20261221223500_group_recovery_alert_incidents.sql']
const readMigration = file => readFileSync(new URL('../../supabase/migrations/' + file, import.meta.url), 'utf8')
const backlogChecks = `
insert into public.events(provider_key,provider_event_id,status,starts_at)
 values ('apisports','baseball:43','scheduled',now()-interval '46 days'),
        ('apisports','baseball:44','scheduled',now()-interval '6 days'),
        ('apisports','baseball:45','scheduled',now()-interval '6 days'),
        ('apisports','baseball:46','live',now()-interval '46 days'),
        ('apisports','baseball:47','scheduled',now()+interval '1 day');
insert into private.event_reconciliation_queue(event_id,external_id,attempts,outcome)
 select id,provider_event_id,3,'unconfirmed' from public.events where provider_event_id in ('baseball:43','baseball:44','baseball:46','baseball:47');
do $$ declare ids text[]; begin
 select array_agg(x.external_id order by x.external_id) into ids from public.claim_event_reconciliations() x;
 assert ids=array['baseball:45','baseball:46'];
 assert (select count(*)=2 from private.event_reconciliation_queue where outcome='archived_unconfirmed');
 assert not exists(select 1 from private.event_reconciliation_queue where external_id='baseball:47');
end $$;
`
const retryAllocationChecks = `
insert into public.events(provider_key,provider_event_id,status,starts_at)
select 'apisports','basketball:'||n,'scheduled',now()-interval '4 days'
from generate_series(50,55) n;
insert into private.event_reconciliation_queue(event_id,external_id,attempts,outcome,next_attempt_at)
select id,provider_event_id,1,'unconfirmed',now()-interval '1 day'
from public.events where provider_event_id='basketball:55';
do $$ declare claimed_ids text[]; begin
  select array_agg(x.external_id) into claimed_ids from public.claim_event_reconciliations() x;
  assert cardinality(claimed_ids)=4 and 'basketball:55'=any(claimed_ids);
  assert not exists (select 1 from public.claim_event_reconciliations() x where x.external_id=any(claimed_ids));
end $$;
`
const competitorChecks = `
set local role service_role;
do $$ declare sport uuid := gen_random_uuid(); league uuid := gen_random_uuid(); original uuid; linked uuid; previous_tid tid;
begin
  assert not has_function_privilege('anon','public.sync_thesportsdb_competitors(uuid,uuid,boolean,jsonb)','execute');
  assert not has_function_privilege('authenticated','public.sync_thesportsdb_competitors(uuid,uuid,boolean,jsonb)','execute');
  select competitor_id into original from public.sync_thesportsdb_competitors(sport,league,true,
   '[{"id":"team-1","kind":"team","name":"Roster team","badge":"https://example.test/badge.png","country":"Canada"}]');
  assert original is not null;
  select ctid into previous_tid from public.competitors where id=original;
  select competitor_id into linked from public.sync_thesportsdb_competitors(sport,league,false,
   '[{"id":"team-1","kind":"team","name":"Fixture abbreviation"}]');
  assert linked=original;
  assert (select ctid=previous_tid and logo_url='https://example.test/badge.png' and country='Canada'
    and name='Roster team' from public.competitors where id=original);
  perform public.sync_thesportsdb_competitors(sport,league,true,
   '[{"id":"team-1","kind":"team","name":"Updated roster name","badge":null,"country":" "}]');
  assert (select logo_url='https://example.test/badge.png' and country='Canada' and name='Updated roster name'
    from public.competitors where id=original);
  select competitor_id into linked from public.sync_thesportsdb_competitors(sport,league,false,
   '[{"id":"team-2","kind":"team","name":"New fixture team"}]');
  assert linked is not null and linked<>original;
  perform public.sync_thesportsdb_competitors(sport,league,true,
   '[{"id":"team-2","kind":"team","name":"New fixture team","badge":"https://example.test/new.png","country":"Canada"}]');
  assert (select logo_url='https://example.test/new.png' and country='Canada' from public.competitors where id=linked);
end $$;
`
const resultObservationChecks = `
do $$ declare candidate uuid; official uuid; patch jsonb;
begin
  assert not has_function_privilege('anon','public.apply_apisports_result_observations(timestamptz,jsonb)','execute');
  assert not has_function_privilege('authenticated','public.apply_apisports_result_observations(timestamptz,jsonb)','execute');
  insert into public.events(provider_key,provider_event_id,status,last_checked_at,metadata)
  values ('thesportsdb','parallel-source','live',now()-interval '20 minutes',
    '{"venue_observation":"keep","reconciliation":{"state":"unconfirmed"}}') returning id into candidate;
  insert into public.events(provider_key,provider_event_id,status,last_checked_at,metadata)
  values ('apisports','hockey:verified','finished',now()-interval '20 minutes',
    '{"result_source_url":"https://example.test/official","result":{"home_score":5,"away_score":4,"source":"echl_official"}}') returning id into official;
  patch := jsonb_build_object('event_id',candidate,'status','finished',
    'result',jsonb_build_object('home_score',2,'away_score',1,'source','apisports'));
  assert public.apply_apisports_result_observations(null,jsonb_build_array(patch))=0;
  assert public.apply_apisports_result_observations(now()-interval '21 minutes',jsonb_build_array(patch))=0;
  assert public.apply_apisports_result_observations(now(),jsonb_build_array(patch,patch))=0;
  assert public.apply_apisports_result_observations(now(),jsonb_build_array(patch))=1;
  assert public.apply_apisports_result_observations(now(),jsonb_build_array(patch))=0;
  assert public.apply_apisports_result_observations(now()+interval '1 minute',
    jsonb_build_array(patch || '{"status":"live"}',patch || jsonb_build_object('event_id',official)))=0;
  assert (select version=2 and status='finished' and metadata->>'venue_observation'='keep'
    and not metadata ? 'reconciliation' and metadata #>> '{result,home_score}'='2'
    from public.events where id=candidate);
  assert (select version=1 and status='finished' and metadata #>> '{result,home_score}'='5'
    from public.events where id=official);
end $$;
`
const certifiedScheduleChecks = `
do $$ declare fixture uuid; cancellation uuid; league uuid := gen_random_uuid();
  home uuid := gen_random_uuid(); away uuid := gen_random_uuid(); observation jsonb;
begin
  insert into public.events(provider_key,provider_event_id,league_id,home_competitor_id,away_competitor_id,status,starts_at_tbd,metadata)
  values ('apisports','rugby:55',league,home,away,'scheduled',true,
    '{"starts_at_precision":"date","official_schedule_window":{"window_start_local_date":"2027-01-08","window_end_local_date":"2027-01-10","replacement_timezone":"Europe/Athens"}}')
  returning id into fixture;
  insert into public.event_external_ids values(fixture,'apisports','rugby:55');
  observation := jsonb_build_object('event_id',fixture,'provider_id','rugby:55','league_id',league,
    'home_id',home,'away_id',away,'status','scheduled');
  assert public.apply_apisports_fixture_time_observations('2026-12-28 00:00Z',
    jsonb_build_array(observation || '{"starts_at":"2027-01-07T18:00:00Z"}'))=0;
  assert public.apply_apisports_result_observations('2026-12-28 00:00Z',
    jsonb_build_array(observation || '{"status":"live"}'))=0;
  -- This UTC Thursday clock lands on Friday in the documented local window.
  assert public.apply_apisports_fixture_time_observations('2026-12-28 00:00Z',
    jsonb_build_array(observation || '{"starts_at":"2027-01-07T22:15:00Z"}'))=1;
  assert (select starts_at='2027-01-07T22:15:00Z' and not starts_at_tbd
    and not metadata ? 'official_schedule_window' and metadata->>'starts_at_precision'='exact'
    from public.events where id=fixture);
  insert into public.events(provider_key,provider_event_id,status,metadata)
  values ('apisports','hockey:77','cancelled','{"official_cancellation":{"source_url":"https://example.test/event"}}')
  returning id into cancellation;
  assert public.apply_apisports_result_observations('2026-12-28 00:00Z',
    jsonb_build_array(jsonb_build_object('event_id',cancellation,'status','scheduled')))=0;
end $$;
`

const postponedChecks = `
-- Hold prior test fixtures out of this shortlist.
update private.event_reconciliation_queue set next_attempt_at=now()+interval '1 day';
create table public.leagues (id uuid primary key,provider_key text, provider_league_id text);
do $$ declare c record; postponed uuid; legacy uuid; old uuid; recent uuid; untimed uuid;
  league uuid := gen_random_uuid(); home uuid := gen_random_uuid(); away uuid := gen_random_uuid();
  next_clock timestamptz := now()+interval '4 days'; clock_marker timestamptz := now()-interval '3 days';
begin
  insert into public.leagues values(league,'apisports','hockey:17');
  insert into public.competitors(id,sport_id,kind,name,provider_key,provider_competitor_id)
    values(home,gen_random_uuid(),'team','Home','apisports','hockey:1'),
          (away,gen_random_uuid(),'team','Away','apisports','hockey:2');
  insert into public.events(provider_key,provider_event_id,status,starts_at,last_checked_at)
    values ('apisports','hockey:150','scheduled',now()-interval '10 days',now()-interval '10 days')
    returning id into postponed;
  select * into c from public.claim_event_reconciliations() where event_id=postponed;
  assert c.event_id=postponed;
  assert public.finish_event_reconciliation(c.event_id,c.lease,'confirmed',
    '{"external_id":"hockey:150","status":"postponed"}');
  assert (select status='postponed' and version=2 from public.events where id=postponed);
  assert (select outcome='postponed' and next_attempt_at=now()+interval '7 days' and lease is null
    from private.event_reconciliation_queue where event_id=postponed);
  assert not exists(select 1 from public.claim_event_reconciliations() where event_id=postponed);

  insert into public.events(provider_key,provider_event_id,status,starts_at,last_checked_at,league_id,home_competitor_id,away_competitor_id)
    values ('apisports','hockey:151','postponed',now()-interval '20 days',now()-interval '9 days',league,home,away)
    returning id into legacy;
  insert into public.event_external_ids values(legacy,'apisports','hockey:151');
  insert into private.event_reconciliation_queue(event_id,external_id,outcome,last_attempt_at)
    values(legacy,'hockey:151','resolved',now()-interval '9 days');
  insert into public.events(provider_key,provider_event_id,status,starts_at,last_checked_at)
    values ('apisports','hockey:152','postponed',now()-interval '50 days',now()-interval '10 days')
    returning id into old;
  insert into private.event_reconciliation_queue(event_id,external_id,outcome,last_attempt_at)
    values(old,'hockey:152','postponed',now()-interval '9 days');
  insert into public.events(provider_key,provider_event_id,status,starts_at,last_checked_at)
    values ('apisports','hockey:153','postponed',now()-interval '3 days',now())
    returning id into recent;
  select * into c from public.claim_event_reconciliations() where event_id=legacy;
  assert c.event_id=legacy;
  assert (select outcome='archived_unconfirmed' from private.event_reconciliation_queue where event_id=old);
  assert (select outcome='postponed' and next_attempt_at=now()+interval '7 days'
    from private.event_reconciliation_queue where event_id=recent);
  assert public.finish_event_reconciliation(c.event_id,c.lease,'rescheduled',
    jsonb_build_object('external_id','hockey:151','status','scheduled','source_starts_at',next_clock,
      'provider_league_id','hockey:17','home_provider_id','hockey:1','away_provider_id','hockey:2'));
  assert (select status='scheduled' and starts_at=next_clock and version=2 from public.events where id=legacy);

  insert into public.events(provider_key,provider_event_id,status,starts_at,starts_at_tbd,metadata)
    values ('apisports','hockey:154','scheduled',clock_marker,true,'{"official_schedule_window":{"window_start_local_date":"2026-12-25","window_end_local_date":"2026-12-25","replacement_timezone":"UTC"}}')
    returning id into untimed;
  select * into c from public.claim_event_reconciliations() where event_id=untimed;
  assert c.event_id=untimed;
  assert public.finish_event_reconciliation(c.event_id,c.lease,'confirmed',
    jsonb_build_object('external_id','hockey:154','status','finished','source_starts_at',clock_marker,
      'result',jsonb_build_object('home_score',4,'away_score',3,'source','apisports')));
  assert (select status='scheduled' and starts_at_tbd and not metadata ? 'result' from public.events where id=untimed);
  assert (select outcome='unconfirmed' from private.event_reconciliation_queue where event_id=untimed);
end $$;
`
const enrollmentWindowChecks = `
update private.event_reconciliation_queue set next_attempt_at=now()+interval '1 day';
insert into public.events(provider_key,provider_event_id,status,starts_at,last_checked_at)
values
  ('apisports','basketball:190','scheduled',now()-interval '3 days',null),
  ('apisports','basketball:191','scheduled',now()-interval '3 days',null),
  ('apisports','basketball:192','scheduled',now()-interval '3 days',null),
  ('apisports','basketball:193','scheduled',now()-interval '35 days',null),
  ('apisports','basketball:194','postponed',now()-interval '40 days',now()-interval '8 days'),
  ('apisports','basketball:195','scheduled',now()-interval '45 days',null),
  ('apisports','basketball:196','scheduled',now()-interval '45 days 1 hour',null);
do $$ declare first_claims text[]; second_claims text[]; begin
  select array_agg(external_id order by external_id) into first_claims from public.claim_event_reconciliations();
  assert first_claims=array['basketball:190','basketball:191','basketball:192','basketball:194'];
  select array_agg(external_id order by external_id) into second_claims from public.claim_event_reconciliations();
  assert second_claims=array['basketball:193','basketball:195'];
  assert not exists(select 1 from private.event_reconciliation_queue where external_id='basketball:196');
end $$;
`
const archiveDeadlineChecks = `
update private.event_reconciliation_queue set next_attempt_at=now()+interval '1 day';
insert into public.events(provider_key,provider_event_id,status,starts_at)
values
  ('apisports','basketball:801','scheduled',now()-interval '3 days'),
  ('apisports','basketball:802','scheduled',now()-interval '3 days'),
  ('apisports','basketball:803','scheduled',now()-interval '3 days'),
  ('apisports','basketball:804','scheduled',now()-interval '4 days'),
  ('apisports','basketball:805','scheduled',now()-interval '44 days'),
  ('apisports','basketball:806','scheduled',now()-interval '43 days'),
  ('apisports','basketball:807','postponed',now()-interval '35 days');
insert into private.event_reconciliation_queue(event_id,external_id,attempts,outcome,next_attempt_at)
select id,provider_event_id,1,'postponed',now()-interval '1 day'
from public.events where provider_event_id='basketball:807';
do $$ declare ids text[]; begin
  select array_agg(x.external_id) into ids from public.claim_event_reconciliations() x;
  assert cardinality(ids)=4, 'Recovery call budget expanded';
  assert 'basketball:805'=any(ids), 'The oldest fixture nearing archive missed its first check';
  assert 'basketball:807'=any(ids), 'A normal postponed retry lost its slot';
  assert not ('basketball:806'=any(ids)), 'More than one fixture got deadline priority';
  assert (select count(*) from unnest(ids) as claim(id)
    where id in ('basketball:801','basketball:802','basketball:803','basketball:804'))=2;
  select array_agg(x.external_id) into ids from public.claim_event_reconciliations() x;
  assert 'basketball:806'=any(ids) and not ('basketball:805'=any(ids)),
    'Next fixture nearing archive should be claimed without crossing an active lease';
end $$;
`
const icsLookupChecks = `
grant select on public.event_external_ids to service_role;
insert into public.events(id,provider_key,provider_event_id,title,payload_hash) values
  ('01200000-0000-0000-0000-000000000001','ics_feed','fixture:one','Original','first'),
  ('01200000-0000-0000-0000-000000000002','ics_feed','fixture:two','Linked','second'),
  ('01200000-0000-0000-0000-000000000003','other','fixture:missing','Other provider','third'),
  ('01200000-0000-0000-0000-000000000004','ics_feed','fixture:(with punctuation), yes','Legacy direct',null);
insert into public.event_external_ids(event_id,provider_key,external_id) values
  ('01200000-0000-0000-0000-000000000002','ics_feed','fixture:one'),
  ('01200000-0000-0000-0000-000000000002','other','fixture:missing');
do $$ begin
  assert not has_function_privilege('anon','public.lookup_ics_event_observations(text[])','execute');
  assert not has_function_privilege('authenticated','public.lookup_ics_event_observations(text[])','execute');
end $$;
set role service_role;
do $$ declare match_count int; winner text; begin
  select count(*),max(title) filter (where external_id='fixture:one') into match_count,winner
  from public.lookup_ics_event_observations(array['fixture:one','fixture:(with punctuation), yes','fixture:missing']);
  assert match_count=2 and winner='Linked';
  assert exists(select 1 from public.lookup_ics_event_observations(array['fixture:(with punctuation), yes'])
    where title='Legacy direct' and payload_hash is null and version=1);
end $$;
reset role;
`
const theSportsDbFixtureChecks = `
alter table public.events add column venue_id uuid, add column source_confidence text;
create table public.event_competitors (
  event_id uuid references public.events(id), competitor_id uuid references public.competitors(id),
  role text not null, position integer not null, unique (event_id, competitor_id)
);
create table public.event_bouts (
  event_id uuid references public.events(id), red_corner_competitor_id uuid references public.competitors(id),
  blue_corner_competitor_id uuid references public.competitors(id), bout_order integer,
  status text not null, metadata jsonb not null
);
grant select, insert, delete on public.event_competitors, public.event_bouts to service_role;
grant select, insert on public.event_status_history to service_role;
set role service_role;
do $$ declare fixture uuid; home uuid := gen_random_uuid(); away uuid := gen_random_uuid();
  sport uuid := gen_random_uuid(); incoming jsonb;
begin
  assert not has_function_privilege('anon','public.apply_thesportsdb_fixture_observation(uuid,integer,text,jsonb)','execute');
  assert not has_function_privilege('authenticated','public.apply_thesportsdb_fixture_observation(uuid,integer,text,jsonb)','execute');
  insert into public.competitors(id,sport_id,kind,name) values (home,sport,'team','Home'),(away,sport,'team','Away');
  insert into public.events(provider_key,provider_event_id,status,starts_at,starts_at_tbd,title,payload_hash)
    values ('thesportsdb','fixture-1','scheduled','2026-12-31T10:30Z',false,'Original','before') returning id into fixture;
  insert into public.event_competitors values (fixture,home,'home',1);
  incoming := jsonb_build_object(
    'provider_event_id','fixture-1','title','Changed','status','postponed',
    'starts_at','2026-12-31T10:30Z','starts_at_tbd',false,'checked_at',now(),
    'payload_hash','after','metadata','{}'::jsonb,'replace_participants',true,
    'home_id',home,'away_id',away
  );
  begin
    perform public.apply_thesportsdb_fixture_observation(fixture,1,'before',
      incoming || jsonb_build_object('away_id',gen_random_uuid()));
    raise exception 'Rejected participant must roll back the revision';
  exception when foreign_key_violation then null;
  end;
  assert (select title='Original' and version=1 and payload_hash='before' from public.events where id=fixture);
  assert not exists(select 1 from public.event_status_history where event_id=fixture);
  assert (select count(*)=1 from public.event_competitors where event_id=fixture and competitor_id=home);
  assert not public.apply_thesportsdb_fixture_observation(fixture,1,'wrong hash',incoming);
  assert not public.apply_thesportsdb_fixture_observation(fixture,1,'before',incoming || '{"provider_event_id":"wrong"}');
  assert public.apply_thesportsdb_fixture_observation(fixture,1,'before',incoming || '{"write_team_ids":true}');
  assert (select title='Changed' and version=2 and status='postponed' and away_competitor_id=away
    from public.events where id=fixture);
  assert (select count(*)=2 from public.event_competitors where event_id=fixture);
  assert not public.apply_thesportsdb_fixture_observation(fixture,1,'before',incoming);
  assert (select count(*)=1 from public.event_status_history where event_id=fixture and new_status='postponed');
  assert not public.apply_thesportsdb_fixture_observation(fixture,2,'after',
    incoming || jsonb_build_object('checked_at',now()-interval '1 second'));
  insert into public.event_bouts values (fixture,home,away,1,'scheduled','{"source":"reviewed-card"}');
  assert public.apply_thesportsdb_fixture_observation(fixture,2,'after',
    incoming || '{"title":"Reviewed card retained","payload_hash":"third","is_combat":true,"replace_participants":false}');
  assert (select count(*)=1 from public.event_bouts where event_id=fixture and metadata->>'source'='reviewed-card');
  assert (select count(*)=2 from public.event_competitors where event_id=fixture);
end $$;
reset role;
`

const theSportsDbInsertChecks = `
alter table public.events add column sport_id uuid, add column kind text, add column short_title text;
alter table public.events add unique (provider_key, provider_event_id);
set role service_role;
do $$ declare first_fixture uuid := gen_random_uuid(); second_fixture uuid := gen_random_uuid();
  home uuid := gen_random_uuid(); away uuid := gen_random_uuid(); sport uuid := gen_random_uuid();
  row_one jsonb; row_two jsonb;
begin
  assert not has_function_privilege('anon','public.insert_thesportsdb_fixture_batch(jsonb)','execute');
  assert not has_function_privilege('authenticated','public.insert_thesportsdb_fixture_batch(jsonb)','execute');
  insert into public.competitors(id,sport_id,kind,name) values (home,sport,'person','One'),(away,sport,'person','Two');
  row_one := jsonb_build_object('id',first_fixture,'sport_id',sport,'provider_event_id','insert-1',
    'kind','match','title','Fixture one','status','scheduled','starts_at_tbd',true,
    'home_competitor_id',home,'away_competitor_id',away,'metadata','{}'::jsonb,
    'last_checked_at',now(),'payload_hash','first','provider_key','other','visibility','private');
  row_two := row_one || jsonb_build_object('id',second_fixture,'provider_event_id','insert-2','kind','fight_card');
  begin
    perform public.insert_thesportsdb_fixture_batch(jsonb_build_array(row_one,
      row_two || jsonb_build_object('away_competitor_id',gen_random_uuid())));
    raise exception 'Rejected participant must roll back the entire insert batch';
  exception when foreign_key_violation then null;
  end;
  assert not exists (select 1 from public.events where id in (first_fixture,second_fixture));
  assert not exists (select 1 from public.event_competitors where event_id in (first_fixture,second_fixture));
  assert not exists (select 1 from public.event_bouts where event_id in (first_fixture,second_fixture));
  assert public.insert_thesportsdb_fixture_batch(jsonb_build_array(row_one,row_two))=2;
  assert (select count(*)=2 from public.events
    where provider_key='thesportsdb' and visibility='public' and id in (first_fixture,second_fixture));
  assert (select count(*)=2 from public.event_competitors where event_id=first_fixture and role in ('home','away'));
  assert (select count(*)=2 from public.event_competitors where event_id=second_fixture and role='participant');
  assert exists (select 1 from public.event_bouts where event_id=second_fixture
    and red_corner_competitor_id=home and blue_corner_competitor_id=away and metadata->>'source'='title_inference');
  begin
    perform public.insert_thesportsdb_fixture_batch(jsonb_build_array(row_one || jsonb_build_object('id',gen_random_uuid())));
    raise exception 'Duplicate provider identity must remain protected';
  exception when unique_violation then null;
  end;
  assert (select count(*)=1 from public.events where provider_key='thesportsdb' and provider_event_id='insert-1');
end $$;
reset role;
`
const sql = 'begin;\n' + seed + migrations.map(readMigration).join('\n') + checks +
  readMigration('20261226081652_bound_event_recovery_backlog.sql') + backlogChecks +
  readMigration('20261228033236_fair_event_reconciliation_retries.sql') + retryAllocationChecks +
  readMigration('20261226085355_preserve_thesportsdb_competitor_metadata.sql') +
  readMigration('20261227111200_apply_apisports_result_observations.sql') + competitorChecks +
  resultObservationChecks + '\nreset role;\n' +
  readMigration('20261228035617_preserve_certified_provider_fixture_observations.sql') +
  certifiedScheduleChecks + readMigration('20261228041831_recheck_postponed_provider_fixtures.sql') +
  postponedChecks + readMigration('20261228100605_include_older_unqueued_provider_fixtures.sql') +
  enrollmentWindowChecks + readMigration('20261228130520_prioritize_reconciliations_near_archive_deadline.sql') +
  readMigration('20261230145300_reserve_apisports_archive_deadline_claim.sql') +
  archiveDeadlineChecks + readMigration('20261228110637_batch_ics_event_lookups.sql') + icsLookupChecks +
  readMigration('20261228115712_apply_thesportsdb_fixture_observation.sql') + theSportsDbFixtureChecks +
  readMigration('20261228121411_insert_thesportsdb_fixture_batch.sql') + theSportsDbInsertChecks + '\nrollback;'
const container = process.argv[2] ?? 'silbo-ops-qa-20261221'
execFileSync('docker',['exec','-i',container,'psql','-U','postgres','-v','ON_ERROR_STOP=1'],{input:sql,stdio:['pipe','pipe','inherit']})
console.log('SQL recovery, alert deduplication, role gates, competitor metadata, official fixtures and atomic fixture writes passed')
