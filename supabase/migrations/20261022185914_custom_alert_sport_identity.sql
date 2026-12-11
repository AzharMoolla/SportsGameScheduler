-- Every normalized event needs a valid catalog sport; custom is the safe fallback.
create or replace function private.sync_custom_league_alert_events()
returns trigger language plpgsql security definer set search_path='' as $$
declare item jsonb; fixture uuid; seen uuid[]:='{}'; starts timestamptz; next_status text;
begin
  if jsonb_typeof(coalesce(new.payload->'events','[]'::jsonb))<>'array'
    or jsonb_array_length(coalesce(new.payload->'events','[]'::jsonb))>1000 then
    raise exception 'A custom schedule must contain an array of at most 1000 events';
  end if;
  for item in select value from jsonb_array_elements(coalesce(new.payload->'events','[]'::jsonb)) loop
    if coalesce(item->>'id','') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception 'Invalid custom event identifier';
    end if;
    fixture:=(item->>'id')::uuid;
    if fixture=any(seen) or exists(select 1 from public.events where id=fixture and (custom_league_id is distinct from new.id or provider_key is distinct from 'silbo_custom')) then
      raise exception 'Custom event identifier is already in use';
    end if;
    seen:=array_append(seen,fixture);
    starts:=nullif(item->>'startsAt','')::timestamptz;
    next_status:=case when item->>'status' in('scheduled','cancelled','postponed','finished','live','time_tbd') then item->>'status' else 'scheduled' end;
    insert into public.events(id,sport_id,custom_league_id,provider_key,provider_event_id,visibility,source_confidence,
      kind,title,starts_at,starts_at_tbd,timezone,status,metadata)
    values(fixture,coalesce(new.sport_id,(select id from public.sports where key=new.payload->>'sportKey'),(select id from public.sports where key='custom')),new.id,'silbo_custom',new.id::text||':'||fixture::text,'private','manual','match',
      left(coalesce(nullif(btrim(item->>'title'),''),'Community event')||case when nullif(item->>'opponent','') is not null then ' vs '||(item->>'opponent') else '' end,240),
      starts,starts is null,new.timezone,next_status,
      jsonb_build_object('customVenue',left(coalesce(item->>'venue',''),240),'customLeagueName',left(new.name,240),'ends_at',item->>'endsAt'))
    on conflict(id) do update set title=excluded.title,starts_at=excluded.starts_at,
      starts_at_tbd=excluded.starts_at_tbd,timezone=excluded.timezone,status=excluded.status,metadata=excluded.metadata,
      updated_at=now(),version=public.events.version+1
    where row(public.events.title,public.events.starts_at,public.events.starts_at_tbd,public.events.timezone,public.events.status,public.events.metadata)
      is distinct from row(excluded.title,excluded.starts_at,excluded.starts_at_tbd,excluded.timezone,excluded.status,excluded.metadata);
  end loop;
  -- Removing an upcoming event is a cancellation, not a silent loss of the pending alert.
  update public.events set status='cancelled',updated_at=now(),version=version+1
    where custom_league_id=new.id and provider_key='silbo_custom' and not(id=any(seen))
      and status not in('cancelled','finished') and (starts_at is null or starts_at>now());
  return null;
end;
$$;
update public.custom_leagues set payload=payload;
