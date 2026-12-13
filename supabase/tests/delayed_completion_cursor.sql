begin;
do $test$
declare
  old_id uuid; recent_id uuid; unknown_id uuid; sport uuid; original_cursor timestamptz;
begin
  select id into strict sport from public.sports where key='rugby';
  insert into public.events(sport_id,kind,title,visibility,status,starts_at)
    values(sport,'match','Silbo QA completion cursor — historical','private','live',now()-interval '10 days') returning id into old_id;
  insert into public.events(sport_id,kind,title,visibility,status,starts_at)
    values(sport,'match','Silbo QA completion cursor — recent','private','live',now()-interval '1 hour') returning id into recent_id;
  insert into public.events(sport_id,kind,title,visibility,status,starts_at,starts_at_tbd)
    values(sport,'match','Silbo QA completion cursor — unknown','private','live',null,true) returning id into unknown_id;
  update public.events set status='finished' where id in(old_id,recent_id,unknown_id);
  if not exists(select 1 from public.events where id=old_id and completed_at=starts_at+interval '6 hours' and completed_at<now()-interval '48 hours') then
    raise exception 'Late historical final incorrectly reentered recent results';
  end if;
  if not exists(select 1 from public.events where id=recent_id and completed_at=now()) then
    raise exception 'Recent result completion cursor changed';
  end if;
  if not exists(select 1 from public.events where id=unknown_id and completed_at=now()) then
    raise exception 'Unknown start must retain a usable completion cursor';
  end if;
  select completed_at into original_cursor from public.events where id=old_id;
  update public.events set metadata=metadata||'{"qaMetadataOnlyUpdate":true}'::jsonb where id=old_id;
  if (select completed_at from public.events where id=old_id) is distinct from original_cursor then
    raise exception 'Metadata-only update reset the completion cursor';
  end if;
  update public.events set status='live' where id=recent_id;
  if (select completed_at from public.events where id=recent_id) is not null then
    raise exception 'Reopened event retained a finished cursor';
  end if;
end;
$test$;
rollback;
select count(*)=0 as no_test_events_retained from public.events where title like 'Silbo QA completion cursor%';
