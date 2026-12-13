-- Coverage is published inventory, independently of the short-term promotion board.
create or replace function public.public_sport_coverage()
returns table(sport_key text,upcoming_count bigint,timed_count bigint,next_starts_at timestamptz)
language sql stable security invoker set search_path='' as $$
select s.key,count(e.id),count(e.id) filter(where not e.starts_at_tbd),min(e.starts_at)
from public.sports s left join public.events e on e.sport_id=s.id
and e.visibility='public' and e.canonical_event_id is null
and e.status not in('finished','cancelled','postponed') and e.starts_at>=now()
group by s.key;
$$;
revoke all on function public.public_sport_coverage() from public;
grant execute on function public.public_sport_coverage() to anon,authenticated,service_role;
comment on function public.public_sport_coverage() is 'Public upcoming inventory including published date-only events; no private schedules or promotional-window assumptions.';
