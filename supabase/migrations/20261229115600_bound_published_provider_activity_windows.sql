alter table public.provider_targets
  add column published_window_from timestamptz,
  add column published_window_through timestamptz,
  add column published_window_source text,
  add constraint provider_targets_published_window_check check (
    (published_window_from is null and published_window_through is null and published_window_source is null)
    or (published_window_from is not null and published_window_through is not null and published_window_source is not null
      and published_window_from < published_window_through
      and published_window_through - published_window_from <= interval '45 days'
      and published_window_source ~ '^https://[^[:space:]]+$')
  );

-- Allow a short catch-up period after the scheduled 20:00 final.
update public.provider_targets
set published_window_from = timestamptz '2026-12-11 19:00 UTC',
    published_window_through = timestamptz '2027-01-04 04:00 UTC',
    published_window_source = 'https://www.alexandrapalace.com/blog/all-you-need-to-know-world-darts-championship/',
    next_due_at = case
      when now() between timestamptz '2026-12-11 19:00 UTC' and timestamptz '2027-01-04 04:00 UTC'
        then least(next_due_at, now())
      else next_due_at
    end
where id = '3ab0ea89-48f9-40b7-ad76-d944687c8549'
  and provider_key = 'thesportsdb' and provider_league_id = '4554'
  and is_active and published_window_from is null;
