-- completed_at is the existing recent-results/retention cursor, not a promised
-- precise final-whistle time. A late observation of an old final must not bring
-- a months-old fixture back into the 48-hour recent-results window. Match the
-- same six-hour cap already used for historical inserts/backfills.
create or replace function private.stamp_event_completion() returns trigger
language plpgsql set search_path='' as $$
begin
  if new.status='finished' then
    if TG_OP='INSERT' then
      new.completed_at := coalesce(new.completed_at,least(now(),new.starts_at+interval '6 hours'),now());
    elsif old.status is distinct from 'finished' then
      new.completed_at := coalesce(least(now(),new.starts_at+interval '6 hours'),now());
    else
      new.completed_at := coalesce(old.completed_at,new.completed_at,now());
    end if;
  else
    new.completed_at := null;
  end if;
  return new;
end;
$$;
revoke all on function private.stamp_event_completion() from public,anon,authenticated;
