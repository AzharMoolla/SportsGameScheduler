import { describe, expect, it } from 'vitest'
import { displayedEventStatus, finalResultText, scheduleVisibilityFilter } from '../eventLifecycle'

it('labels abandoned live reports as unconfirmed without inventing a final status', () => {
  const now = Date.parse('2026-12-13T17:00:00Z')
  expect(displayedEventStatus('live', new Date('2026-10-10T22:00:00Z'), now)).toBe('Status unconfirmed')
  expect(displayedEventStatus('live', new Date(NaN), now)).toBe('Status unconfirmed')
  expect(displayedEventStatus('live', new Date('2026-12-13T15:00:00Z'), now)).toBe('live')
  expect(displayedEventStatus('finished', new Date('2026-10-10T22:00:00Z'), now)).toBe('finished')
})

it('shows reconciliation uncertainty before the seven-day cutoff and respects a provider final', () => {
  const now = Date.parse('2026-12-13T17:00:00Z')
  const start = new Date(now - 48 * 3600_000)
  const metadata = { reconciliation: { state: 'unconfirmed', outcome: 'provider_rejected' },
    result: { home_score: 2, away_score: 1 } }
  for (const status of ['live', 'scheduled']) {
    expect(displayedEventStatus(status, start, now, metadata)).toBe('Status unconfirmed')
    expect(displayedEventStatus(status, start, now, { reconciliation: { state: 'resolved' } })).toBe(status)
    expect(displayedEventStatus(status, start, now, null)).toBe(status)
  }
  expect(displayedEventStatus('finished', start, now, metadata)).toBe('finished')
  expect(finalResultText('finished', metadata)).toBe('Final: 2 – 1')
  expect(displayedEventStatus('cancelled', start, now, metadata)).toBe('cancelled')
})

describe('event lifecycle', () => {
  it('expires a stale API-Sports live observation and accepts a recent one', () => {
    const now = Date.parse('2026-12-28T02:40:00Z')
    const start = new Date('2026-12-27T23:00:00Z')
    expect(displayedEventStatus('live', start, now, null, '2026-12-28T00:57:33Z')).toBe('Status unconfirmed')
    expect(displayedEventStatus('live', start, now, null, '2026-12-28T02:30:00Z')).toBe('live')
    expect(displayedEventStatus('live', start, now, null, '2026-12-28T03:00:00Z')).toBe('Status unconfirmed')
    expect(displayedEventStatus('live', start, now, null, null)).toBe('Status unconfirmed')
    expect(displayedEventStatus('finished', start, now, null, null)).toBe('finished')
    expect(displayedEventStatus('scheduled', start, now, null, null)).toBe('scheduled')
  })
  it('keeps live and recently completed events beyond their start, with a 48-hour completion cutoff', () => {
    const filter = scheduleVisibilityFilter(Date.parse('2026-10-08T12:00:00Z'))
    expect(filter).toContain('status.eq.live')
    expect(filter).toContain('and(status.eq.live,starts_at.gte.2026-10-01T12:00:00.000Z)')
    expect(filter).toContain('and(status.eq.finished,completed_at.gte.2026-10-06T12:00:00.000Z)')
    expect(filter).toContain('and(status.eq.scheduled,starts_at.gte.2026-10-07T12:00:00.000Z)')
  })
  it('shows a real score including zero, without inventing missing results', () => {
    expect(finalResultText('finished', { result: { home_score: 0, away_score: 0, home_penalties: 2, away_penalties: 4 } })).toBe('Final: 0 – 0 · Penalties: 2–4')
    expect(finalResultText('finished', { result: { home_score: 0, away_score: 2, home_team: 'A', away_team: 'B' } })).toBe('Final: A 0 – B 2')
    expect(finalResultText('finished', { result: { home_score: null, away_score: 2 } })).toMatch(/awaiting provider/)
    expect(finalResultText('live', { result: { home_score: 1, away_score: 2 } })).toBeNull()
    expect(finalResultText('finished', { result: { home_score: '', away_score: -1 } })).toMatch(/awaiting provider/)
  })
})
