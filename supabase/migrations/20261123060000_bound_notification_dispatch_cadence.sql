-- Notification dispatch ran every 2 minutes: 720 database calls/day, and by far the largest
-- standing load on the project (every other job is daily or 4-hourly, ~21 runs/day combined).
--
-- The shortest reminder lead time the app offers is 15 minutes, so a 5-minute tick still fires
-- every reminder comfortably inside its window while cutting this job's load by 60%
-- (720 -> 288 calls/day). It also restores the cadence documented in supabase/cron.sql.
--
-- cron.schedule() upserts by job name, so this replaces the existing schedule in place.
-- Function-level NOTIFICATIONS_ENABLED remains the immediate kill switch.
select cron.schedule('notifications-dispatch','*/5 * * * *',
  $job$select private.enqueue_notifications();$job$);
