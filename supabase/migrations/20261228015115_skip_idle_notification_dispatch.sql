-- Keep the existing alert cadence for users with enabled channels or unsent
-- deliveries. In an idle project run one ordinary worker health check per UTC day.
select cron.schedule('notifications-dispatch', '*/5 * * * *', $job$
  select case
    when exists (
      select 1 from public.alert_preferences where email_enabled or push_enabled
    ) or exists (
      select 1 from public.notification_deliveries where status in ('pending', 'failed', 'sending')
    ) or not exists (
      select 1
      from public.maintenance_hydration_requests
      where worker = 'notifications' and payload = '{}'::jsonb
        and created_at >= date_trunc('day', now(), 'UTC')
    )
    then private.enqueue_notifications()
  end;
$job$);
