import { canonicalEventId, loadEventIdentities } from '../lib/eventIdentity'
import { recentVisibilityClauses, scheduleVisibilityFilter } from '../lib/eventLifecycle'
import { canonicalLeagueId, expandLeagueIds } from '../lib/leagueIdentity'
import { isUnconfirmedMidnightPlaceholder } from '../../supabase/functions/_shared/thesportsdb-time'

import { fightDiscipline, type FightHistory } from '../lib/fightTiming'
import { approvedSportsImage } from '../lib/mediaRights'
import type { SupabaseClient } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import { getPublicScheduleClient, getSupabaseClient } from '../lib/supabase'
import { readCache, retryRead, writeCache } from '../lib/resilience'
import { WATCH_FIELDS, type WatchLinkRow } from './watchLinks'

function timeIsTbd(row: { starts_at: string | null; starts_at_tbd: boolean; provider_key?: string | null; metadata: Record<string, unknown> | null }, sportKey?: string | null) {
  return isUnconfirmedMidnightPlaceholder({ startsAt: row.starts_at, startsAtTbd: row.starts_at_tbd, providerKey: row.provider_key, sportKey, precision: typeof row.metadata?.starts_at_precision === 'string' ? row.metadata.starts_at_precision : null })
}

// Generic live read layer for any sport: leagues, upcoming events, and (for individual
// sports) the athlete roster — all from Supabase, gated by the public-read RLS policy.
// Keyed by CANONICAL sport key (soccer, basketball, motorsport, combat_sports, ...).

export type LiveLeague = { id: string; name: string; logoUrl: string | null }

export type LiveEvent = {
  id: string
  title: string
  startsAt: Date | null
  startsAtTbd: boolean
  status: string
  liveObservedAt?: string | null
  kind?: string | null
  metadata?: Record<string, unknown>
  leagueId: string | null
  leagueName: string
  sportKey: string | null
  venue: string | null
  participants?: EventParticipant[]
}

export type EventParticipant = {
  id: string
  name: string
  country: string | null
  kind: string
  role: string
  logoUrl: string | null
}

export type LivePlayer = { id: string; name: string; country: string | null; logoUrl: string | null }

export type SportSchedule = {
  leagues: LiveLeague[]
  events: LiveEvent[]
  loading: boolean
  configured: boolean
  lastUpdated: Date | null
}

type EventRow = {
  provider_key?: string | null
  id: string
  title: string
  starts_at: string | null
  starts_at_tbd: boolean
  status: string
  kind: string | null
  metadata: Record<string, unknown> | null
  league_id: string | null
  updated_at: string | null
  last_checked_at: string | null
  venues: { name: string } | null
  leagues: { name: string; logo_url: string | null } | null
}

type EventCompetitorRow = {
  event_id: string
  role: string
  competitors: { id: string; name: string; country: string | null; kind: string; logo_url: string | null } | null
}

type ScheduleState = {
  forKey: string
  leagues: LiveLeague[]
  events: LiveEvent[]
  configured: boolean
  lastUpdated: Date | null
}

const SYSTEM_LEAGUE_NAME_PATTERNS = [
  /^_/,
  /\bdefunct\b/i,
  /\bdeprecated\b/i,
  /\bplaceholder\b/i,
  /\bunknown\b/i,
  /\btbd\b/i,
]

export function isPublicLeagueName(name: string | null | undefined) {
  const trimmed = name?.trim()
  if (!trimmed) return false
  return !SYSTEM_LEAGUE_NAME_PATTERNS.some((pattern) => pattern.test(trimmed))
}

function publicLeagueName(name: string | null | undefined) {
  return isPublicLeagueName(name) ? name!.trim() : ''
}

// Serializable mirror of LiveEvent for the localStorage cache (Date → ISO string round-trip).
type CachedEvent = Omit<LiveEvent, 'startsAt'> & { startsAt: string | null }
type CachedSchedule = { leagues: LiveLeague[]; events: CachedEvent[]; lastUpdated: string | null }

function toCachedEvent(e: LiveEvent): CachedEvent {
  return { ...e, startsAt: e.startsAt ? e.startsAt.toISOString() : null }
}
function fromCachedEvent(e: CachedEvent): LiveEvent {
  const liveObservedAt = e.liveObservedAt === undefined && e.metadata?.source_endpoint ? null : e.liveObservedAt
  return { ...e, liveObservedAt, startsAt: e.startsAt ? new Date(e.startsAt) : null }
}

function cachedScheduleToState(canonicalSportKey: string, cached: CachedSchedule): ScheduleState {
  return {
    forKey: canonicalSportKey,
    leagues: cached.leagues,
    events: cached.events.map(fromCachedEvent),
    configured: true,
    lastUpdated: cached.lastUpdated ? new Date(cached.lastUpdated) : null,
  }
}

async function loadEventParticipants(supabase: Pick<SupabaseClient, 'from'>, eventIds: string[]) {
  const eventCompetitors = new Map<string, EventParticipant[]>()
  if (!eventIds.length) return eventCompetitors
  const competitorRows = (await retryRead(() =>
    supabase
      .from('event_competitors')
      .select('event_id, role, competitors(id, name, country, kind, logo_url)')
      .in('event_id', eventIds),
  )) as unknown as EventCompetitorRow[] | null
  for (const row of competitorRows ?? []) {
    if (!row.competitors) continue
    const current = eventCompetitors.get(row.event_id) ?? []
    current.push({
      id: row.competitors.id,
      name: row.competitors.name,
      country: row.competitors.country,
      kind: row.competitors.kind,
      role: row.role,
      logoUrl: approvedSportsImage(row.competitors.logo_url, row.competitors.name),
    })
    eventCompetitors.set(row.event_id, current)
  }
  return eventCompetitors
}

export function useSportSchedule(canonicalSportKey: string): SportSchedule {
  // Store the key the data was loaded for; derive `loading` instead of setting state
  // synchronously in the effect (which triggers cascading renders).
  const [state, setState] = useState<ScheduleState>({ forKey: '', leagues: [], events: [], configured: true, lastUpdated: null })

  useEffect(() => {
    let cancelled = false
    const cacheKey = `schedule:${canonicalSportKey}`

    // Stale-while-revalidate: paint the last good board immediately so a cold load or a transient
    // refresh failure is never a blank "no events" screen. The network result replaces it below.
    const cached = readCache<CachedSchedule>(cacheKey)
    if (cached) {
      queueMicrotask(() => {
        if (cancelled) return
        setState(cachedScheduleToState(canonicalSportKey, cached))
      })
    }

    getPublicScheduleClient().then(async (supabase) => {
      if (!supabase) {
        if (!cancelled && !cached) setState({ forKey: canonicalSportKey, leagues: [], events: [], configured: false, lastUpdated: null })
        return
      }

      let leaguesData: Array<{ id: string; name: string; country?: string | null; logo_url: string | null }> | null = null
      let eventRows: EventRow[] | null = null
      let leaguesReadFailed = false
      let eventsReadFailed = false
      try {
        leaguesData = (await retryRead(() =>
          supabase
            .from('leagues')
            .select('id, name, country, logo_url, sports!inner(key)')
            .eq('sports.key', canonicalSportKey)
            .eq('is_public', true)
            .order('display_rank', { ascending: true })
            .order('name'),
        )) as Array<{ id: string; name: string; logo_url: string | null }> | null
      } catch {
        leaguesReadFailed = true
      }
      try {
        // Upcoming and recent are fetched separately on purpose. A single ascending,
        // row-limited query lets past games fill the whole budget: basketball alone had ~690
        // results inside the recent window against a limit of 250, so every upcoming fixture
        // was pushed out and the page reported "0 upcoming".
        const nowIso = new Date().toISOString()
        const SCHEDULE_SELECT =
          'id, title, starts_at, starts_at_tbd, provider_key, status, kind, metadata, league_id, updated_at, last_checked_at, venues(name), leagues(name, logo_url), sports!inner(key)'
        const [upcomingRows, recentRows] = await Promise.all([
          retryRead(() =>
            supabase
              .from('events')
              .select(SCHEDULE_SELECT)
              .eq('sports.key', canonicalSportKey)
              .eq('visibility', 'public').is('canonical_event_id', null)
              .gte('starts_at', nowIso)
              .order('starts_at', { ascending: true })
              .limit(250),
          ) as Promise<EventRow[] | null>,
          retryRead(() =>
            supabase
              .from('events')
              .select(SCHEDULE_SELECT)
              .eq('sports.key', canonicalSportKey)
              .eq('visibility', 'public').is('canonical_event_id', null)
              .lt('starts_at', nowIso)
              .or(recentVisibilityClauses())
              .order('starts_at', { ascending: false })
              .limit(60),
          ) as Promise<EventRow[] | null>,
        ])
        // Recent comes back newest-first; reverse so the merged list stays ascending.
        // De-duplicate by id: the two queries are disjoint by starts_at against a live database,
        // but nothing structurally guarantees a row cannot appear in both, and a repeat would
        // render the same event twice with a duplicate React key.
        const merged = [...(recentRows ?? []).reverse(), ...(upcomingRows ?? [])]
        eventRows = [...new Map(merged.map(row => [row.id, row])).values()]
      } catch {
        eventsReadFailed = true
      }
      if (leaguesReadFailed && eventsReadFailed) {
        if (!cancelled && cached) setState(cachedScheduleToState(canonicalSportKey, cached))
        return
      }
      if (cancelled) return

      const cachedLeagues = cached?.leagues ?? []
      const baseLeagues = leaguesReadFailed
        ? cachedLeagues.map((league) => ({ id: league.id, name: league.name, logo_url: league.logoUrl }))
        : (leaguesData ?? [])
      const allLeagues: LiveLeague[] = baseLeagues
        .filter((l) => isPublicLeagueName(l.name))
        .map((l) => {
          const country = 'country' in l && typeof l.country === 'string' ? l.country : null
          const ambiguous = country && baseLeagues.some(other => canonicalLeagueId(other.id) !== canonicalLeagueId(l.id) && other.name.trim().toLowerCase() === l.name.trim().toLowerCase())
          return { id: l.id, name: `${l.name.trim()}${ambiguous ? ` · ${country}` : ''}`, logoUrl: approvedSportsImage(l.logo_url) }
        })
      const leagueNames = new Map(allLeagues.map((l) => [l.id, l.name]))
      const leagueLogos = new Map(allLeagues.map((l) => [l.id, l.logoUrl]))
      const visibleLeagueIds = new Set(leagueNames.keys())

      const rows = (eventRows ?? []) as EventRow[]
      for (const row of rows) {
        if (!row.league_id || !isPublicLeagueName(row.leagues?.name)) continue
        if (!leagueNames.has(row.league_id)) leagueNames.set(row.league_id, row.leagues!.name.trim())
        if (!leagueLogos.has(row.league_id)) leagueLogos.set(row.league_id, row.leagues!.logo_url)
        visibleLeagueIds.add(row.league_id)
      }
      const eventIds = rows.map((row) => row.id)
      let eventCompetitors = new Map<string, EventParticipant[]>()
      if (eventIds.length) {
        try {
          eventCompetitors = await loadEventParticipants(supabase, eventIds)
        } catch {
          eventCompetitors = new Map()
        }
      }
      const events: LiveEvent[] = rows
        .filter((row) => !row.league_id || visibleLeagueIds.has(row.league_id))
        .map((row) => ({
          id: row.id,
          title: row.title,
          startsAt: row.starts_at ? new Date(row.starts_at) : null,
          startsAtTbd: timeIsTbd(row, canonicalSportKey),
          status: row.status,
          liveObservedAt: row.provider_key === 'apisports' ? row.last_checked_at ?? null : undefined,
          kind: row.kind,
          metadata: row.metadata ?? {},
          leagueId: row.league_id,
          leagueName: (row.league_id && leagueNames.get(row.league_id)) || '',
          sportKey: canonicalSportKey,
          venue: row.venues?.name ?? null,
          participants: eventCompetitors.get(row.id) ?? [],
        }))

      const leagueIdsAlreadyListed = new Set(allLeagues.map((league) => league.id))
      const derivedLeagues: LiveLeague[] = [...leagueNames.entries()]
        .filter(([id]) => !leagueIdsAlreadyListed.has(id))
        .map(([id, name]) => ({ id, name, logoUrl: approvedSportsImage(leagueLogos.get(id) ?? null)}))
      const leagues = [...new Map([...allLeagues, ...derivedLeagues].map(league => [canonicalLeagueId(league.id), { ...league, id: canonicalLeagueId(league.id) }])).values()]
      for (const event of events) if (event.leagueId) event.leagueId = canonicalLeagueId(event.leagueId)

      // Keep the full public league catalogue visible. The UI separates leagues with fixtures
      // from supported leagues whose next schedule has not landed yet.
      // Freshness: the most recent change we ingested for this sport.
      let lastUpdated: Date | null = null
      for (const row of rows) {
        if (!row.updated_at) continue
        const t = new Date(row.updated_at)
        if (!lastUpdated || t > lastUpdated) lastUpdated = t
      }

      setState({ forKey: canonicalSportKey, leagues, events, configured: true, lastUpdated })
      // Cache only a real, non-empty result so a transient empty never poisons the fallback.
      if (events.length || leagues.length) {
        writeCache<CachedSchedule>(cacheKey, {
          leagues,
          events: events.map(toCachedEvent),
          lastUpdated: lastUpdated ? lastUpdated.toISOString() : null,
        })
      }
    })

    return () => {
      cancelled = true
    }
  }, [canonicalSportKey])

  const loading = state.forKey !== canonicalSportKey
  return {
    leagues: loading ? [] : state.leagues,
    events: loading ? [] : state.events,
    loading,
    configured: state.configured,
    lastUpdated: loading ? null : state.lastUpdated,
  }
}

type MyEventRow = {
  provider_key?: string | null
  updated_at: string
  version: number
  id: string
  title: string
  starts_at: string | null
  starts_at_tbd: boolean
  status: string
  kind: string | null
  metadata: Record<string, unknown> | null
  league_id: string | null
  venues: { name: string } | null
  sports: { key: string } | null
  leagues: { name: string } | null
}

const MY_EVENT_SELECT =
  'id, title, starts_at, starts_at_tbd, provider_key, updated_at, version, status, kind, metadata, league_id, venues(name), sports(key), leagues(name)'

function mapMyEvent(row: MyEventRow): LiveEvent {
  return {
    id: row.id,
    title: row.title,
    startsAt: row.starts_at ? new Date(row.starts_at) : null,
    startsAtTbd: timeIsTbd(row, row.sports?.key),
    status: row.status,
    kind: row.kind,
    metadata: { ...row.metadata, updated_at: row.updated_at, version: row.version },
    leagueId: row.league_id ? canonicalLeagueId(row.league_id) : null,
    leagueName: publicLeagueName(row.leagues?.name),
    sportKey: row.sports?.key ?? null,
    venue: row.venues?.name ?? null,
  }
}

// The unified personal schedule: upcoming events across ALL sports for the leagues and
// competitors the user follows (DB uuid follows). World Cup team follows are handled separately
// by the planner. Returns a de-duplicated, time-sorted list.
export function useMyEvents(
  leagueIds: string[],
  competitorIds: string[],
  savedEventIds: string[] = [],
): { events: LiveEvent[]; loading: boolean; configured: boolean; error?: string } {
  const leagueKey = [...leagueIds].sort().join(',')
  const competitorKey = [...competitorIds].sort().join(',')
  const [state, setState] = useState<{ forKey: string; events: LiveEvent[]; configured: boolean; error?: string }>({
    forKey: 'init',
    events: [],
    configured: true,
  })
  const eventKey = [...savedEventIds].sort().join(',')
  const queryKey = `${leagueKey}|${competitorKey}|${eventKey}`
  const [refreshRevision, setRefreshRevision] = useState(0)

  useEffect(() => {
    if (!leagueKey && !competitorKey && !eventKey) return
    const refresh = () => {
      if (document.visibilityState === 'visible') setRefreshRevision(value => value + 1)
    }
    const timer = setInterval(refresh, 5 * 60_000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [leagueKey, competitorKey, eventKey])

  useEffect(() => {
    let cancelled = false

    getSupabaseClient().then(async (supabase) => {
      if (cancelled) return
      // No follows yet: resolve to an empty schedule (async, never a synchronous setState).
      if (!leagueIds.length && !competitorIds.length && !savedEventIds.length) {
        setState({ forKey: queryKey, events: [], configured: true })
        return
      }
      if (!supabase) {
        setState({ forKey: queryKey, events: [], configured: false })
        return
      }
      const visibilityFilter = scheduleVisibilityFilter()
      const byId = new Map<string, LiveEvent>()

      try {
        await loadEventIdentities(supabase)
        if (savedEventIds.length) {
          // Explicit saves remain accessible as archive records after ordinary listings expire.
          const rows = await retryRead(() => supabase.from('events').select(MY_EVENT_SELECT).in('id', savedEventIds.map(canonicalEventId)).eq('visibility', 'public').is('canonical_event_id', null).order('starts_at')) as unknown as MyEventRow[] | null
          for (const row of rows ?? []) byId.set(row.id, mapMyEvent(row))
        }
        if (leagueIds.length) {
          const data = (await retryRead(() =>
            supabase
              .from('events')
              .select(MY_EVENT_SELECT)
              .in('league_id', expandLeagueIds(leagueIds))
              .eq('visibility', 'public').is('canonical_event_id', null)

              .or(visibilityFilter)
              .order('starts_at', { ascending: true })
              .limit(300),
          )) as unknown as MyEventRow[] | null
          for (const row of data ?? []) byId.set(row.id, mapMyEvent(row))
        }

        if (competitorIds.length) {
          const links = (await retryRead(() =>
            supabase.from('event_competitors').select('event_id').in('competitor_id', competitorIds),
          )) as { event_id: string }[] | null
          const eventIds = [...new Set((links ?? []).map((l) => canonicalEventId(l.event_id)))]
          for (let i = 0; i < eventIds.length; i += 200) {
            const data = (await retryRead(() =>
              supabase
                .from('events')
                .select(MY_EVENT_SELECT)
                .in('id', eventIds.slice(i, i + 200))
                .eq('visibility', 'public').is('canonical_event_id', null)

                .or(visibilityFilter)
                .order('starts_at', { ascending: true }),
            )) as unknown as MyEventRow[] | null
            for (const row of data ?? []) byId.set(row.id, mapMyEvent(row))
          }
        }
      } catch {
        // Every retry failed — leave the previously loaded schedule on screen rather than wiping
        // it to empty. The next visible refresh or follow change retries this read.
        if (!cancelled) setState(previous => ({ ...previous, forKey: queryKey, error: 'Could not refresh sports events. Reopen this page to retry.' }))
        return
      }

      if (cancelled) return
      try {
        const eventIds = [...byId.keys()]
        const participants = await loadEventParticipants(supabase, eventIds)
        for (const [eventId, eventParticipants] of participants) {
          const event = byId.get(eventId)
          if (event) byId.set(eventId, { ...event, participants: eventParticipants })
        }
      } catch {
        // Participant context is additive; followed schedules should still render without it.
      }
      if (cancelled) return
      const events = [...byId.values()].sort(
        (a, b) => (a.startsAt?.getTime() ?? Infinity) - (b.startsAt?.getTime() ?? Infinity),
      )
      setState({ forKey: queryKey, events, configured: true })
    })

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryKey, refreshRevision])

  const loading = state.forKey !== queryKey
  return { events: loading ? [] : state.events, loading, configured: state.configured, error: state.error }
}

export type EventCompetitor = { id: string; name: string; country: string | null; kind: string | null; role: string; logoUrl: string | null }
export type EventBroadcast = { country: string; channel: string; streamUrl: string | null; kind: string }
export type EventBout = {
  id: string
  order: number | null
  weightClass: string | null
  scheduledRounds: number | null
  estimatedStartAt: Date | null
  estimatedEndAt: Date | null
  status: string
  metadata: Record<string, unknown>
  redCorner: EventCompetitor | null
  blueCorner: EventCompetitor | null
}
export type EventDetail = LiveEvent & {
  fighterHistory?: Record<string, FightHistory[]>
  leagueId: string | null
  venueCity: string | null
  venueCountry: string | null
  kind: string | null
  metadata: Record<string, unknown>
  competitors: EventCompetitor[]
  bouts: EventBout[]
  broadcasts: EventBroadcast[]
  exactWatchRows?: WatchLinkRow[]
}

type EventDetailRow = Omit<EventRow, 'updated_at' | 'leagues'> & {
  canonical_event_id: string | null
  venues: { name: string; city: string | null; country: string | null } | null
  sports: { key: string } | null
  leagues: { name: string } | null
  event_competitors: Omit<EventCompetitorRow, 'event_id'>[]
  broadcasts: Array<{
    country: string
    channel: string
    stream_url: string | null
    kind: string
    source_key: string | null
    last_checked_at: string | null
  }>
  watch_links?: WatchLinkRow[]
  event_bouts: Array<{
    id: string
    bout_order: number | null
    weight_class: string | null
    red_corner_competitor_id: string | null
    blue_corner_competitor_id: string | null
    scheduled_rounds: number | null
    est_start_window: string | null
    status: string
    metadata: Record<string, unknown> | null
  }>
}

const EVENT_WATCH_LIMIT = 1000

// Full single-event read for the event detail page (the target of calendar "View" links).
export function useEvent(eventId: string | undefined, liveUpdates = false): { event: EventDetail | null; loading: boolean; configured: boolean; error?: string } {
  const [revision, setRevision] = useState(0)
  const [state, setState] = useState<{ forKey: string; event: EventDetail | null; configured: boolean; error?: string }>({
    forKey: 'init',
    event: null,
    configured: true,
  })
  const shouldPoll = liveUpdates && state.event?.sportKey === 'combat_sports' && state.event.status !== 'finished'
  useEffect(() => {
    if (!shouldPoll || !eventId) return
    const timer = setInterval(() => { if (document.visibilityState === 'visible') setRevision(value => value + 1) }, 30_000)
    return () => clearInterval(timer)
  }, [eventId, shouldPoll])

  useEffect(() => {
    let cancelled = false
    const key = eventId ?? ''

    getSupabaseClient().then(async (supabase) => {
      if (cancelled) return
      if (!eventId) {
        setState({ forKey: key, event: null, configured: true })
        return
      }
      if (!supabase) {
        setState({ forKey: key, event: null, configured: false })
        return
      }
      const readEvent = (id: string) => retryRead(() =>
        supabase
          .from('events')
          .select(
            'id, canonical_event_id, title, starts_at, starts_at_tbd, provider_key, status, last_checked_at, league_id, kind, metadata,' +
            ' venues(name, city, country), sports(key), leagues(name),' +
            ' event_competitors(role, position, competitors(id, name, country, kind, logo_url)),' +
            ' broadcasts(country, channel, stream_url, kind, source_key, last_checked_at),' +
            ' event_bouts(id, bout_order, weight_class, red_corner_competitor_id, blue_corner_competitor_id, scheduled_rounds, est_start_window, status, metadata),' +
            ` watch_links(${WATCH_FIELDS})`,
          )
          .eq('id', id)
          .eq('watch_links.is_active', true)
          .order('id', { referencedTable: 'watch_links', ascending: true })
          .limit(EVENT_WATCH_LIMIT, { referencedTable: 'watch_links' })
          .order('position', { referencedTable: 'event_competitors', ascending: true })
          .order('bout_order', { referencedTable: 'event_bouts', ascending: true, nullsFirst: false })
          .maybeSingle(),
      ) as Promise<EventDetailRow | null>
      let row = await readEvent(canonicalEventId(eventId))
      // The database enforces one-hop aliases. A cold link needs only its exact target.
      if (!cancelled && row?.canonical_event_id) row = await readEvent(row.canonical_event_id)
      if (cancelled) return
      if (!row || row.canonical_event_id) {
        setState({ forKey: key, event: null, configured: true })
        return
      }
      const r = row
      const competitors: EventCompetitor[] = (r.event_competitors ?? []).flatMap(({ competitors: person, role }) =>
        person ? [{
          id: person.id,
          name: person.name,
          country: person.country,
          kind: person.kind,
          logoUrl: approvedSportsImage(person.logo_url, person.name),
          role,
        }] : [],
      )
      const rawBouts = r.event_bouts ?? []
      const boutCompetitorIds = [
        ...new Set(
          rawBouts.flatMap((b) => [b.red_corner_competitor_id, b.blue_corner_competitor_id]).filter((id): id is string => Boolean(id)),
        ),
      ]
      let boutCompetitors = new Map<string, EventCompetitor>()
      if (boutCompetitorIds.length) {
        const { data: people } = await supabase
          .from('competitors')
          .select('id, name, country, logo_url')
          .in('id', boutCompetitorIds)
        if (cancelled) return
        boutCompetitors = new Map(
          ((people ?? []) as unknown as Array<{ id: string; name: string; country: string | null; logo_url: string | null }>).map((person) => [
          person.id,
            { id: person.id, name: person.name, country: person.country, kind: 'person', logoUrl: approvedSportsImage(person.logo_url, person.name), role: 'fighter' },
          ]),
        )
      }
      const bouts: EventBout[] = rawBouts.map((bout) => {
        const [rangeStart, rangeEnd] = parsePostgresRange(bout.est_start_window)
        return {
          id: bout.id,
          order: bout.bout_order,
          weightClass: bout.weight_class,
          scheduledRounds: bout.scheduled_rounds,
          estimatedStartAt: rangeStart,
          estimatedEndAt: rangeEnd,
          status: bout.status,
          metadata: bout.metadata ?? {},
          redCorner: bout.red_corner_competitor_id ? boutCompetitors.get(bout.red_corner_competitor_id) ?? null : null,
          blueCorner: bout.blue_corner_competitor_id ? boutCompetitors.get(bout.blue_corner_competitor_id) ?? null : null,
        }
      })
      const fighterHistory: Record<string, FightHistory[]> = {}
      if (boutCompetitorIds.length) {
        const { data } = await supabase.rpc('fight_timing_history', { fighter_ids: boutCompetitorIds.slice(0,40) })
        for (const past of data ?? []) {
          const result = past.result ?? {}
          const roundSeconds = Number(past.metadata?.round_seconds ?? (fightDiscipline(r.leagues?.name ?? '',r.metadata ?? undefined) === 'boxing' ? 180 : 300))
          const history: FightHistory = { scheduledRounds: Number(past.scheduled_rounds), roundSeconds,
            durationSeconds: typeof result.duration_seconds === 'number' ? result.duration_seconds : undefined,
            roundsFought: typeof result.rounds_fought === 'number' ? result.rounds_fought : typeof result.finish_round === 'number' ? result.finish_round : undefined,
            method: typeof result.method === 'string' ? result.method : undefined }
          ;(fighterHistory[past.fighter_id] ??= []).push(history)
        }
      }
      if (cancelled) return
      const broadcasts: EventBroadcast[] = (r.broadcasts ?? []).filter(b => b.source_key !== 'thesportsdb' ||
        (b.last_checked_at && Date.parse(b.last_checked_at) >= Date.now() - 48 * 3600_000)).map((b) => ({
        country: b.country,
        channel: b.channel,
        streamUrl: b.stream_url,
        kind: b.kind,
      }))
      setState({
        forKey: key,
        configured: true,
        event: {
          id: r.id,
          title: r.title,
          startsAt: r.starts_at ? new Date(r.starts_at) : null,
          startsAtTbd: timeIsTbd(r, r.sports?.key),
          status: r.status,
          liveObservedAt: r.provider_key === 'apisports' ? r.last_checked_at ?? null : undefined,
          kind: r.kind,
          metadata: r.metadata ?? {},
          leagueId: r.league_id,
          leagueName: publicLeagueName(r.leagues?.name),
          sportKey: r.sports?.key ?? null,
          venue: r.venues?.name ?? null,
          venueCity: r.venues?.city ?? null,
          venueCountry: r.venues?.country ?? null,
          competitors,
          bouts,
          fighterHistory,
          broadcasts,
          exactWatchRows: r.watch_links && r.watch_links.length < EVENT_WATCH_LIMIT ? r.watch_links : undefined,
        },
      })
    }).catch(() => { if (!cancelled) setState(previous => ({ ...previous, forKey: key, event: previous.forKey === key ? previous.event : null, error: 'Please check your connection and reload. Your saved schedule is preserved.' })) })

    return () => {
      cancelled = true
    }
  }, [eventId, revision])

  const loading = state.forKey !== (eventId ?? '')
  return { event: loading ? null : state.event, loading, configured: state.configured, error: state.error }
}

function parsePostgresRange(range: string | null): [Date | null, Date | null] {
  if (!range) return [null, null]
  const match = range.match(/^[[(]"?([^",)]*)"?,"?([^",)]*)"?[\])]$/)
  if (!match) return [null, null]
  const start = match[1] ? new Date(match[1]) : null
  const end = match[2] ? new Date(match[2]) : null
  return [start && Number.isFinite(start.getTime()) ? start : null, end && Number.isFinite(end.getTime()) ? end : null]
}

export type LeagueInfo = { id: string; name: string; sportKey: string | null; country: string | null; logoUrl: string | null }

// League detail: the league + its upcoming events (target of /leagues/:id).
export function useLeague(leagueId: string | undefined): {
  league: LeagueInfo | null
  events: LiveEvent[]
  loading: boolean
  configured: boolean
} {
  const [state, setState] = useState<{ forKey: string; league: LeagueInfo | null; events: LiveEvent[]; configured: boolean }>({
    forKey: 'init',
    league: null,
    events: [],
    configured: true,
  })

  useEffect(() => {
    let cancelled = false
    const key = leagueId ?? ''
    getSupabaseClient().then(async (supabase) => {
      if (cancelled) return
      if (!leagueId) {
        setState({ forKey: key, league: null, events: [], configured: true })
        return
      }
      if (!supabase) {
        setState({ forKey: key, league: null, events: [], configured: false })
        return
      }
      const visibilityFilter = scheduleVisibilityFilter()
      const [{ data: leagueRow }, { data: eventRows }] = await Promise.all([
        supabase.from('leagues').select('id, name, country, logo_url, is_public, sports(key)').eq('id', canonicalLeagueId(leagueId)).eq('is_public', true).maybeSingle(),
        supabase
          .from('events')
          .select(MY_EVENT_SELECT)
          .in('league_id', expandLeagueIds([leagueId]))
          .eq('visibility', 'public').is('canonical_event_id', null)

          .or(visibilityFilter)
          .order('starts_at', { ascending: true })
          .limit(200),
      ])
      if (cancelled) return
      if (!leagueRow) {
        setState({ forKey: key, league: null, events: [], configured: true })
        return
      }
      const r = leagueRow as unknown as { id: string; name: string; country: string | null; logo_url: string | null; sports: { key: string } | null }
      if (!isPublicLeagueName(r.name)) {
        setState({ forKey: key, league: null, events: [], configured: true })
        return
      }
      setState({
        forKey: key,
        configured: true,
        league: { id: r.id, name: r.name.trim(), sportKey: r.sports?.key ?? null, country: r.country, logoUrl: approvedSportsImage(r.logo_url)},
        events: ((eventRows ?? []) as unknown as MyEventRow[]).map(mapMyEvent),
      })
    })
    return () => {
      cancelled = true
    }
  }, [leagueId])

  const loading = state.forKey !== (leagueId ?? '')
  return { league: loading ? null : state.league, events: loading ? [] : state.events, loading, configured: state.configured }
}

export type CompetitorInfo = { id: string; name: string; sportKey: string | null; country: string | null; logoUrl: string | null; kind: string }

// Team/player detail: the competitor + their upcoming events (target of /teams/:id).
export function useCompetitor(competitorId: string | undefined): {
  competitor: CompetitorInfo | null
  events: LiveEvent[]
  loading: boolean
  configured: boolean
  error?: string
} {
  const [state, setState] = useState<{ forKey: string; competitor: CompetitorInfo | null; events: LiveEvent[]; configured: boolean; error?: string }>({
    forKey: 'init',
    competitor: null,
    events: [],
    configured: true,
  })

  useEffect(() => {
    let cancelled = false
    const key = competitorId ?? ''
    getSupabaseClient().then(async (supabase) => {
      if (cancelled) return
      if (!competitorId) {
        setState({ forKey: key, competitor: null, events: [], configured: true })
        return
      }
      if (!supabase) {
        setState({ forKey: key, competitor: null, events: [], configured: false })
        return
      }
      const { data: row } = await supabase
        .from('competitors')
        .select('id, name, country, logo_url, kind, sports(key)')
        .eq('id', competitorId)
        .maybeSingle()
      if (cancelled) return
      if (!row) {
        setState({ forKey: key, competitor: null, events: [], configured: true })
        return
      }
      const c = row as unknown as { id: string; name: string; country: string | null; logo_url: string | null; kind: string; sports: { key: string } | null }

      await loadEventIdentities(supabase)
      const { data: links } = await supabase.from('event_competitors').select('event_id').eq('competitor_id', competitorId)
      const eventIds = [...new Set((links ?? []).map((l) => canonicalEventId(l.event_id as string)))]
      const visibilityFilter = scheduleVisibilityFilter()
      const byId = new Map<string, LiveEvent>()
      for (let i = 0; i < eventIds.length; i += 200) {
        const { data } = await supabase
          .from('events')
          .select(MY_EVENT_SELECT)
          .in('id', eventIds.slice(i, i + 200))
          .eq('visibility', 'public').is('canonical_event_id', null)

          .or(visibilityFilter)
          .order('starts_at', { ascending: true })
        for (const e of (data ?? []) as unknown as MyEventRow[]) byId.set(e.id, mapMyEvent(e))
      }
      if (cancelled) return
      const events = [...byId.values()].sort((a, b) => (a.startsAt?.getTime() ?? Infinity) - (b.startsAt?.getTime() ?? Infinity))
      setState({
        forKey: key,
        configured: true,
        competitor: { id: c.id, name: c.name, sportKey: c.sports?.key ?? null, country: c.country, logoUrl: approvedSportsImage(c.logo_url, c.name), kind: c.kind },
        events,
      })
    }).catch(() => { if (!cancelled) setState(previous => ({ ...previous, forKey: key, competitor: previous.forKey === key ? previous.competitor : null, events: previous.forKey === key ? previous.events : [], error: 'Check your connection and reload to refresh this schedule.' })) })
    return () => {
      cancelled = true
    }
  }, [competitorId])

  const loading = state.forKey !== (competitorId ?? '')
  return { competitor: loading ? null : state.competitor, events: loading ? [] : state.events, loading, configured: state.configured, error: state.error }
}

export type LeagueTeam = { id: string; name: string; country: string | null }

// Teams that belong to a league (competitors.league_id), for the "follow your team" pills that
// appear under the league selector. Mirrors the roster read but scoped to one league's teams.
export function useLeagueTeams(leagueId: string | null): { teams: LeagueTeam[]; loading: boolean } {
  const [state, setState] = useState<{ forKey: string; teams: LeagueTeam[] }>({ forKey: '', teams: [] })

  useEffect(() => {
    let cancelled = false
    const key = leagueId ?? ''
    if (!leagueId) {
      queueMicrotask(() => {
        if (!cancelled) setState({ forKey: '', teams: [] })
      })
      return
    }

    getSupabaseClient().then(async (supabase) => {
      if (!supabase || cancelled) return
      try {
        const data = (await retryRead(() =>
          supabase
            .from('competitors')
            .select('id, name, country')
            .eq('league_id', leagueId)
            .eq('kind', 'team')
            .order('name')
            .limit(100),
        )) as LeagueTeam[] | null
        if (cancelled) return
        setState({ forKey: key, teams: data ?? [] })
      } catch {
        // Keep any previously loaded teams rather than clearing the pills on a transient failure.
        if (!cancelled && state.forKey !== key) setState({ forKey: key, teams: [] })
      }
    })

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leagueId])

  const loading = Boolean(leagueId) && state.forKey !== (leagueId ?? '')
  return { teams: loading ? [] : state.teams, loading }
}

export function useSportRoster(canonicalSportKey: string, enabled: boolean): { players: LivePlayer[]; loading: boolean } {
  const [state, setState] = useState<{ forKey: string; players: LivePlayer[] }>({ forKey: '', players: [] })

  useEffect(() => {
    if (!enabled) return
    let cancelled = false

    getSupabaseClient().then(async (supabase) => {
      if (!supabase) {
        if (!cancelled) setState({ forKey: canonicalSportKey, players: [] })
        return
      }
      const { data } = await supabase
        .from('competitors')
        .select('id, name, country, logo_url, sports!inner(key)')
        .eq('sports.key', canonicalSportKey)
        .eq('kind', 'person')
        .order('name')
        .limit(500)
      if (cancelled) return
      const players: LivePlayer[] = (data ?? []).map((p) => ({
        id: p.id,
        name: p.name,
        country: (p as unknown as { country: string | null }).country,
        logoUrl: approvedSportsImage((p as unknown as { logo_url: string | null }).logo_url, p.name),
      }))
      setState({ forKey: canonicalSportKey, players })
    })

    return () => {
      cancelled = true
    }
  }, [canonicalSportKey, enabled])

  const loading = enabled && state.forKey !== canonicalSportKey
  return { players: loading ? [] : state.players, loading }
}
