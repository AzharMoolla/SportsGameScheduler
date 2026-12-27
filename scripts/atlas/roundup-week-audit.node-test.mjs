import { test } from 'node:test'
import assert from 'node:assert/strict'
import { auditRoundupWeek } from './roundup-week-audit.mjs'

const candidate = {
  id: 'synthetic-fixture', title: 'Team Alpha vs Team Beta', startsAt: '2026-12-28T12:00:00Z',
  leagueId: 'synthetic-nba', leagueName: 'NBA', sportKey: 'basketball',
  participants: [{ name: 'Team Alpha' }, { name: 'Team Beta' }],
}
const published = {
  schemaVersion: 1, selectorConfig: 'daily-portrait-v1', codeRevision: 'a'.repeat(40),
  capturedAt: '2026-12-28T01:00:00Z', candidates: [candidate],
  selectedIds: [candidate.id], publishedIds: [candidate.id],
}
const options = { from: '2026-12-27', targetMarket: 'CA' }

test('Toronto day handles UTC boundaries and counts copied delivery once', () => {
  const report = auditRoundupWeek([published, structuredClone(published)], options)
  assert.equal(report.through, '2027-01-02')
  assert.equal(report.matchedDays, 1)
  assert.equal(report.allSevenDaysReplayed, false)
  assert.equal(report.daysWithComparableAudience, 0)
  assert.equal(report.days[0].date, '2026-12-27')
  assert.equal(report.days[0].state, 'matched_confirmed_publication')
  assert.equal(report.days[0].repeatedCopies, 1)
  assert.equal(report.days[1].state, 'capture_missing')
})

test('preview, conflicted and mismatched captures receive separate states', () => {
  const panel = [published, { ...published, capturedAt: '2026-12-28T01:01:00Z' }]
  assert.equal(auditRoundupWeek(panel, options).days[0].state, 'conflicting_confirmed_captures')
  assert.equal(auditRoundupWeek([{ ...published, publishedIds: null }], options).days[0].state, 'no_confirmed_publication')
  assert.equal(auditRoundupWeek([{ ...published, selectedIds: [] }], options).days[0].state, 'selection_mismatch')
  assert.equal(auditRoundupWeek([published], { ...options, expectedRevision: 'b'.repeat(40) }).matchedDays, 0)
  assert.throws(() => auditRoundupWeek([], { ...options, from: '2026-12-32' }), /Toronto calendar day/)
})
