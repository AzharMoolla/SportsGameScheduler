import { expect, test } from 'vitest'
import { coverageForSport } from '../sportCoverage'

test('date-only future inventory counts even when it cannot be promoted as an exact kickoff', () => {
  expect(coverageForSport([{ sport_key: 'golf', upcoming_count: 299, timed_count: 0, next_starts_at: '2027-01-07T00:00:00Z' }], 'golf')?.upcoming_count).toBe(299)
})
test('Other Sports combines its real secondary schedules without counting primary sports', () => {
  const rows = [
    { sport_key: 'cricket', upcoming_count: 39, timed_count: 39, next_starts_at: '2026-12-15T08:15:00Z' },
    { sport_key: 'rugby', upcoming_count: 51, timed_count: 50, next_starts_at: '2027-02-05T20:10:00Z' },
    { sport_key: 'soccer', upcoming_count: 2000, timed_count: 2000, next_starts_at: '2026-12-14T12:00:00Z' },
  ]
  expect(coverageForSport(rows, 'custom')).toMatchObject({ upcoming_count: 90, timed_count: 89, next_starts_at: '2026-12-15T08:15:00Z' })
  expect(coverageForSport(rows, 'tennis')).toBeUndefined()
})
