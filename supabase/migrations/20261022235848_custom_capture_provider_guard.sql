-- NULL provider identity must not enter the custom-only trigger.
create or replace function private.capture_custom_schedule_change()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  if new.provider_key is distinct from 'silbo_custom' or new.status='finished' or (new.starts_at is not null and new.starts_at<=now()) then return null; end if;
  if tg_op='INSERT' then
    insert into public.event_change_log(event_id,change_type,significance,new_value,source) values(new.id,'new_event','notify',to_jsonb(new.title),'custom_schedule');
  else
    if new.title is distinct from old.title then
      insert into public.event_change_log(event_id,change_type,significance,old_value,new_value,source) values(new.id,'participant_update','notify',to_jsonb(old.title),to_jsonb(new.title),'custom_schedule');
    end if;
    if new.metadata->>'customVenue' is distinct from old.metadata->>'customVenue' then
      insert into public.event_change_log(event_id,change_type,significance,old_value,new_value,source) values(new.id,'venue_change','notify',old.metadata->'customVenue',new.metadata->'customVenue','custom_schedule');
    end if;
  end if;
  return null;
end;
$$;

