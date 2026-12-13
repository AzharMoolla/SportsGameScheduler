import { expect, test } from 'vitest'
import { preserveFinalResult } from '../../../supabase/functions/_shared/result-state'

const final = { status: 'finished', metadata: { result: { home_score: 0, away_score: 2, source: 'apisports' } } }
test('a schedule-only refresh preserves a confirmed final and its zero score', () => {
  expect(preserveFinalResult(final, 'scheduled', { round: '14' })).toEqual({ status: 'finished', metadata: { round: '14', result: final.metadata.result } })
  expect(preserveFinalResult(final, 'live', { result: { home_score: 0, away_score: 1 } }).metadata.result).toEqual(final.metadata.result)
})
test('an incomplete final cannot erase complete scores, but an explicit corrected final can replace them', () => {
  expect(preserveFinalResult(final, 'finished', { result: { home_score: null, away_score: null } }).metadata.result).toEqual(final.metadata.result)
  const correction = { result: { home_score: 1, away_score: 2 } }
  expect(preserveFinalResult(final, 'finished', correction).metadata).toEqual(correction)
  expect(preserveFinalResult(undefined, 'scheduled', {}).status).toBe('scheduled')
})
