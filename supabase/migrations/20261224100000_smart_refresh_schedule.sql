-- One schedule for every source: when it was last checked, when it is next due, how often it failed.
-- The interval rule lives in supabase/functions/_shared/refresh-policy.ts.
alter table public.provider_targets
  add column next_due_at timestamptz,
  add column failure_count integer not null default 0;
-- Start from the last full season pull so nothing passes 48 hours during the changeover.
update public.provider_targets set next_due_at = events_synced_at + interval '24 hours'
where provider_key = 'thesportsdb' and events_synced_at is not null;

-- These rows have had no scheduled job since the November relaunch; "active" was misleading.
update public.provider_targets set is_active = false, last_status = 'parked: no scheduled job'
where last_status = 'restored_pending_hydration' and events_synced_at is null and next_synced_at is null;

-- Small and informal leagues. A source can be registered in any format, but the database itself
-- refuses to check it more often than its format can bear, or to publish it before it qualifies.
alter table public.source_targets
  add column next_due_at timestamptz,
  add column failure_count integer not null default 0,
  drop constraint source_targets_source_type_check,
  add constraint source_targets_source_type_check check (source_type in ('ics', 'webcal', 'html', 'pdf', 'manual'));
update public.source_targets set cadence_minutes = 1440 where source_type in ('ics', 'webcal') and cadence_minutes < 1440;
alter table public.source_targets
  alter column cadence_minutes set default 1440,
  add constraint source_targets_cadence_floor check (cadence_minutes >= case source_type
    when 'html' then 10080 when 'pdf' then 20160 when 'manual' then 43200 else 1440 end),
  -- Published = active and not a dry run: needs a tested reader, a trusted source, a league and a rights note.
  add constraint source_targets_publish_rules check (
    not is_active or dry_run
    or (source_type in ('ics', 'webcal') and source_confidence in ('official', 'provider')
        and league_id is not null and length(coalesce(terms_note, '')) >= 20));

-- The owner's one-glance list: select * from private.refresh_schedule;
create view private.refresh_schedule with (security_invoker = true) as
  select expected_name as source, 'api' as format, priority, is_active as active, false as trial,
    greatest(events_synced_at, next_synced_at) as last_checked, next_due_at as next_check, failure_count as failures, last_status
  from public.provider_targets where provider_key = 'thesportsdb'
  union all
  select expected_name, source_type, priority, is_active, dry_run, last_checked_at, next_due_at, failure_count, last_status
  from public.source_targets
  order by next_check nulls first;
revoke all on private.refresh_schedule from public, anon, authenticated;
