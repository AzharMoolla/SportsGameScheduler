import { describe, expect, test } from 'vitest'
import { leagueTimeToUtc, leagueWallTime } from '../leagueTime'
import { inScheduleRange } from '../scheduleRange'
import { formatTimeParts } from '../time'
import { zoneOffsetLabel } from '../timezones'

const edmonton = 'America/Edmonton'

describe('permanent Alberta Time', () => {
  test('shows the published Oilers clocks from their existing UTC instants', () => {
    const panthers = '2027-01-08T01:00:00Z'
    const islanders = '2027-01-09T20:30:00Z'
    expect(leagueWallTime(panthers, edmonton)).toEqual({ date: '2027-01-07', time: '19:00' })
    expect(leagueWallTime(islanders, 'Canada/Mountain')).toEqual({ date: '2027-01-09', time: '14:30' })
    expect(formatTimeParts(new Date(islanders), edmonton, { locale: 'en-US', hour12: false }).clock).toBe('14:30')
    expect(zoneOffsetLabel(edmonton, new Date(islanders))).toBe('GMT-6')
  })

  test('selects the correct schedule day and converts manually entered local times', () => {
    const justAfterMidnight = new Date('2027-01-08T06:15:00Z')
    const today = Date.parse('2027-01-08T12:00:00Z')
    expect(inScheduleRange(justAfterMidnight, 'today', today, edmonton)).toBe(true)
    expect(leagueTimeToUtc('2027-01-09', '14:30', edmonton).toISOString()).toBe('2027-01-09T20:30:00.000Z')
    expect(leagueTimeToUtc('2026-11-01', '02:30', edmonton).toISOString()).toBe('2026-11-01T08:30:00.000Z')
  })

  test('leaves Alberta historical winters and the Denver zone on their own rules', () => {
    expect(leagueWallTime('2026-01-09T20:30:00Z', edmonton).time).toBe('13:30')
    expect(leagueWallTime('2027-01-09T20:30:00Z', 'America/Denver').time).toBe('13:30')
  })
})
