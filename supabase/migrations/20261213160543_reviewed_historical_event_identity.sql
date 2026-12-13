-- Historical finals only. Retain aliases/source history; do not touch fan references.
create or replace function private.reconcile_historical_event(
  canonical uuid, duplicate uuid, canonical_version integer, duplicate_version integer, evidence jsonb
) returns void language plpgsql set search_path='' as $$
declare c public.events; a public.events; ch text; ca text; ah text; aa text; hs numeric; aws numeric;
begin
  -- Prevent a concurrent calendar subscription from bypassing the no-active-feed gate.
  lock table public.calendar_feeds in share mode;
  perform 1 from public.events where id in(canonical,duplicate) order by id for update;
  select * into strict c from public.events where id=canonical;
  select * into strict a from public.events where id=duplicate;
  if a.canonical_event_id=canonical then return; end if;
  if c.version is distinct from canonical_version or a.version is distinct from duplicate_version then
    raise exception 'Reviewed source revision changed';
  end if;
  if c.id=a.id or c.canonical_event_id is not null or a.canonical_event_id is not null
    or c.visibility<>'public' or a.visibility<>'public' or c.custom_league_id is not null or a.custom_league_id is not null
    or c.provider_key is distinct from 'thesportsdb' or a.provider_key is distinct from 'apisports'
    or c.sport_id is null or c.sport_id is distinct from a.sport_id or c.starts_at is null
    or c.starts_at is distinct from a.starts_at or c.starts_at>=now()
    or c.starts_at_tbd or a.starts_at_tbd or c.status is distinct from 'finished' or a.status is distinct from 'finished'
    or c.title<>a.title then raise exception 'Reviewed historical fixture identity no longer matches'; end if;
  if not exists(select 1 from public.leagues cl join public.leagues al on al.id=a.league_id
    where cl.id=c.league_id and cl.sport_id=al.sport_id and cl.provider_key='thesportsdb' and al.provider_key='apisports'
    and (cl.provider_league_id,al.provider_league_id) in(('4391','nfl:1'),('4387','basketball:12'),('4380','hockey:57'))) then
    raise exception 'League pair is not independently reviewed';
  end if;
  select lower(regexp_replace(name,'[^[:alnum:]]','','g')) into ch from public.competitors where id=c.home_competitor_id;
  select lower(regexp_replace(name,'[^[:alnum:]]','','g')) into ca from public.competitors where id=c.away_competitor_id;
  select lower(regexp_replace(name,'[^[:alnum:]]','','g')) into ah from public.competitors where id=a.home_competitor_id;
  select lower(regexp_replace(name,'[^[:alnum:]]','','g')) into aa from public.competitors where id=a.away_competitor_id;
  if ch is null or ca is null or ah is null or aa is null or ch<>ah or ca<>aa or ch=ca or length(ch)<4 or length(ca)<4 then
    raise exception 'Independent home/away identities differ';
  end if;
  if jsonb_typeof(c.metadata->'result'->'home_score') is distinct from 'number'
    or jsonb_typeof(c.metadata->'result'->'away_score') is distinct from 'number'
    or jsonb_typeof(a.metadata->'result'->'home_score') is distinct from 'number'
    or jsonb_typeof(a.metadata->'result'->'away_score') is distinct from 'number'
    or c.metadata->'result'->'home_score' is distinct from a.metadata->'result'->'home_score'
    or c.metadata->'result'->'away_score' is distinct from a.metadata->'result'->'away_score'
    or a.metadata->'result'->>'source' is distinct from 'apisports'
    or c.metadata->'result'->>'source' is not null then
    raise exception 'Independent complete final results do not agree';
  end if;
  hs:=(c.metadata->'result'->>'home_score')::numeric;
  aws:=(c.metadata->'result'->>'away_score')::numeric;
  if hs<0 or aws<0 or hs<>trunc(hs) or aws<>trunc(aws) or hs+aws<=0 then
    raise exception 'Final result is invalid or an unresolved zero placeholder';
  end if;
  if evidence->>'canonicalProviderEventId' is distinct from c.provider_event_id
    or evidence->>'aliasProviderEventId' is distinct from a.provider_event_id
    or c.provider_event_id is null or a.provider_event_id is null
    or coalesce(length(evidence->>'review'),0)<20 then raise exception 'Missing explicit source review'; end if;
  if exists(select 1 from public.user_follows where target_type='event' and target_id=a.id)
    or exists(select 1 from public.alert_preferences where target_type='event' and target_id=a.id)
    or exists(select 1 from public.notification_deliveries where event_id in(a.id,c.id))
    or exists(select 1 from public.calendar_feeds where is_active) then
    raise exception 'Existing fan references require separate migration acceptance';
  end if;
  insert into private.event_identity_reviews(alias_event_id,canonical_event_id,evidence,original_alias,original_external_links,original_sources)
    values(a.id,c.id,evidence||jsonb_build_object('kind','reviewed-historical-final','finalResult',c.metadata->'result','homeIdentity',ch,'awayIdentity',ca),
      to_jsonb(a),coalesce((select jsonb_agg(to_jsonb(x)) from public.event_external_ids x where x.event_id=a.id),'[]'),
      coalesce((select jsonb_agg(to_jsonb(x)) from public.provider_event_sources x where x.event_id=a.id),'[]'));
  update public.events set canonical_event_id=c.id,version=version+1,updated_at=now() where id=a.id;
  update public.event_external_ids set event_id=c.id where event_id=a.id;
  update public.provider_event_sources set event_id=c.id where event_id=a.id;
end $$;
revoke all on function private.reconcile_historical_event(uuid,uuid,integer,integer,jsonb) from public,anon,authenticated;
grant execute on function private.reconcile_historical_event(uuid,uuid,integer,integer,jsonb) to service_role;
