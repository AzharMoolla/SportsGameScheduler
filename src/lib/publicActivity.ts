export const ACTIVITY_PAGE_SIZE = 1000
export const ACTIVITY_PAGE_OFFSETS = [0, 1000, 2000]
export const ACTIVITY_SELECT = 'id,title,starts_at,starts_at_tbd,status,round:metadata->>round,sports(key),leagues(name)'
export const ACTIVITY_EXCLUDED_STATUSES = '(finished,cancelled,postponed)'
export const ACTIVITY_RECENT_MS = 3 * 3600000
export const ACTIVITY_FUTURE_MS = 28 * 86400000
export const ACTIVITY_SNAPSHOT_MS = 15 * 60000

export function activityQuery(now: number, offset: number) {
  return new URLSearchParams([
    ['select', ACTIVITY_SELECT],
    ['visibility', 'eq.public'],
    ['canonical_event_id', 'is.null'],
    ['status', 'not.in.' + ACTIVITY_EXCLUDED_STATUSES],
    ['starts_at', 'gte.' + new Date(now - ACTIVITY_RECENT_MS).toISOString()],
    ['starts_at', 'lte.' + new Date(now + ACTIVITY_FUTURE_MS).toISOString()],
    ['order', 'starts_at.asc,id.asc'],
    ['offset', String(offset)],
    ['limit', String(ACTIVITY_PAGE_SIZE)],
  ])
}
