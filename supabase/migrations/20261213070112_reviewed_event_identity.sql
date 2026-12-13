-- Reviewed event identity. Alias rows and their provider IDs/history are retained.
alter table public.events add column canonical_event_id uuid references public.events(id) on delete restrict;
alter table public.events add constraint events_not_own_alias check(canonical_event_id is null or canonical_event_id<>id);
create index events_canonical_identity_idx on public.events(canonical_event_id) where canonical_event_id is not null;

create table private.event_identity_reviews (
  alias_event_id uuid primary key references public.events(id) on delete restrict,
  canonical_event_id uuid not null references public.events(id) on delete restrict,
  reviewed_at timestamptz not null default now(),
  evidence jsonb not null,
  original_alias jsonb not null,
  original_external_links jsonb not null,
  original_sources jsonb not null
);
alter table private.event_identity_reviews enable row level security;
revoke all on private.event_identity_reviews from public,anon,authenticated;
grant all on private.event_identity_reviews to service_role;

-- Alias creation is administrative; neither private schedules nor alias chains are allowed.
create function private.validate_event_identity() returns trigger language plpgsql set search_path='' as $$
begin
  if exists(select 1 from public.events a where a.canonical_event_id=new.id and
    (new.visibility<>'public' or new.custom_league_id is not null or new.canonical_event_id is not null or a.sport_id<>new.sport_id)) then
    raise exception 'A referenced canonical event must remain public and in the same sport';
  end if;
  if new.canonical_event_id is not null then
    if new.visibility<>'public' or new.custom_league_id is not null or not exists(
      select 1 from public.events c where c.id=new.canonical_event_id and c.visibility='public'
        and c.custom_league_id is null and c.canonical_event_id is null and c.sport_id=new.sport_id
    ) or exists(select 1 from public.events a where a.canonical_event_id=new.id) then
      raise exception 'Event aliases require a public canonical event of the same sport without chains';
    end if;
  end if;
  return new;
end $$;
revoke all on function private.validate_event_identity() from public,anon,authenticated;
create trigger validate_event_identity before insert or update of canonical_event_id,visibility,custom_league_id,sport_id on public.events
  for each row execute function private.validate_event_identity();

-- Old clients may still save an alias UUID. Lock the public row so a simultaneous
-- review cannot strand a newly inserted follow on the retired identity. RLS still
-- checks the owner on the actual user_follows/alert_preferences write.
create function private.normalize_event_follow() returns trigger language plpgsql security definer set search_path='' as $$
declare canonical uuid;
begin
  if new.target_type='event' then
    select coalesce(e.canonical_event_id,e.id) into canonical from public.events e where e.id=new.target_id and e.visibility='public' for key share;
    if canonical is not null then new.target_id:=canonical; end if;
  end if;
  return new;
end $$;
revoke all on function private.normalize_event_follow() from public,anon,authenticated;
create trigger normalize_event_follow before insert or update of target_type,target_id on public.user_follows
  for each row execute function private.normalize_event_follow();
create trigger normalize_event_alert before insert or update of target_type,target_id on public.alert_preferences
  for each row execute function private.normalize_event_follow();

create or replace function private.alert_matches(target_type text,target_id uuid,event_row public.events)
returns boolean language sql stable set search_path='' as $$
  select (event_row).canonical_event_id is null and case target_type
    when 'sport' then target_id=(event_row).sport_id
    when 'league' then target_id=(event_row).league_id
    when 'event' then target_id=(event_row).id
    when 'custom_league' then target_id=(event_row).custom_league_id
    when 'team' then exists(select 1 from public.event_competitors p join public.events e on e.id=p.event_id where coalesce(e.canonical_event_id,e.id)=(event_row).id and p.competitor_id=target_id)
    when 'competitor' then exists(select 1 from public.event_competitors p join public.events e on e.id=p.event_id where coalesce(e.canonical_event_id,e.id)=(event_row).id and p.competitor_id=target_id)
    when 'player' then exists(select 1 from public.event_competitors p join public.events e on e.id=p.event_id where coalesce(e.canonical_event_id,e.id)=(event_row).id and p.competitor_id=target_id)
    else false end;
$$;

create or replace function public.notification_delivery_allowed(recipient uuid,fixture uuid,delivery_channel text,delivery_kind text)
returns boolean language sql stable security definer set search_path='' as $$
  select private.has_fan_access(recipient)
    and exists(select 1 from public.events e where e.id=fixture and e.canonical_event_id is null)
    and public.notification_delivery_consent_allowed(recipient,fixture,delivery_channel,delivery_kind);
$$;
revoke all on function public.notification_delivery_allowed(uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function public.notification_delivery_allowed(uuid,uuid,text,text) to service_role;

-- This bounded repair refuses user/queue conflicts instead of silently merging consent.
-- Existing active subscriptions also require a separate UID migration acceptance run.
create function private.reconcile_upcoming_event(canonical uuid,duplicate uuid,canonical_version integer,duplicate_version integer,evidence jsonb)
returns void language plpgsql set search_path='' as $$
declare c public.events; a public.events; ch text; ca text; ah text; aa text;
begin
  perform 1 from public.events where id in(canonical,duplicate) order by id for update;
  select * into strict c from public.events where id=canonical;
  select * into strict a from public.events where id=duplicate;
  if a.canonical_event_id=canonical then return; end if;
  if c.version is distinct from canonical_version or a.version is distinct from duplicate_version then raise exception 'Reviewed source revision changed'; end if;
  if c.id=a.id or c.canonical_event_id is not null or a.canonical_event_id is not null
    or c.visibility<>'public' or a.visibility<>'public' or c.custom_league_id is not null or a.custom_league_id is not null
    or c.provider_key is distinct from 'thesportsdb' or a.provider_key is distinct from 'apisports'
    or c.sport_id is null or c.sport_id is distinct from a.sport_id or c.starts_at is null or c.starts_at is distinct from a.starts_at or c.starts_at<=now()
    or c.starts_at_tbd or a.starts_at_tbd or c.status is distinct from 'scheduled' or a.status is distinct from 'scheduled'
    or c.title<>a.title then raise exception 'Reviewed fixture identity no longer matches'; end if;
  if not exists(select 1 from public.leagues cl join public.leagues al on al.id=a.league_id
    where cl.id=c.league_id and cl.sport_id=al.sport_id and cl.provider_key='thesportsdb' and al.provider_key='apisports'
    and (cl.provider_league_id,al.provider_league_id) in(('4391','nfl:1'),('4387','basketball:12'),('4380','hockey:57'))) then
    raise exception 'League pair is not independently reviewed';
  end if;
  select lower(regexp_replace(name,'[^[:alnum:]]','','g')) into ch from public.competitors where id=c.home_competitor_id;
  select lower(regexp_replace(name,'[^[:alnum:]]','','g')) into ca from public.competitors where id=c.away_competitor_id;
  select lower(regexp_replace(name,'[^[:alnum:]]','','g')) into ah from public.competitors where id=a.home_competitor_id;
  select lower(regexp_replace(name,'[^[:alnum:]]','','g')) into aa from public.competitors where id=a.away_competitor_id;
  if ch is null or ca is null or ah is null or aa is null or ch<>ah or ca<>aa or ch=ca or length(ch)<4 or length(ca)<4 then raise exception 'Independent home/away identities differ'; end if;
  if evidence->>'canonicalProviderEventId' is distinct from c.provider_event_id
    or evidence->>'aliasProviderEventId' is distinct from a.provider_event_id
    or coalesce(length(evidence->>'review'),0)<20 then raise exception 'Missing explicit source review'; end if;
  if exists(select 1 from public.user_follows where target_type='event' and target_id=a.id)
    or exists(select 1 from public.alert_preferences where target_type='event' and target_id=a.id)
    or exists(select 1 from public.notification_deliveries where event_id in(a.id,c.id))
    or exists(select 1 from public.calendar_feeds where is_active) then raise exception 'Existing fan references require separate migration acceptance'; end if;
  insert into private.event_identity_reviews(alias_event_id,canonical_event_id,evidence,original_alias,original_external_links,original_sources)
    values(a.id,c.id,evidence,to_jsonb(a),coalesce((select jsonb_agg(to_jsonb(x)) from public.event_external_ids x where x.event_id=a.id),'[]'),coalesce((select jsonb_agg(to_jsonb(x)) from public.provider_event_sources x where x.event_id=a.id),'[]'));
  update public.events set canonical_event_id=c.id,version=version+1,updated_at=now() where id=a.id;
  update public.event_external_ids set event_id=c.id where event_id=a.id;
  update public.provider_event_sources set event_id=c.id where event_id=a.id;
end $$;
revoke all on function private.reconcile_upcoming_event(uuid,uuid,integer,integer,jsonb) from public,anon,authenticated;
grant execute on function private.reconcile_upcoming_event(uuid,uuid,integer,integer,jsonb) to service_role;
notify pgrst,'reload schema';
