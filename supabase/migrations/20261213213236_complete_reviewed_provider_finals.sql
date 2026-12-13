-- Complete an independently matched historical final before using the existing strict identity guard.
-- All mutations share the caller's transaction; a failed identity/reference check rolls everything back.
create or replace function private.complete_and_reconcile_reviewed_event(
  canonical uuid, duplicate uuid, canonical_version integer, duplicate_version integer, evidence jsonb
) returns void language plpgsql set search_path='' as $$
declare c public.events; a public.events; review jsonb:=evidence;
begin
  lock table public.calendar_feeds in share mode;
  perform 1 from public.events where id in(canonical,duplicate) order by id for update;
  select * into strict c from public.events where id=canonical;
  select * into strict a from public.events where id=duplicate;
  if a.canonical_event_id=canonical then return; end if;
  if c.version is distinct from canonical_version or a.version is distinct from duplicate_version
    or c.provider_key<>'thesportsdb' or a.provider_key<>'apisports'
    or c.status not in('scheduled','live','finished') or a.status<>'finished'
    or c.starts_at is distinct from a.starts_at or c.starts_at>=now()-interval '6 hours'
    or c.title<>a.title or c.metadata->'result'->'home_score' is distinct from a.metadata->'result'->'home_score'
    or c.metadata->'result'->'away_score' is distinct from a.metadata->'result'->'away_score'
    then raise exception 'Reviewed final source/revision mismatch'; end if;
  review:=review||jsonb_build_object('canonicalBefore',to_jsonb(c));

  if exists(select 1 from public.user_follows where target_type='event' and target_id=a.id)
    or exists(select 1 from public.alert_preferences where target_type='event' and target_id=a.id) then
    if coalesce(length(evidence->>'fanReferenceReview'),0)<30 then raise exception 'Explicit fan reference review required'; end if;
    lock table public.user_follows,public.alert_preferences in share row exclusive mode;
    if exists(select 1 from public.alert_preferences where target_type='event' and target_id in(a.id,c.id) and (email_enabled or push_enabled))
      or exists(select 1 from public.notification_deliveries where event_id in(a.id,c.id))
      or exists(select 1 from public.calendar_feeds where is_active) then
      raise exception 'Active consent/delivery/feed requires separate migration'; end if;
    review:=review||jsonb_build_object('privateFanReferences',jsonb_build_object(
      'follows',coalesce((select jsonb_agg(to_jsonb(f)) from public.user_follows f where target_type='event' and target_id in(a.id,c.id)),'[]'),
      'preferences',coalesce((select jsonb_agg(to_jsonb(p)) from public.alert_preferences p where target_type='event' and target_id in(a.id,c.id)),'[]')));
    update public.user_follows cf set created_at=least(cf.created_at,af.created_at)
      from public.user_follows af where cf.target_type='event' and cf.target_id=c.id and af.target_type='event' and af.target_id=a.id and cf.user_id=af.user_id and cf.intent=af.intent;
    delete from public.user_follows af where af.target_type='event' and af.target_id=a.id
      and exists(select 1 from public.user_follows cf where cf.target_type='event' and cf.target_id=c.id and cf.user_id=af.user_id and cf.intent=af.intent);
    update public.user_follows set target_id=c.id where target_type='event' and target_id=a.id;
    delete from public.alert_preferences ap where ap.target_type='event' and ap.target_id=a.id
      and exists(select 1 from public.alert_preferences cp where cp.target_type='event' and cp.target_id=c.id and cp.user_id=ap.user_id);
    update public.alert_preferences set target_id=c.id where target_type='event' and target_id=a.id;
  end if;
  if c.status<>'finished' then
    update public.events set status='finished',version=version+1,updated_at=now(),metadata=metadata||jsonb_build_object(
      'completion_review',jsonb_build_object('original_status',c.status,'source_event_id',a.id,'source_provider','apisports','reviewed_at',now(),'basis','Independent stored scores agree with the completed provider fixture')) where id=c.id;
  end if;
  perform private.reconcile_historical_event(c.id,a.id,c.version+case when c.status='finished' then 0 else 1 end,a.version,review);
  if not exists(select 1 from public.events where id=c.id and last_checked_at is not distinct from c.last_checked_at) then raise exception 'Provider observation time changed'; end if;
end $$;
revoke all on function private.complete_and_reconcile_reviewed_event(uuid,uuid,integer,integer,jsonb) from public,anon,authenticated;
grant execute on function private.complete_and_reconcile_reviewed_event(uuid,uuid,integer,integer,jsonb) to service_role;
