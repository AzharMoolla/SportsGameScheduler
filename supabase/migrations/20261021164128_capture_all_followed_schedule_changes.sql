-- Active hydrators write events/broadcasts directly, bypassing provider-sync's change log.
create or replace function private.capture_followed_schedule_change()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.visibility<>'public' or new.status='finished' or (new.starts_at is not null and new.starts_at<=now()) then return null; end if;
  if tg_op='INSERT' then
    insert into public.event_change_log(event_id,change_type,significance,new_value,source)
      values(new.id,'new_event','notify',to_jsonb(new.title),'trigger');
  else
    if new.title is distinct from old.title or new.home_competitor_id is distinct from old.home_competitor_id or new.away_competitor_id is distinct from old.away_competitor_id then
      insert into public.event_change_log(event_id,change_type,significance,old_value,new_value,source)
        values(new.id,'participant_update','notify',jsonb_build_object('title',old.title,'home',old.home_competitor_id,'away',old.away_competitor_id),jsonb_build_object('title',new.title,'home',new.home_competitor_id,'away',new.away_competitor_id),'trigger');
    end if;
    if old.starts_at_tbd and not new.starts_at_tbd and new.starts_at is not null and new.starts_at is not distinct from old.starts_at then
      insert into public.event_change_log(event_id,change_type,significance,new_value,source)
        values(new.id,'time_set','notify',to_jsonb(new.starts_at),'trigger');
    end if;
  end if;
  return null;
end;
$$;
revoke all on function private.capture_followed_schedule_change() from public,anon,authenticated;
create trigger events_capture_followed_schedule after insert or update of title,home_competitor_id,away_competitor_id,starts_at_tbd on public.events
for each row execute function private.capture_followed_schedule_change();

create or replace function private.capture_followed_broadcast_change()
returns trigger language plpgsql security definer set search_path = '' as $$
declare fixture uuid;
begin
  fixture:=case when tg_op='DELETE' then old.event_id else new.event_id end;
  if tg_op='UPDATE' and row(new.country,new.channel,new.kind,new.stream_url) is not distinct from row(old.country,old.channel,old.kind,old.stream_url) then return null; end if;
  if not exists(select 1 from public.events where id=fixture and visibility='public' and status not in ('finished','cancelled') and (starts_at is null or starts_at>now())) then return null; end if;
  perform pg_advisory_xact_lock(hashtextextended(fixture::text,2110));
  -- A provider imports many country/channel rows for one game. One alert covers that batch.
  if not exists(select 1 from public.event_change_log where event_id=fixture and change_type='broadcast_update' and created_at>now()-interval '5 minutes') then
    insert into public.event_change_log(event_id,change_type,significance,new_value,source)
      values(fixture,'broadcast_update','notify','{"updated":true}','trigger');
  end if;
  return null;
end;
$$;
revoke all on function private.capture_followed_broadcast_change() from public,anon,authenticated;
create trigger broadcasts_capture_followed_schedule after insert or update or delete on public.broadcasts
for each row execute function private.capture_followed_broadcast_change();
