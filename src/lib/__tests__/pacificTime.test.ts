import { describe, expect, test } from 'vitest'
import { leagueTimeToUtc, leagueWallTime } from '../leagueTime'
import { inScheduleRange } from '../scheduleRange'
import { formatTimeParts } from '../time'
import { zoneOffsetLabel } from '../timezones'

const vancouver = 'America/Vancouver'

describe('permanent British Columbia Pacific Time', () => {
  test('shows the verified arena clock from the stored Canucks UTC instant', () => {
    const islanders = new Date('2027-01-06T02:00:00Z')
    expect(leagueWallTime(islanders.toISOString(), vancouver)).toEqual({ date: '2027-01-05', time: '19:00' })
    expect(formatTimeParts(islanders, vancouver, { locale: 'en-US', hour12: false }).clock).toBe('19:00')
    expect(zoneOffsetLabel('Canada/Pacific', islanders)).toBe('GMT-7')
  })

  test('starts the new schedule day and parses local times with the permanent offset', () => {
    const justAfterMidnight = new Date('2027-01-06T07:15:00Z')
    expect(inScheduleRange(justAfterMidnight, 'today', Date.parse('2027-01-06T12:00:00Z'), vancouver)).toBe(true)
    expect(leagueTimeToUtc('2026-11-01', '02:30', vancouver).toISOString()).toBe('2026-11-01T09:30:00.000Z')
  })

  test('respects the transition, previous Vancouver winters and US Pacific rules', () => {
    expect(leagueWallTime('2026-11-01T08:59:00Z', vancouver).time).toBe('01:59')
    expect(leagueWallTime('2026-11-01T09:00:00Z', vancouver).time).toBe('02:00')
    expect(leagueWallTime('2026-01-06T02:00:00Z', vancouver).time).toBe('18:00')
    expect(leagueWallTime('2027-01-06T02:00:00Z', 'America/Los_Angeles').time).toBe('18:00')
  })
})
