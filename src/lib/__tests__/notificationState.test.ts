import { describe, expect, it } from 'vitest'
import { isStaleForKind } from '../../../supabase/functions/_shared/notification-state'

describe('queued notification state changes', () => {
  const now = Date.parse('2026-10-22T19:00:00Z')
  const upcoming = { status: 'scheduled', starts_at: '2026-10-22T20:00:00Z' }
  it('suppresses obsolete time and venue notices after cancellation', () => {
    for (const kind of ['reminder','new_event','time_change','venue_change','participant_update']) expect(isStaleForKind(kind, { ...upcoming, status: 'cancelled' }, now)).toBe(true)
    expect(isStaleForKind('cancellation', { ...upcoming, status: 'cancelled' }, now)).toBe(false)
  })
  it('suppresses an old cancellation when the game is reinstated', () => {
    expect(isStaleForKind('cancellation', upcoming, now)).toBe(true)
    expect(isStaleForKind('time_change', upcoming, now)).toBe(false)
  })
  it('does not announce already-live games or send a timed reminder for TBD', () => {
    expect(isStaleForKind('reminder', { ...upcoming, status: 'live' }, now)).toBe(true)
    expect(isStaleForKind('reminder', { ...upcoming, starts_at_tbd: true }, now)).toBe(true)
    expect(isStaleForKind('time_set', { ...upcoming, starts_at_tbd: true }, now)).toBe(true)
    expect(isStaleForKind('new_event', { ...upcoming, starts_at: null }, now)).toBe(false)
  })
})
