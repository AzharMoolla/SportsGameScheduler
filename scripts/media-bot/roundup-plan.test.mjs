import { expect, it, vi } from 'vitest'
import { pendingPlatforms } from './roundup-plan.mjs'
import { coversDailyRoundup } from './cli.mjs'

it('checks Toronto delivery dates, skips sent platforms and keeps outstanding platforms eligible', async () => {
  const now = new Date('2026-12-26T02:00:00Z')
  const sent = { key: 'public:roundup:daily:2026-12-25', status: 'confirmed', result: { postId: '1', deliveryStatus: 'sent' } }
  const read = vi.fn(async platform => platform === 'x' ? [sent] : [{ ...sent, result: { postId: '2', deliveryStatus: 'pending' } }])
  expect(await pendingPlatforms(['x', 'bluesky'], 'now', now, read)).toEqual(['bluesky'])
  expect(await pendingPlatforms(['x'], 'draft', now, read)).toEqual(['x'])
  read.mockClear()
  expect(await pendingPlatforms(['x'], 'dry-run', now, read)).toEqual(['x'])
  expect(read).not.toHaveBeenCalled()
})

it('requires a complete health report covering the entire publishing window', () => {
  const report = { socialWindow: { from: '2026-12-26T12:00:00Z', through: '2026-12-27T14:00:00Z' },
    findings: [], duplicateGroups: [] }
  expect(coversDailyRoundup(report, new Date('2026-12-26T13:00:00Z'))).toBe(true)
  expect(coversDailyRoundup(report, new Date('2026-12-26T15:00:00Z'))).toBe(false)
  expect(coversDailyRoundup({ ...report, findings: undefined }, new Date('2026-12-26T13:00:00Z'))).toBe(false)
})
