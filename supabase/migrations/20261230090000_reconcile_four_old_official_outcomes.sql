-- Apply exact organizer decisions to four reviewed, still unresolved fixture identities.
with verified (
  provider_id, provider_league, home_id, away_id, before_status, queue_status, before_at,
  after_status, after_at, timezone, source_key, source_id, source_league, source_url, corroborating_url, result, reason
) as (
  values
    ('hockey:436124', 'hockey:129', 'hockey:1384', 'hockey:1351', 'postponed', 'postponed', '2026-11-15 17:00Z'::timestamptz,
      'scheduled', '2027-02-09 18:00Z'::timestamptz, 'Europe/Berlin', 'icefighters_official',
      'oberliga-nord:2026-27:leipzig-rostock-replay', 'oberliga-nord',
      'https://icefighters.de/news/details/abgebrochenes-heimspiel-gegen-rostock-wird-wiederholt',
      'https://icefighters.de/news/details/ticketverkauf-fuer-wiederholungsspiel-gegen-rostock-startet-am-samstag',
      null::jsonb, 'Original game abandoned after a power failure. The league ordered a full replay.'),
    ('basketball:530006', 'basketball:423', 'basketball:7227', 'basketball:7024', 'postponed', 'postponed', '2026-11-15 21:00Z',
      'cancelled', '2026-11-15 21:00Z', 'America/Los_Angeles', 'unlv_athletics_official',
      'wbb:2026-11-15:montana-state', 'ncaa-women',
      'https://unlvrebels.com/news/2026/11/14/womens-basketball-lady-rebels-game-against-montana-state-scheduled-for-sunday-has-been-canceled',
      'https://bigskyconf.com/schedule.aspx?schedule=2590', null,
      'Cancelled following travel disruption. A 2027–28 meeting is an unconfirmed next-season fixture.'),
    ('basketball:526827', 'basketball:116', 'basketball:2041', 'basketball:2114', 'scheduled', 'pending', '2026-11-17 01:00Z',
      'finished', '2026-11-18 01:00Z', 'America/Chicago', 'und_athletics_official',
      'mbb:14678', 'ncaa-men',
      'https://fightinghawks.com/sports/mens-basketball/stats/2026-27/siue/boxscore/14678',
      'https://fightinghawks.com/news/2026/11/14/mens-basketball-und-siue-mens-basketball-game-moved-to-tuesday.aspx',
      '{"home_score":83,"away_score":78,"home_team":"North Dakota","away_team":"SIUE","overtime":true,"source":"und_athletics_official"}',
      'The two schools confirmed the move from November 16 to November 17.'),
    ('handball:202207', 'handball:55', 'handball:492', 'handball:1674', 'scheduled', 'pending', '2026-11-17 18:00Z',
      'finished', '2026-11-17 18:00Z', 'Asia/Jerusalem', 'iha_official',
      'report:36492:beer-sheva-rehovot', 'winner-league',
      'https://handballisr.co.il/news.asp?id=36492',
      'https://www.sofascore.com/handball/match/mk-beer-sheva-ironi-rehovot/KeHsrNac',
      '{"home_score":30,"away_score":32,"home_team":"MK Beer Sheva","away_team":"Ironi Rehovot","halftime_home_score":14,"halftime_away_score":16,"source":"iha_official"}',
      null)
), eligible as materialized (
  select e.id, e.title, v.*
  from verified v
  join public.events e on e.provider_key = 'apisports' and e.provider_event_id = v.provider_id
  join public.leagues l on l.id = e.league_id and l.provider_key = 'apisports' and l.provider_league_id = v.provider_league
  join public.competitors h on h.id = e.home_competitor_id and h.provider_key = 'apisports' and h.provider_competitor_id = v.home_id
  join public.competitors a on a.id = e.away_competitor_id and a.provider_key = 'apisports' and a.provider_competitor_id = v.away_id
  join private.event_reconciliation_queue q on q.event_id = e.id and q.external_id = v.provider_id
  where e.status = v.before_status and e.starts_at = v.before_at and not e.starts_at_tbd
    and e.visibility = 'public' and e.canonical_event_id is null and e.custom_league_id is null
    and not (coalesce(e.metadata, '{}'::jsonb) ?| array['official_postponement','official_schedule_window','official_cancellation','result'])
    and nullif(e.metadata->>'result_source_url','') is null
    and q.outcome = v.queue_status and (q.lease_until is null or q.lease_until < now())
    and not exists (
      select 1 from public.events other
      where other.id <> e.id and other.league_id = e.league_id
        and other.canonical_event_id is null and other.visibility = 'public' and other.custom_league_id is null
        and (other.starts_at at time zone v.timezone)::date = (v.after_at at time zone v.timezone)::date
        and (other.home_competitor_id, other.away_competitor_id) in ((h.id,a.id),(a.id,h.id))
    )
    and not exists (
      select 1 from public.provider_event_sources s where s.provider_key = v.source_key
        and s.external_id = v.source_id and s.event_id is distinct from e.id
    )
  order by e.id for update of e, q
), proof as (
  select eligible.*, jsonb_strip_nulls(jsonb_build_object(
    'source_url', source_url, 'corroborating_url', corroborating_url, 'original_start', before_at,
    'replacement_start', case when after_at <> before_at then after_at end,
    'replacement_timezone', timezone, 'reason', reason, 'checked_at', now()
  )) as evidence
  from eligible
), patched as (
  update public.events e
  set status = p.after_status, starts_at = p.after_at, timezone = p.timezone,
    version = e.version + 1, updated_at = now(), last_checked_at = now(),
    metadata = (coalesce(e.metadata,'{}'::jsonb) - 'reconciliation') || case p.after_status
      when 'scheduled' then jsonb_build_object('official_postponement',p.evidence,'starts_at_precision','exact')
      when 'cancelled' then jsonb_build_object('official_cancellation',p.evidence)
      else jsonb_build_object('result',p.result,'result_source_url',p.source_url,'result_verified_at',now())
        || case when p.before_at <> p.after_at then jsonb_build_object('official_postponement',p.evidence) else '{}'::jsonb end
    end
  from proof p where e.id = p.id
  returning p.*
), resolved as (
  update private.event_reconciliation_queue q set outcome = 'resolved', lease = null, lease_until = null
  from patched p where q.event_id = p.id
), history as (
  insert into public.event_status_history (event_id, old_status, new_status, old_starts_at, new_starts_at, source)
  select id, before_status, after_status, before_at, after_at, source_key from patched
)
insert into public.provider_event_sources
  (event_id, provider_key, external_id, sport_key, provider_league_id, normalized_title,
   starts_at, status, source_confidence, metadata)
select id, source_key, source_id, split_part(provider_id, ':', 1), source_league, lower(title),
  after_at, after_status, 'official', evidence || jsonb_strip_nulls(jsonb_build_object('result',result))
from patched
on conflict (provider_key, external_id) do nothing;
