-- Four recovery requests per invocation, inside the existing API-Sports request ledger.
-- Eight capped invocations/day plus 3 normal dates => <=56 requests/endpoint/day (<100).
create table private.event_reconciliation_queue (
  event_id uuid primary key references public.events(id) on delete cascade,
  external_id text not null,
  attempts integer not null default 0,
  next_attempt_at timestamptz not null default now(),
  last_attempt_at timestamptz,
  outcome text not null default 'pending',
  lease uuid,
  lease_until timestamptz
);
alter table private.event_reconciliation_queue enable row level security;
alter table private.event_reconciliation_queue force row level security;
revoke all on private.event_reconciliation_queue from public,anon,authenticated,service_role;
grant select on private.event_reconciliation_queue to silbo_backup_reader;

create or replace function public.claim_event_reconciliations()
returns table(event_id uuid,external_id text,lease uuid)
language plpgsql security definer set search_path='' as $$
begin
  insert into private.event_reconciliation_queue(event_id,external_id)
  select e.id,e.provider_event_id from public.events e
  where e.provider_key='apisports' and e.visibility='public' and e.custom_league_id is null
    and e.canonical_event_id is null and e.provider_event_id ~ '^(baseball|basketball|handball|hockey|nfl|rugby):[0-9]+$'
    and e.status in ('scheduled','live') and e.starts_at<now()-interval '48 hours'
    and (e.status='live' or e.starts_at>now()-interval '30 days')
    and not exists(select 1 from private.event_reconciliation_queue q where q.event_id=e.id)
  order by (e.status='live') desc,e.starts_at limit 200
  on conflict do nothing;
  update private.event_reconciliation_queue q set outcome='resolved',lease=null,lease_until=null
  from public.events e where e.id=q.event_id and q.outcome<>'resolved'
    and (e.status in ('finished','cancelled','postponed') or e.canonical_event_id is not null);
  return query
  with due as (
    select q.event_id from private.event_reconciliation_queue q join public.events e on e.id=q.event_id
    where q.outcome<>'resolved' and q.next_attempt_at<=now()
      and (q.lease_until is null or q.lease_until<now())
    order by (e.status='live') desc,q.next_attempt_at,q.event_id for update of q skip locked limit 4
  )
  update private.event_reconciliation_queue q
  set lease=extensions.gen_random_uuid(),lease_until=now()+interval '3 minutes',
      last_attempt_at=now(),attempts=q.attempts+1
  from due where q.event_id=due.event_id
  returning q.event_id,q.external_id,q.lease;
end $$;

create or replace function public.finish_event_reconciliation(
  p_event_id uuid,p_lease uuid,p_outcome text,p_observation jsonb default null)
returns boolean language plpgsql security definer set search_path='' as $$
declare q private.event_reconciliation_queue; retry_at timestamptz; confirmed boolean;
begin
  if p_outcome is null or p_outcome<>all(array['confirmed','unconfirmed','provider_rejected','request_failed','budget_exhausted','deferred']) then
    raise exception 'Invalid reconciliation outcome';
  end if;
  select * into q from private.event_reconciliation_queue where event_id=p_event_id for update;
  if not found or p_lease is null or q.lease is null or q.lease_until is null or
    q.lease is distinct from p_lease or q.lease_until<now() then return false; end if;
  confirmed:=p_outcome='confirmed';
  if confirmed then
    if p_observation->>'external_id' is distinct from q.external_id or
       coalesce(p_observation->>'status','')<>all(array['finished','cancelled','postponed']) then
      raise exception 'Unconfirmed result cannot close a fixture';
    end if;
    update public.events e set status=p_observation->>'status',
      metadata=(coalesce(e.metadata,'{}'::jsonb)-'reconciliation') ||
        case when p_observation ? 'result' then jsonb_build_object('result',p_observation->'result') else '{}'::jsonb end,
      last_checked_at=now(),version=e.version+1
    where e.id=q.event_id and e.provider_key='apisports' and e.provider_event_id=q.external_id
      and e.canonical_event_id is null and e.custom_league_id is null
      and e.status in ('scheduled','live');
    if not found then return false; end if;
    update public.provider_event_sources set status=p_observation->>'status',last_seen_at=now(),
      raw_payload=p_observation->'raw_payload',metadata=coalesce(metadata,'{}'::jsonb)||'{"recovery_query":"id"}'::jsonb
    where provider_key='apisports' and external_id=q.external_id and p_observation ? 'raw_payload';
  end if;
  retry_at:=now()+case
    when p_outcome='provider_rejected' then interval '7 days'
    when p_outcome in ('deferred','budget_exhausted') then interval '1 hour'
    when q.attempts<3 then interval '6 hours'
    else interval '24 hours' end;
  update private.event_reconciliation_queue set outcome=case when confirmed then 'resolved' else p_outcome end,
    next_attempt_at=retry_at,lease=null,lease_until=null where event_id=q.event_id;
  if not confirmed and p_outcome not in ('deferred','budget_exhausted') then
    update public.events e set metadata=coalesce(e.metadata,'{}'::jsonb)||jsonb_build_object('reconciliation',jsonb_build_object(
      'state','unconfirmed','outcome',p_outcome,'last_attempt_at',now(),'next_attempt_at',retry_at))
    where e.id=q.event_id and e.status in ('scheduled','live');
  end if;
  return true;
end $$;
revoke all on function public.claim_event_reconciliations() from public,anon,authenticated;
revoke all on function public.finish_event_reconciliation(uuid,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.claim_event_reconciliations() to service_role;
grant execute on function public.finish_event_reconciliation(uuid,uuid,text,jsonb) to service_role;
