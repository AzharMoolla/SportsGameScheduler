// Provider status is authoritative. A recent unconfirmed start stays visible for a
// day without being labelled live. Bound stale live flags so abandoned provider
// records cannot stay in upcoming discovery indefinitely (including multi-day sports).
// The past-but-still-shown window on its own: live games, finals from the last 48h, and
// scheduled games that only just started. Split out so a sport with hundreds of recent results
// cannot crowd upcoming fixtures out of a row-limited query (see useSportSchedule).
export function recentVisibilityClauses(now = Date.now()) {
  return `and(status.eq.live,starts_at.gte.${new Date(now - 7 * 86400_000).toISOString()}),and(status.eq.finished,completed_at.gte.${new Date(now - 48 * 3600_000).toISOString()}),and(status.eq.scheduled,starts_at.gte.${new Date(now - 24 * 3600_000).toISOString()})`
}

export function scheduleVisibilityFilter(now = Date.now()) {
  return `starts_at.gte.${new Date(now).toISOString()},${recentVisibilityClauses(now)}`
}

export function finalResultText(status: string, metadata?: Record<string, unknown> | null): string | null {
  if (status !== 'finished') return null
  const result = metadata?.result as Record<string, unknown> | undefined
  const score = (value: unknown) => (typeof value === 'number' || typeof value === 'string') && /^\d+(?:\.\d+)?$/.test(String(value)) ? String(value) : null
  const home = score(result?.home_score)
  const away = score(result?.away_score)
  if (home === null || away === null) return 'Final result awaiting provider confirmation'
  const penaltiesHome = score(result?.home_penalties), penaltiesAway = score(result?.away_penalties)
  const penalties = penaltiesHome !== null && penaltiesAway !== null ? ` · Penalties: ${penaltiesHome}–${penaltiesAway}` : ''
  return `Final: ${typeof result?.home_team === 'string' ? result.home_team + ' ' : ''}${home} – ${typeof result?.away_team === 'string' ? result.away_team + ' ' : ''}${away}${penalties}`
}

export function displayedEventStatus(
  status: string,
  startsAt: Date | null,
  now = Date.now(),
  metadata?: Record<string, unknown> | null,
  liveObservedAt?: string | null,
): string {
  // A stale reconciliation flag must never override a final or other provider decision.
  const reconciliation = metadata?.reconciliation
  if ((status === 'live' || status === 'scheduled') && reconciliation && typeof reconciliation === 'object'
    && 'state' in reconciliation && reconciliation.state === 'unconfirmed') return 'Status unconfirmed'
  if (status === 'live' && liveObservedAt !== undefined) {
    const observedAt = liveObservedAt ? Date.parse(liveObservedAt) : NaN
    if (!Number.isFinite(observedAt) || observedAt < now - 60 * 60_000 || observedAt > now + 5 * 60_000) {
      return 'Status unconfirmed'
    }
  }
  const start = startsAt?.getTime() ?? NaN
  return status === 'live' && (!Number.isFinite(start) || start < now - 7 * 86400_000)
    ? 'Status unconfirmed'
    : status.replaceAll('_', ' ')
}
