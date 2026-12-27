import { expect, test } from 'vitest'
import { createRoundupAudit, shouldCaptureRoundupAudit } from './roundup-audit.mjs'

test('scheduled audit expires on the selected Toronto date', () => {
  const through = '2027-01-02'
  const beforeMidnight = new Date('2027-01-03T04:59:59Z')
  const afterMidnight = new Date('2027-01-03T05:00:00Z')
  expect(shouldCaptureRoundupAudit(beforeMidnight, { through })).toBe(true)
  expect(shouldCaptureRoundupAudit(afterMidnight, { through })).toBe(false)
  expect(shouldCaptureRoundupAudit(afterMidnight, { requested: true, through })).toBe(true)
  expect(shouldCaptureRoundupAudit(beforeMidnight, { through: '2027-02-31' })).toBe(false)
})

test('fixture audit records selected IDs and direct confirmed delivery without private fields', () => {
  const event = { id: 'a', title: 'Team A vs Team B', sportKey: 'hockey',
    metadata: { unused: 'excluded' }, participants: [{ name: 'Team A', privateId: 'excluded' }] }
  const slate = { capturedAt: new Date('2026-12-27T18:00:00Z'), revision: 'a'.repeat(40),
    candidates: [event, { id: 'b' }], selected: [event] }
  const sent = createRoundupAudit({ ...slate, delivery: { deliveryStatus: 'sent', postId: 'excluded' } })
  expect(sent.candidates.map(candidate => candidate.id)).toEqual(['a', 'b'])
  expect(sent.candidates[0]).not.toHaveProperty('metadata')
  expect(sent.candidates[0].participants).toEqual([{ name: 'Team A' }])
  expect(sent).not.toHaveProperty('postId')
  expect(sent.publishedIds).toEqual(['a'])
  expect(createRoundupAudit({ ...slate, delivery: { deliveryStatus: 'sent', reconciled: true } }).publishedIds).toBeNull()
  expect(createRoundupAudit({ ...slate, delivery: { dryRun: true } }).publishedIds).toBeNull()
})
