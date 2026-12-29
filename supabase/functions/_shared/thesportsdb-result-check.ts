import { normalizeTheSportsDbStatus } from './thesportsdb-status.ts'
import { theSportsDbStartsAt } from './thesportsdb-time.ts'

export type ResultCheck = {
  event_id: string
  external_id: string
  provider_league_id: string
  sport_key: string
  starts_at: string
  starts_at_tbd: boolean
  attempted_at: string
}

export function verifiedTheSportsDbTerminalStatus(
  check: ResultCheck,
  observations: Record<string, string | null>[],
): 'finished' | 'cancelled' | null {
  const matching = observations.filter(event =>
    event.idEvent === check.external_id && event.idLeague === check.provider_league_id)
  if (matching.length !== 1) return null

  const event = matching[0]
  const status = normalizeTheSportsDbStatus(event.strStatus, event.strPostponed)
  if (status !== 'finished' && status !== 'cancelled') return null

  const observed = theSportsDbStartsAt(event, check.sport_key)
  const storedStart = Date.parse(check.starts_at)
  if (!Number.isFinite(storedStart)) return null
  if (check.starts_at_tbd) {
    return event.dateEvent === new Date(storedStart).toISOString().slice(0, 10) ? status : null
  }
  return observed.iso && !observed.tbd && Date.parse(observed.iso) === storedStart ? status : null
}
