-- Hourly TheSportsDB hydration, sized to keep every active target inside the 48 h freshness error
-- (12 h warning) with headroom. Measured 2026-12-15:
--   * 69 active targets. Demand at current TTLs (season 24 h, next 6 h) is at most
--     69 x (1 + 3) = 276 calls/day; most off-season targets need far fewer.
--   * Old supply: 6 current + 3 future batches/day x 20 calls = 180 calls/day, below demand,
--     so the queue could never catch up. Every batch also stops at 80 changed rows (CPU guard).
--   * New supply: 24 current batches x 20 calls = 480 calls/day (1.7x worst-case demand) and
--     24 x 80 = 1,920 changed rows/day. A full rotation of 69 targets needs ~4 batches, i.e.
--     ~4 h, well inside the 12 h warning.
--   * Cost: ~24 + 3 provider-hydrate invocations + 27 hydration-dispatch invocations a day,
--     ~1,600/month against the Supabase free plan's 500,000 edge-function invocations.
--     TheSportsDB premium allows 100 requests/minute; the worker paces at ~28/minute.
-- Minute 13 avoids the */5 notification ticks (the overlap guard spans 160 s across workers)
-- and every other hydration job (:17, :27, :31, :35, :47, :57).
select cron.schedule('hydrate-current-schedules', '13 * * * *',
  $job$select private.enqueue_hydration('provider-hydrate');$job$);

-- Daily cap for provider-hydrate: 24 hourly + 3 future-season + 3 manual = 30 (was 12).
-- Otherwise this matches the live definition as of 2026-12-15 (including the API-Sports workers).
create or replace function private.enqueue_hydration(worker_name text, worker_payload jsonb default '{}'::jsonb)
returns bigint language plpgsql security definer set search_path = '' as $function$
declare ticket uuid; request_id bigint; daily_cap integer;
begin
  if worker_name not in ('provider-hydrate','provider-hydrate-openf1','provider-hydrate-pandascore','provider-hydrate-players','provider-hydrate-broadcasts','ics-feed-ingest','provider-probe-apisports','provider-hydrate-apisports') then
    raise exception 'Worker not allowlisted';
  end if;
  perform pg_advisory_xact_lock(1082026);
  daily_cap := case worker_name when 'provider-hydrate' then 30 when 'provider-hydrate-pandascore' then 4 when 'provider-hydrate-apisports' then 8 else 2 end;
  if (select count(*) from public.maintenance_hydration_requests
      where worker=worker_name and created_at >= date_trunc('day',now() at time zone 'UTC') at time zone 'UTC') >= daily_cap then
    raise exception 'Daily hydration batch budget exhausted';
  end if;
  -- Avoid overlapping provider calls, including requests not yet claimed.
  if exists (select 1 from public.maintenance_hydration_requests where status in ('queued','running') and created_at > now()-interval '160 seconds') then
    raise exception 'A hydration batch is already running';
  end if;
  delete from public.maintenance_hydration_requests where created_at < now()-interval '14 days';
  insert into public.maintenance_hydration_requests(worker,payload) values(worker_name,worker_payload) returning id into ticket;
  select net.http_post(
    url := 'https://bgbkqxdsjnbsizwkslsr.supabase.co/functions/v1/hydration-dispatch',
    headers := '{"Content-Type":"application/json"}'::jsonb,
    body := jsonb_build_object('ticket',ticket),
    timeout_milliseconds := 140000
  ) into request_id;
  return request_id;
end;
$function$;
