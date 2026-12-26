-- Future-season queries run in the existing three daily opportunities and share
-- the current 20-call and 30-batch limits. Near fixtures get a shorter interval.
alter table public.provider_targets add column next_season_due_at timestamptz;

update public.provider_targets t
set next_season_due_at=t.next_season_synced_at+case when exists(
  select 1 from public.events e
  join public.leagues l on l.id=e.league_id
  where l.provider_key=t.provider_key and l.provider_league_id=t.provider_league_id
    and e.visibility='public' and e.canonical_event_id is null and e.status='scheduled'
    and e.metadata->>'season'=t.next_season
    and e.starts_at between now() and now()+interval '30 days'
) then interval '24 hours' else interval '7 days' end
where t.provider_key='thesportsdb' and t.next_season is not null and t.next_season_synced_at is not null;

-- Provider playoff placeholder with the same competitor twice. Retain the row
-- and original IDs for a future verified provider correction.
update public.events
set visibility='private',metadata=coalesce(metadata,'{}'::jsonb)||'{"provider_hold":"identical_opponents"}'::jsonb
where provider_key='thesportsdb' and provider_event_id='2581304'
  and status='scheduled' and visibility='public' and custom_league_id is null
  and canonical_event_id is null and home_competitor_id=away_competitor_id;
