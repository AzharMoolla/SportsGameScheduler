import { useEffect, useState } from 'react'
import { secondarySports } from '../domain/sports'
import { getPublicScheduleClient } from '../lib/supabase'

export type SportCoverage = { sport_key: string; upcoming_count: number; timed_count: number; next_starts_at: string | null }
let cache: { at: number; rows: SportCoverage[] } | undefined
let pending: Promise<SportCoverage[]> | undefined
export function coverageForSport(rows: SportCoverage[], sportKey: string): SportCoverage | undefined {
  const keys = sportKey === 'custom' ? new Set(secondarySports.map(sport => sport.canonicalSportKey)) : new Set([sportKey])
  const included = rows.filter(row => keys.has(row.sport_key))
  if (!included.length) return undefined
  return { sport_key: sportKey, upcoming_count: included.reduce((n, row) => n + Number(row.upcoming_count), 0),
    timed_count: included.reduce((n, row) => n + Number(row.timed_count), 0),
    next_starts_at: included.map(row => row.next_starts_at).filter((date): date is string => Boolean(date)).sort()[0] ?? null }
}
async function loadCoverage() {
  if (cache && Date.now() - cache.at < 300000) return cache.rows
  pending ??= (async () => {
    const client = await getPublicScheduleClient()
    if (!client) throw new Error('Schedule coverage unavailable')
    const { data, error } = await client.rpc('public_sport_coverage', {}, { get: true })
    if (error) throw error
    const rows = (data ?? []) as SportCoverage[]
    cache = { at: Date.now(), rows }
    return rows
  })().finally(() => { pending = undefined })
  return pending
}
export function useSportCoverage() {
  const [state, setState] = useState({ rows: cache?.rows ?? [], loading: !cache, error: false })
  useEffect(() => {
    let cancelled = false
    const refresh = () => loadCoverage().then(rows => { if (!cancelled) setState({ rows, loading: false, error: false }) })
      .catch(() => { if (!cancelled) setState(current => ({ ...current, loading: false, error: true })) })
    void refresh()
    const timer = setInterval(refresh, 300000)
    return () => { cancelled = true; clearInterval(timer) }
  }, [])
  return state
}
