// One answer to "how often should this source be checked?", shared by the hydrator, data health and
// the social bot. Three inputs: how soon the next event is, how expensive/fragile the source format
// is, and how many people care. Failures back off instead of retrying every run.
const HOUR = 3600_000
const DAY = 24 * HOUR

export type SourceFormat = 'api' | 'ics' | 'webcal' | 'html' | 'pdf' | 'manual'

// Never check a source more often than its format can bear, however close the event is.
const FORMAT_FLOOR_HOURS: Record<SourceFormat, number> = {
  api: 6, ics: 24, webcal: 24, html: 7 * 24, pdf: 14 * 24, manual: 30 * 24,
}
const MAX_HOURS = 30 * 24
// provider_targets.priority: lower is more important. Below MAJOR gets a faster off-season look;
// at or above NICHE every interval doubles.
export const MAJOR_PRIORITY = 100
export const NICHE_PRIORITY = 500

export function refreshIntervalMs({ format = 'api', nextEventAt = null, priority = 100, failures = 0, now = Date.now() }: {
  format?: SourceFormat; nextEventAt?: string | null; priority?: number; failures?: number; now?: number
}): number {
  const until = nextEventAt ? Date.parse(nextEventAt) - now : NaN
  // Nothing published yet: major leagues get a look every three days, the rest weekly.
  const byEvent = !Number.isFinite(until) ? (priority < MAJOR_PRIORITY ? 72 : 7 * 24)
    : until <= 2 * DAY ? 6 : until <= 30 * DAY ? 24 : until <= 90 * DAY ? 72 : 7 * 24
  const reach = priority >= NICHE_PRIORITY ? 2 : 1
  const backoff = 2 ** Math.min(Math.max(failures, 0), 5)
  return Math.min(MAX_HOURS, Math.max(FORMAT_FLOOR_HOURS[format], byEvent * reach) * backoff) * HOUR
}

export function formatForProvider(providerKey: string | null | undefined): SourceFormat {
  return providerKey === 'ics_feed' ? 'ics' : 'api'
}

// A fixture is overdue only when it has missed two of its own scheduled checks (never sooner than
// 48 h, matching what the social bot will post). A fixture from a PDF read every two weeks is not
// "stale" after two days.
export function isOverdue(event: { startsAt: string | null; lastCheckedAt: string | null; providerKey: string | null }, now = Date.now()): boolean {
  const checked = Date.parse(event.lastCheckedAt ?? '')
  if (!Number.isFinite(checked)) return true
  const allowed = 2 * refreshIntervalMs({ format: formatForProvider(event.providerKey), nextEventAt: event.startsAt, now })
  return now - checked > Math.max(2 * DAY, allowed)
}
