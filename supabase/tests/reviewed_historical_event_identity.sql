begin;
do $test$
declare r record; evidence jsonb; actor uuid; old_count integer; seed_c uuid; seed_a uuid; qa_c uuid; qa_a uuid;
begin
  select id into actor from auth.users order by created_at limit 1;
  -- Transaction-local QA copies make this rerunnable after the reviewed repair.
  select canonical_event_id,alias_event_id into strict seed_c,seed_a
    from private.event_identity_reviews v where v.evidence->>'kind'='reviewed-historical-final' limit 1;
  insert into public.events(sport_id,league_id,kind,title,visibility,status,starts_at,provider_key,provider_event_id,home_competitor_id,away_competitor_id,metadata)
    select sport_id,league_id,kind,'Silbo QA historical identity','public','finished',starts_at,provider_key,
      'qa-history-'||gen_random_uuid()::text,home_competitor_id,away_competitor_id,metadata
    from public.events where id=seed_c returning id into qa_c;
  insert into public.events(sport_id,league_id,kind,title,visibility,status,starts_at,provider_key,provider_event_id,home_competitor_id,away_competitor_id,metadata)
    select sport_id,league_id,kind,'Silbo QA historical identity','public','finished',starts_at,provider_key,
      'qa-history-'||gen_random_uuid()::text,home_competitor_id,away_competitor_id,metadata
    from public.events where id=seed_a returning id into qa_a;
  select c.id canonical_id,a.id alias_id,c.version canonical_version,a.version alias_version,
    c.provider_event_id canonical_provider_event_id,a.provider_event_id alias_provider_event_id
    into strict r from public.events c cross join public.events a where c.id=qa_c and a.id=qa_a;
  evidence:=jsonb_build_object('canonicalProviderEventId',r.canonical_provider_event_id,'aliasProviderEventId',r.alias_provider_event_id,
    'review','Reviewed NFL/NBA/NHL league crosswalk, ordered home/away identities, exact UTC start and matching complete final scores. No subscriber references.');
  if has_function_privilege('anon','private.reconcile_historical_event(uuid,uuid,integer,integer,jsonb)','execute')
    or has_function_privilege('authenticated','private.reconcile_historical_event(uuid,uuid,integer,integer,jsonb)','execute') then
    raise exception 'Client roles can execute administrative repair';
  end if;
  begin
    perform private.reconcile_historical_event(r.canonical_id,r.alias_id,r.canonical_version+1,r.alias_version,evidence);
    raise exception 'Stale source version was accepted';
  exception when raise_exception then
    if SQLERRM<>'Reviewed source revision changed' then raise; end if;
  end;
  begin
    update public.events set metadata=jsonb_set(metadata,'{result,home_score}',to_jsonb((metadata->'result'->>'home_score')::integer+1)) where id=r.alias_id;
    perform private.reconcile_historical_event(r.canonical_id,r.alias_id,r.canonical_version,r.alias_version,evidence);
    raise exception 'Conflicting final score was accepted';
  exception when raise_exception then
    if SQLERRM<>'Independent complete final results do not agree' then raise; end if;
  end;
  begin
    insert into public.user_follows(user_id,target_type,target_id,intent) values(actor,'event',r.alias_id,'watch');
    perform private.reconcile_historical_event(r.canonical_id,r.alias_id,r.canonical_version,r.alias_version,evidence);
    raise exception 'Referenced alias was accepted';
  exception when raise_exception then
    if SQLERRM<>'Existing fan references require separate migration acceptance' then raise; end if;
  end;
  select count(*) into old_count from private.event_identity_reviews;
  perform private.reconcile_historical_event(r.canonical_id,r.alias_id,r.canonical_version,r.alias_version,evidence);
  perform private.reconcile_historical_event(r.canonical_id,r.alias_id,r.canonical_version,r.alias_version,evidence);
  if (select count(*) from private.event_identity_reviews)<>old_count+1
    or not exists(select 1 from public.events where id=r.alias_id and canonical_event_id=r.canonical_id)
    or exists(select 1 from public.event_external_ids where event_id=r.alias_id)
    or exists(select 1 from public.provider_event_sources where event_id=r.alias_id)
    or not exists(select 1 from private.event_identity_reviews where alias_event_id=r.alias_id and original_alias->>'id'=r.alias_id::text)
    then raise exception 'Historical identity/audit/idempotency failed'; end if;
end;
$test$;
rollback;
select count(*)=0 as no_test_events_retained from public.events where title='Silbo QA historical identity';
