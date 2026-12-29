import { expect, it } from 'vitest'
import { followingSeason, futureSeasonRefreshMs, isOverdue, refreshIntervalMs } from '../../supabase/functions/_shared/refresh-policy'
import { identicalProviderOpponents } from '../../supabase/functions/_shared/team-fixture-identity'

const now = Date.parse('2026-12-24T12:00:00Z')
const at = (days: number) => new Date(now + days * 86400_000).toISOString()
const hours = (o: Parameters<typeof refreshIntervalMs>[0]) => refreshIntervalMs({ now, ...o }) / 3600_000

it('checks near, important sources often and distant ones rarely', () => {
  expect(hours({ nextEventAt: at(1) })).toBe(6)
  expect(hours({ nextEventAt: at(20) })).toBe(24)
  expect(hours({ nextEventAt: at(80) })).toBe(72)
  expect(hours({ nextEventAt: at(280) })).toBe(168)
  expect(hours({ priority: 60 })).toBe(72) // MLS off-season
  expect(hours({ priority: 180 })).toBe(168)
  expect(hours({ nextEventAt: at(20), priority: 600 })).toBe(48)
})

it('never checks a fragile source faster than its format allows, even on event day', () => {
  expect(hours({ format: 'ics', nextEventAt: at(1) })).toBe(24)
  expect(hours({ format: 'html', nextEventAt: at(1) })).toBe(168)
  expect(hours({ format: 'pdf', nextEventAt: at(1) })).toBe(336)
  expect(hours({ format: 'manual' })).toBe(720)
})

it('retries a failure soon once, then backs off to at most a month', () => {
  expect([1, 2, 3, 4].map(failures => hours({ nextEventAt: at(1), failures }))).toEqual([1, 4, 16, 64])
  expect(hours({ format: 'pdf', failures: 9 })).toBe(720)
})

it('judges staleness by the source, and keeps the 48-hour rule for ordinary providers', () => {
  const event = (providerKey: string, checkedDaysAgo: number) => ({ startsAt: at(10), lastCheckedAt: at(-checkedDaysAgo), providerKey })
  expect(isOverdue(event('thesportsdb', 1.9), now)).toBe(false)
  expect(isOverdue(event('thesportsdb', 2.1), now)).toBe(true)
  expect(isOverdue({ ...event('thesportsdb', 0), lastCheckedAt: null }, now)).toBe(true)
})

it('rolls both season formats', () => {
  expect(followingSeason('2026')).toBe('2027')
  expect(followingSeason('2026-2027')).toBe('2027-2028')
})

it('rechecks next-season forecasts as they enter the 30-day window', () => {
  const hoursUntilCheck = (days: number | null) => futureSeasonRefreshMs(days === null ? null : at(days), 100, now) / 3600_000
  expect(hoursUntilCheck(null)).toBe(168)
  expect(hoursUntilCheck(150)).toBe(168)
  expect(hoursUntilCheck(31)).toBe(24)
  expect(hoursUntilCheck(20)).toBe(24)
  expect(hoursUntilCheck(1)).toBe(8)
})

it('distinguishes identical provider teams from unassigned playoff slots', () => {
  expect(identicalProviderOpponents('chargers', 'chargers')).toBe(true)
  expect(identicalProviderOpponents('chargers', 'chiefs')).toBe(false)
  expect(identicalProviderOpponents(null, null)).toBe(false)
})

it('keeps an announced competition in rotation when the feed is empty', () => {
  const publishedWindow = { from: at(-1), through: at(2) }
  expect(hours({ priority: 202, publishedWindow })).toBe(6)
  expect(hours({ priority: 500, publishedWindow })).toBe(12)
  expect(hours({ format: 'ics', publishedWindow })).toBe(24)
  expect(hours({ publishedWindow, failures: 4 })).toBe(64)
})

it('resumes the quiet cadence after the published window and anticipates its start', () => {
  expect(hours({ publishedWindow: { from: at(-4), through: at(0) } })).toBe(168)
  expect(hours({ publishedWindow: { from: at(2), through: at(3) } })).toBe(48)
  expect(hours({ publishedWindow: { from: at(0.01), through: at(2) } })).toBe(6)
  expect(hours({ publishedWindow: { from: at(3), through: at(2) } })).toBe(168)
  expect(hours({ publishedWindow: { from: null, through: at(1) } })).toBe(168)
})
