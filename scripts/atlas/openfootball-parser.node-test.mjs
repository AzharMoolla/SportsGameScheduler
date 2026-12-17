import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parseOpenfootballFixture} from './openfootball-parser.mjs'
import {preflight} from './event-preflight.mjs'

const fixture = JSON.parse(readFileSync(new URL('../../docs/data/atlas-openfootball-fixture-01.json', import.meta.url), 'utf8'))
const trial = (rowPatch = {}) => {
  const input = structuredClone(fixture)
  input.samples = [{...input.samples[0], row: {...input.samples[0].row, ...rowPatch}}]
  return parseOpenfootballFixture(input).records[0]
}

test('four pinned real rows replay deterministically without canonical identities or kickoff guesses', () => {
  const result = parseOpenfootballFixture(fixture)
  assert.equal(result.records.length, 4)
  assert.deepEqual(result, parseOpenfootballFixture(fixture))
  for (const record of result.records) {
    assert.equal(record.valid, true)
    assert.equal(record.officialSourceEventId, null)
    assert.equal(record.canonicalEventId, null)
    assert.equal(record.timezone, null)
    assert.equal(record.startsAtUtc, null)
    assert.equal(record.importEligible, false)
    assert.equal(record.status, 'unresolved')
    assert.equal(record.temporalKind, 'source_local_time_unknown_zone')
    assert.equal(record.participants.every(item => item.canonicalRef === null), true)
  }
  // Pilot records cannot accidentally be passed directly to promotion preflight.
  assert.equal(preflight(result.records).every(item => item.action === 'review'), true)
})

test('date-only and unknown-zone clock remain distinct without midnight conversion', () => {
  const record = trial({time: undefined})
  assert.equal(record.temporalKind, 'date_only')
  assert.equal(record.originalTime, null)
  assert.equal(record.startsAtUtc, null)
  assert.equal(record.valid, true)
  assert.equal(trial({time: '00:00'}).temporalKind, 'source_local_time_unknown_zone')
})

test('impossible dates, invalid clocks and malformed rows are held', () => {
  for (const date of ['2027-02-29', '2026-02-30', '2026-13-01', '2026-1-01', '', null, 12]) assert.ok(trial({date}).issues.includes('invalid_date'))
  for (const time of ['24:00', '12:60', '3:00', '12:00Z', '12:00:60', '', 1200]) assert.ok(trial({time}).issues.includes('invalid_time'))
  assert.equal(trial({date: '2028-02-29', time: '23:59:59'}).valid, true)
  const input = structuredClone(fixture)
  input.samples = [{authoredKey: 'atlas-openfootball-empty', row: null}]
  assert.equal(parseOpenfootballFixture(input).records[0].valid, false)
})

test('missing, placeholder and identical participants do not establish a match identity', () => {
  for (const label of [undefined, null, '', ' ', 'TBD', 'tbc', '?']) assert.ok(trial({team1: label}).issues.includes('missing_or_unresolved_participants'))
  assert.ok(trial({team2: fixture.samples[0].row.team1}).issues.includes('repeated_participant_label'))
  const reversed = trial({team1: fixture.samples[0].row.team2, team2: fixture.samples[0].row.team1})
  assert.equal(reversed.participants[0].sourceLabel, fixture.samples[0].row.team2)
  assert.equal(reversed.canonicalEventId, null)
})

test('explicit cancellation/postponement are preserved without inferred replacement dates or updates', () => {
  for (const status of ['cancelled', 'postponed']) {
    const record = trial({status})
    assert.equal(record.status, status)
    assert.equal(record.importEligible, false)
    assert.equal(record.startsAtUtc, null)
    assert.equal(record.valid, true)
  }
  for (const status of ['live', 'finished', 'canceled', null, 1]) assert.equal(trial({status}).valid, false)
  assert.equal(trial({score: {ft: [1, 0]}}).status, 'unresolved')
})

test('all duplicate authored keys are quarantined, rather than first-row-wins', () => {
  const input = structuredClone(fixture)
  input.samples[1].authoredKey = input.samples[0].authoredKey
  const result = parseOpenfootballFixture(input)
  assert.equal(result.records.filter(record => record.issues.includes('duplicate_authored_key')).length, 2)
  assert.equal(result.records[0].valid, false)
  assert.equal(result.records[1].valid, false)
})

test('authored key survives an annotated reschedule but never becomes official mapping', () => {
  const original = trial()
  const revised = trial({date: '2027-01-20'})
  assert.equal(original.authoredKey, revised.authoredKey)
  assert.notEqual(original.payloadHash, revised.payloadHash)
  assert.equal(revised.revisionDisposition, 'manual_review_only_no_update_or_merge')
  assert.equal(revised.officialSourceEventId, null)
  assert.equal(revised.importEligible, false)
})

test('unbounded batches, unpinned provenance and invalid authored annotations fail closed', () => {
  for (const patch of [{samples: []}, {samples: Array(6).fill(fixture.samples[0])}, {provenance: {...fixture.provenance, commit: 'master'}}, {provenance: {...fixture.provenance, license: 'unknown'}}]) assert.throws(() => parseOpenfootballFixture({...fixture, ...patch}))
  const input = structuredClone(fixture)
  input.samples[0].authoredKey = 'official-123'
  assert.equal(parseOpenfootballFixture(input).records[0].valid, false)
})

test('malformed input evidence survives parsing and retains distinct payload fingerprints', () => {
  const hashes = new Set()
  for (const row of [null, 'malformed row', 17, []]) {
    const input = {...fixture,samples:[{authoredKey:'atlas-openfootball-malformed',row}]}
    const result = parseOpenfootballFixture(input).records[0]
    assert.deepEqual(result.sourceRow,row)
    assert.ok(result.issues.includes('malformed_source_row'))
    assert.equal(result.valid,false)
    assert.equal(result.importEligible,false)
    hashes.add(result.payloadHash)
  }
  assert.equal(hashes.size,4)
})
