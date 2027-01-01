import { useEffect, useState } from 'react'
import { getPublicScheduleClient } from '../lib/supabase'
import { useNow } from '../lib/useNow'
import { getSport } from '../domain/sports'
import {
  ACTIVITY_EXCLUDED_STATUSES, ACTIVITY_FUTURE_MS, ACTIVITY_PAGE_OFFSETS,
  ACTIVITY_PAGE_SIZE, ACTIVITY_RECENT_MS, ACTIVITY_SELECT, ACTIVITY_SNAPSHOT_MS,
} from '../lib/publicActivity'

export type ActivityEvent = { id: string; title: string; startsAt: Date; sportKey: string; leagueName: string; status: string; startsAtTbd: boolean; metadata: Record<string, unknown> }
let cache: { fetchedAt: number; events: ActivityEvent[] } | undefined
let pending: Promise<ActivityEvent[]> | undefined

type ActivityRow = {
  id: string; title: string; starts_at: string; starts_at_tbd: boolean; status: string; round: string | null
  sports: { key: string } | null; leagues: { name: string } | null
}

async function sharedActivityPage(offset: number, now: number): Promise<ActivityRow[] | null> {
  if (typeof window === 'undefined' || window.location.hostname !== 'silbosports.com') return null
  try {
    const slot = Math.floor(now / ACTIVITY_SNAPSHOT_MS)
    const response = await fetch('/api/data/sport-activity?offset=' + offset + '&slot=' + slot, { credentials: 'omit', signal: AbortSignal.timeout(12_000) })
    if (response.ok && response.headers.get('content-type')?.includes('application/json')) {
      const rows: unknown = await response.json()
      if (Array.isArray(rows)) return rows
    }
  } catch { /* The existing public query can still serve the page. */ }
  return null
}

export async function collectActivityPages(read: (offset: number) => Promise<ActivityRow[] | null>) {
  const rows: ActivityRow[] = []
  for (const offset of ACTIVITY_PAGE_OFFSETS) {
    const page = await read(offset)
    if (page === null) return null
    rows.push(...page)
    if (page.length < ACTIVITY_PAGE_SIZE) break
  }
  return rows
}

async function loadActivity(): Promise<ActivityEvent[]> {
  if (cache && Date.now() - cache.fetchedAt < 300000) return cache.events
  if (pending) return pending
  pending = (async () => {
    const client = await getPublicScheduleClient()
    if (!client) return []
    const events: ActivityEvent[] = []
    const seen = new Set<string>()
    const now = Date.now()
    const source = async (offset: number) => {
      const { data, error } = await client.from('events')
        .select(ACTIVITY_SELECT)
        .eq('visibility', 'public').is('canonical_event_id', null).not('status', 'in', ACTIVITY_EXCLUDED_STATUSES)
        .gte('starts_at', new Date(now - ACTIVITY_RECENT_MS).toISOString())
        .lte('starts_at', new Date(now + ACTIVITY_FUTURE_MS).toISOString())
        .order('starts_at').order('id').range(offset, offset + ACTIVITY_PAGE_SIZE - 1)
      if (error) throw error
      return (data ?? []) as unknown as ActivityRow[]
    }
    const rows = await collectActivityPages(offset => sharedActivityPage(offset, now))
      ?? await collectActivityPages(source) ?? []
    for (const row of rows) {
      if (!row.sports?.key || !Number.isFinite(Date.parse(row.starts_at)) || seen.has(row.id)) continue
      seen.add(row.id)
      events.push({
        id: row.id, title: row.title, startsAt: new Date(row.starts_at), startsAtTbd: row.starts_at_tbd,
        status: row.status, metadata: row.round ? { round: row.round } : {},
        sportKey: row.sports.key, leagueName: row.leagues?.name ?? '',
      })
    }
    cache = { fetchedAt: Date.now(), events }
    return events
  })().finally(() => { pending = undefined })
  return pending
}

export function isPromotableEvent(event: ActivityEvent, now: number) {
  const start = event.startsAt.getTime()
  return !event.startsAtTbd && !['finished', 'cancelled', 'postponed'].includes(event.status)
    && start >= now - ACTIVITY_RECENT_MS && start <= now + ACTIVITY_FUTURE_MS
}

// Explicit, source-verified season window. A calendar date alone never qualifies a promo.
export function isMlbPostseason(event: ActivityEvent, now: number) {
  return event.sportKey === 'baseball' && /^(MLB|Major League Baseball)$/i.test(event.leagueName)
    && now >= Date.parse('2026-09-29T00:00:00-04:00') && now < Date.parse('2026-11-01T00:00:00-04:00')
    && event.startsAt.getTime() < Date.parse('2026-11-01T00:00:00-04:00') && isPromotableEvent(event, now)
}

export function eventHeat(event: ActivityEvent, now: number) {
  if (!isPromotableEvent(event, now)) return -1
  const hours = (event.startsAt.getTime() - now) / 3600000
  const urgent = hours <= 24 ? 40 : hours <= 72 ? 30 : hours <= 168 ? 15 : 0
  const major = /\b(final|championship|playoff|postseason|grand final|grand prix|major)\b/i.test(`${event.title} ${event.metadata.round ?? ''}`) ? 35 : 0
  return urgent + major + (isMlbPostseason(event, now) ? 100 : 0)
}

export function rankActiveSports(events: ActivityEvent[], now: number) {
  const groups = new Map<string, ActivityEvent[]>()
  for (const event of events.filter(event => isPromotableEvent(event, now))) {
    const group = groups.get(event.sportKey) ?? []; group.push(event); groups.set(event.sportKey, group)
  }
  return [...groups].map(([sportKey, fixtures]) => {
    const ranked = [...fixtures].sort((a,b) => eventHeat(b,now)-eventHeat(a,now) || a.startsAt.getTime()-b.startsAt.getTime())
    const feature = ranked[0]
    const playoffs = ranked.some(event => isMlbPostseason(event,now))
    const sport = getSport(sportKey)
    return { sportKey, fixtures, feature, score: eventHeat(feature,now), title: playoffs ? 'MLB Playoffs' : `${sport?.label ?? sportKey} this week`, bannerTitle: playoffs ? 'MLB Playoffs' : `${sport?.label ?? sportKey} Channel`, label: playoffs ? 'Postseason · October 2026' : 'Coming up', detail: playoffs ? 'Division Series and the road to the World Series. Follow the confirmed games.' : `${feature.leagueName}: ${feature.title}` }
  }).sort((a,b) => b.score-a.score || a.feature.startsAt.getTime()-b.feature.startsAt.getTime() || a.sportKey.localeCompare(b.sportKey))
}

export function useSportActivity() {
  const now = useNow()
  const [state, setState] = useState<{ events: ActivityEvent[]; loading: boolean; error: boolean }>({ events: cache?.events ?? [], loading: !cache, error: false })
  useEffect(() => {
    let cancelled = false
    const refresh = () => {
      if (document.visibilityState !== 'visible') return
      void loadActivity().then(events => {
        if (!cancelled) setState({ events, loading: false, error: false })
      }).catch(() => {
        if (!cancelled) setState({ events: [], loading: false, error: true })
      })
    }
    refresh()
    const timer = setInterval(refresh, 300000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      cancelled = true
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  return { ...state, events: state.events.filter(event=>isPromotableEvent(event,now)), ranked: rankActiveSports(state.events,now), now }
}
