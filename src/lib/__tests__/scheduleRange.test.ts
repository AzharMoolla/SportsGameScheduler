import { describe, expect, it } from 'vitest'
import { inScheduleRange, isUpcomingScheduleEvent } from '../scheduleRange'

describe('saved event date ranges', () => {
  const now = Date.parse('2026-12-13T17:00:00Z')
  it('does not shift date-only entries onto the previous local date', () => {
    const date = new Date('2026-12-13T00:00:00Z')
    expect(inScheduleRange(date, 'today', now, 'America/Toronto', true)).toBe(true)
    expect(inScheduleRange(date, 'today', now, 'America/Toronto')).toBe(false)
  })
  it('excludes January fixtures from the December seven-day range', () => {
    expect(inScheduleRange(new Date('2027-01-07T00:00:00Z'), 'week', now, 'America/Toronto', true)).toBe(false)
    expect(inScheduleRange(new Date('2026-12-16T20:00:00Z'), 'week', now, 'America/Toronto')).toBe(true)
  })
  it('preserves ongoing games after two hours but rejects abandoned live flags', () => {
    expect(isUpcomingScheduleEvent({ startsAt: new Date('2026-12-13T12:00:00Z'), status: 'live' }, now, 'America/Toronto')).toBe(true)
    expect(isUpcomingScheduleEvent({ startsAt: new Date('2026-10-10T22:00:00Z'), status: 'live' }, now, 'America/Toronto')).toBe(false)
    expect(isUpcomingScheduleEvent({ startsAt: new Date('2026-12-13T12:00:00Z'), status: 'finished' }, now, 'America/Toronto')).toBe(false)
  })
  it('uses local calendar days across daylight saving changes', () => {
    const spring = Date.parse('2026-03-08T16:00:00Z')
    expect(inScheduleRange(new Date('2026-03-09T03:30:00Z'), 'today', spring, 'America/Toronto')).toBe(true)
    expect(inScheduleRange(new Date('2026-03-09T04:30:00Z'), 'today', spring, 'America/Toronto')).toBe(false)
    const fall = Date.parse('2026-11-01T17:00:00Z')
    expect(inScheduleRange(new Date('2026-11-01T05:30:00Z'), 'today', fall, 'America/Toronto')).toBe(true)
    expect(inScheduleRange(new Date('2026-11-01T06:30:00Z'), 'today', fall, 'America/Toronto')).toBe(true)
  })
})
