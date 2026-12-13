-- Hosted hydration has a sub-three-minute execution window. A one-hour lease
-- cannot close a live worker; it only makes abandoned diagnostic rows retainable.
-- These are log closure timestamps, never provider observation timestamps.
update public.provider_sync_runs set status='failed', finished_at=now(),
  error=coalesce(error,'Execution exceeded its one-hour administrative lease; closed by maintenance')
where status='running' and finished_at is null and started_at<now()-interval '1 hour';

select cron.schedule('hydration-log-retention','47 7 * * *',$maintenance$
  update public.provider_sync_runs set status='failed',finished_at=now(),
    error=coalesce(error,'Execution exceeded its one-hour administrative lease; closed by maintenance')
  where status='running' and finished_at is null and started_at<now()-interval '1 hour';
  update public.maintenance_hydration_requests set status='failed',finished_at=now(),
    result=coalesce(result,'{}'::jsonb)||jsonb_build_object('ok',false,'error','Expired administrative execution lease')
  where status in('queued','running') and finished_at is null and created_at<now()-interval '1 hour';
  delete from public.provider_sync_runs where finished_at<now()-interval '30 days';
  delete from public.maintenance_hydration_requests where finished_at<now()-interval '14 days';
  delete from cron.job_run_details where end_time<now()-interval '14 days';
$maintenance$);
