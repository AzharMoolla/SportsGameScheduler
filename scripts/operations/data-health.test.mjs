import { describe, expect, it } from 'vitest'
import { assessEventHealth, dataHealthScope } from './data-health.mjs'
import { heldBackEventIds } from '../media-bot/cli.mjs'

it('reviewed aliases remain counted as source rows without being separate fixture candidates', () => {
  const now = Date.parse('2026-12-13T12:00:00Z')
  const event = { id: 'canonical', title: 'Home vs Away', starts_at: '2026-12-14T12:00:00Z', starts_at_tbd: false, status: 'scheduled', league_id: 'league', last_checked_at: '2026-12-13T12:00:00Z', provider_key: 'thesportsdb', sports: { key: 'soccer' } }
  const report = assessEventHealth([event, { ...event, id: 'alias', canonical_event_id: 'canonical', provider_key: 'apisports' }], now)
  expect(report.ok).toBe(true)
  expect(report.eventsChecked).toBe(2)
  expect(report.reviewedAliases).toBe(1)
  expect(report.upcomingDuplicateGroups).toBe(0)
})

const now = Date.parse('2026-12-13T17:00:00Z')
it('uses a recent full audit only for routine scheduled checks', () => {
  const lastFullAuditAt = '2026-12-13T05:00:00Z'
  expect(dataHealthScope({ scheduled: true, lastFullAuditAt }, now)).toBe('active')
  expect(dataHealthScope({ scheduled: true, lastFullAuditAt: '2026-12-12T23:00:00Z' }, now)).toBe('full')
  expect(dataHealthScope({ scheduled: true, lastFullAuditAt: '2026-12-13T18:00:00Z' }, now)).toBe('full')
  expect(dataHealthScope({ scheduled: true, lastFullAuditAt: 'unavailable' }, now)).toBe('full')
  expect(dataHealthScope({ lastFullAuditAt }, now)).toBe('full')
  expect(dataHealthScope({ socialWindow: true, scheduled: true, lastFullAuditAt }, now)).toBe('social')
})

const fixture = { id: 'a', title: 'Team A vs Team B', league_id: 'league', sports: { key: 'hockey' }, provider_key: 'thesportsdb', starts_at: '2026-12-14T00:00:00Z', starts_at_tbd: false, metadata: { starts_at_precision: 'exact' }, status: 'scheduled', last_checked_at: '2026-12-13T16:00:00Z' }
describe('public fixture health', () => {
  it('names managed unknown results and falls back to a stale flag when the retry stalls',()=>{
    const old={...fixture,status:'live',starts_at:'2026-12-01T12:00:00Z'}
    expect(assessEventHealth([old],now).findings[0].code).toBe('stale-live-status')
    const managed={...old,reconciliation:{state:'unconfirmed',last_attempt_at:'2026-12-13T12:00:00Z',next_attempt_at:'2026-12-20T12:00:00Z'}}
    expect(assessEventHealth([managed],now).findings[0]).toMatchObject({code:'provider-result-unconfirmed',severity:'quarantined'})
    expect(assessEventHealth([managed],now).ok).toBe(true)
    expect(assessEventHealth([managed],Date.parse('2026-12-23T12:00:00Z')).findings[0].code).toBe('stale-live-status')
  })
  it('distinguishes unknown parallel bracket slots but still catches duplicate provider slot identities', () => {
    const slot = { ...fixture, sports: { key: 'esports' }, title: 'Round 2: TBD vs TBD', provider_key: 'pandascore', provider_event_id: 'match-1' }
    const separate = assessEventHealth([slot, { ...slot, id: 'b', provider_event_id: 'match-2' }], now)
    expect(separate.ok).toBe(true)
    expect(separate.counts['unresolved-bracket-participants']).toBe(2)
    expect(separate.duplicateGroups).toHaveLength(0)
    expect(assessEventHealth([slot, { ...slot, id: 'b' }], now).duplicateGroups).toHaveLength(1)
  })
  it('accepts confirmed midnight starts and flags date-only precision stored as exact', () => {
    expect(assessEventHealth([fixture], now).ok).toBe(true)
    const report = assessEventHealth([{ ...fixture, metadata: { starts_at_precision: 'date' } }], now)
    expect(report.counts['date-only-stored-as-exact']).toBe(1)
  })
  it('does not let one freshly checked event conceal stale provider records', () => {
    const report = assessEventHealth([fixture, { ...fixture, id: 'b', title: 'Other', last_checked_at: '2026-10-01T00:00:00Z' }], now)
    expect(report.counts['upcoming-event-overdue']).toBe(1)
    expect(report.providers['hockey/thesportsdb']).toEqual({ upcoming: 2, stale: 1 })
    expect(report.ok).toBe(false)
  })
  it('flags abandoned live records and duplicate candidates without merging them', () => {
    const rows = [fixture, { ...fixture, id: 'b', provider_key: 'other' }, { ...fixture, id: 'c', starts_at: '2026-10-10T22:00:00Z', status: 'live' }]
    const report = assessEventHealth(rows, now)
    expect(report.counts['stale-live-status']).toBe(1)
    expect(report.duplicateGroups[0].eventIds).toEqual(['a', 'b'])
    // One bad record is held back, not an outage (this is what silenced social 21-23 December 2026).
    expect(report.ok).toBe(true)
    expect(heldBackEventIds(report)).toEqual(new Set(['b', 'c']))
    const broken = Array.from({ length: 21 }, (_, n) => ({ ...rows[2], id: 'x' + n, title: 'Stuck ' + n }))
    expect(assessEventHealth([fixture, ...broken], now).ok).toBe(false)
    expect(rows).toHaveLength(3)
  })
  it('does not warn about a fixture that is still inside its normal check interval', () => {
    const report = assessEventHealth([{ ...fixture, last_checked_at: '2026-12-12T16:00:00Z' }], now)
    expect(report.counts).toEqual({})
    expect(report.ok).toBe(true)
  })
  it('quarantines one stale league instead of failing the pipeline, but fails a wide outage', () => {
    const fresh = [1, 2, 3, 4].map(n => ({ ...fixture, id: 'f' + n, title: 'Fresh ' + n }))
    const stale = { ...fixture, id: 's', title: 'Stale', league_id: 'big-bash', sports: { key: 'cricket' }, last_checked_at: '2026-10-01T00:00:00Z' }
    const isolated = assessEventHealth([...fresh, stale], now)
    expect(isolated.ok).toBe(true)
    expect(isolated.quarantinedLeagues).toEqual([{ leagueId: 'big-bash', sport: 'cricket', provider: 'thesportsdb', stale: 1 }])
    const outage = assessEventHealth([fresh[0], stale, { ...stale, id: 's2', title: 'Stale 2' }], now)
    expect(outage.ok).toBe(false)
    expect(outage.quarantinedLeagues).toEqual([])
  })
})
