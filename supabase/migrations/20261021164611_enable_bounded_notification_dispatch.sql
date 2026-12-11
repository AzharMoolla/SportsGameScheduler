-- 720 bounded calls/day, at most 50 deliveries/call, no provider hydration calls.
-- Function-level NOTIFICATIONS_ENABLED remains the immediate kill switch.
select cron.schedule('notifications-dispatch','*/2 * * * *',
  $job$select private.enqueue_notifications();$job$);
