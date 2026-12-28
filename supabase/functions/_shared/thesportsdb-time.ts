// Shared TheSportsDB timestamp normalization and placeholder-midnight detection.
//
// Why this exists:
// 1. TheSportsDB often populates `strTimestamp = "YYYY-MM-DDT00:00:00"` AND `strTime = "00:00:00"`
//    for date-only motorsport sessions, golf rounds, snooker rounds, and darts day-cards whose real
//    session times are not yet published.
// 2. Conversely, a real 7:00 PM EST North American winter game (NHL, NBA, MLB, NFL, MLS) legitimately
//    occurs at `00:00:00Z` UTC, and carries either `strTimeLocal = "19:00:00"` (non-zero local time)
//    or `dateEventLocal !== dateEvent` (previous local calendar date).

export type TheSportsDbTimeFields = {
  strTimestamp?: string | null
  dateEvent?: string | null
  dateEventLocal?: string | null
  strTime?: string | null
  strTimeLocal?: string | null
  idHomeTeam?: string | null
  idAwayTeam?: string | null
  strHomeTeam?: string | null
  strAwayTeam?: string | null
}

// Individual / session / tour sports where TheSportsDB stamps date-only rounds at 00:00:00 UTC
// and where real events do not kick off at midnight UTC without an explicit non-zero local time.
const SESSION_OR_TOUR_SPORTS = new Set([
  'motorsport',
  'golf',
  'snooker',
  'darts',
  'tennis',
  'cycling',
  'athletics',
  'olympic_sports',
])

function isZeroOrEmptyTime(value: string | null | undefined): boolean {
  const trimmed = (value ?? '').trim()
  return !trimmed || /^00:00(?::00)?(?:\.0+)?(?:Z|\+00(?::00)?)?$/i.test(trimmed)
}

function parseUtcIso(rawTimestamp: string): string | null {
  const trimmed = rawTimestamp.trim().replace(' ', 'T')
  const withZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(trimmed) ? trimmed : `${trimmed}Z`
  const parsed = new Date(withZone)
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString()
}

export function isIsoMidnightUtc(iso: string | null | undefined): boolean {
  if (!iso) return false
  const parsed = new Date(iso)
  if (Number.isNaN(parsed.getTime())) return false
  return (
    parsed.getUTCHours() === 0 &&
    parsed.getUTCMinutes() === 0 &&
    parsed.getUTCSeconds() === 0
  )
}

export function isUnconfirmedMidnightPlaceholder(options: {
  startsAt: string | null | undefined
  startsAtTbd?: boolean | null
  providerKey?: string | null
  sportKey?: string | null
  hasMatchupTeams?: boolean
  precision?: string | null
}): boolean {
  if (options.startsAtTbd) return true
  if (options.precision === 'exact') return false
  if (options.precision === 'date') return true
  if (options.providerKey !== 'thesportsdb') return false
  if (!isIsoMidnightUtc(options.startsAt)) return false
  if (options.sportKey && SESSION_OR_TOUR_SPORTS.has(options.sportKey)) return true
  if (options.hasMatchupTeams === false) return true
  return false
}

export function theSportsDbStartsAt(
  ev: TheSportsDbTimeFields,
  sportKey?: string | null,
): { iso: string | null; tbd: boolean } {
  const hasExplicitLocalTime = Boolean(ev.strTimeLocal && !isZeroOrEmptyTime(ev.strTimeLocal))
  const localDateDiffers = Boolean(
    ev.dateEvent &&
      ev.dateEventLocal &&
      ev.dateEvent.trim() !== ev.dateEventLocal.trim(),
  )
  const hasExplicitUtcTime = Boolean(ev.strTime && !isZeroOrEmptyTime(ev.strTime))
  const hasMatchupTeams = Boolean((ev.idHomeTeam || ev.strHomeTeam) && (ev.idAwayTeam || ev.strAwayTeam))

  if (ev.strTimestamp) {
    const iso = parseUtcIso(ev.strTimestamp)
    if (!iso) return { iso: null, tbd: true }
    if (!isIsoMidnightUtc(iso)) return { iso, tbd: false }
    // Timestamp is 00:00:00Z. Determine whether it is a real 00:00Z game (e.g. 7:00 PM EST)
    // or an unconfirmed date-only placeholder.
    if (hasExplicitLocalTime || localDateDiffers || hasExplicitUtcTime) {
      return { iso, tbd: false }
    }
    if (ev.strTimeLocal && isZeroOrEmptyTime(ev.strTimeLocal)) {
      // Explicit 00:00:00 local + 00:00:00 UTC = unconfirmed placeholder in TheSportsDB.
      return { iso, tbd: true }
    }
    if (!ev.strTime || (sportKey && SESSION_OR_TOUR_SPORTS.has(sportKey)) || !hasMatchupTeams) {
      return { iso, tbd: true }
    }
    return { iso, tbd: false }
  }

  if (ev.dateEvent) {
    const time = hasExplicitUtcTime ? ev.strTime!.trim() : '00:00:00'
    const iso = parseUtcIso(`${ev.dateEvent.trim()}T${time}`)
    if (!iso) return { iso: null, tbd: true }
    // A local clock without its timezone cannot establish a UTC kickoff.
    const tbd = !hasExplicitUtcTime && !(ev.strTime && (hasExplicitLocalTime || localDateDiffers))
    return { iso, tbd }
  }

  return { iso: null, tbd: true }
}

// A published first-session time outranks a date-only observation for the same day.
export function retainVerifiedDayClock(
  timing: { iso: string | null; tbd: boolean },
  prior: { starts_at: string | null; metadata?: Record<string, unknown> | null } | undefined,
): { iso: string | null; tbd: boolean; verifiedClock: Record<string, unknown> | null } {
  const evidence = prior?.metadata?.official_schedule_clock
  if (!evidence || typeof evidence !== 'object' || !prior?.starts_at) return { ...timing, verifiedClock: null }
  const clock = evidence as Record<string, unknown>
  const stamp = typeof clock.starts_at === 'string' ? Date.parse(clock.starts_at) : NaN
  const verified = clock.scope === 'first_session_of_day' && typeof clock.source_url === 'string'
    && clock.source_url.startsWith('https://') && typeof clock.provider_date === 'string'
    && Number.isFinite(stamp) && stamp === Date.parse(prior.starts_at)
  const sameDay = timing.iso === null || timing.iso.slice(0, 10) === clock.provider_date
  const sameClock = timing.iso !== null && !timing.tbd && Date.parse(timing.iso) === stamp
  return verified && (timing.tbd && sameDay || sameClock)
    ? { iso: new Date(stamp).toISOString(), tbd: false, verifiedClock: clock }
    : { ...timing, verifiedClock: null }
}
