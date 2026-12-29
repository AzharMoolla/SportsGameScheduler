import assert from 'node:assert/strict'
import test from 'node:test'
import { auditEditionIdentities } from './edition-identity-audit.mjs'
import { readEditionIndex } from './edition-index.mjs'

test('edition index retains one ordered, keyed receipt and rejects repeated editions', () => {
  const heading = '## Upcoming events and country coverage\n'
  const first = '| [Cup](one.json) | 2027-01-01 | Two games. | 1m |\n'
  const next = '| [Cup update](two.json) | 2027-01-02 | Two more games. | 1m |\n'
  const lookup = text => file => file === 'atlas-wiki-benchmark.md' ? heading + text : '{"editionKey":"cup-2027"}'
  assert.equal(readEditionIndex(lookup(first))[0].editionKey, 'cup-2027')
  assert.throws(() => readEditionIndex(lookup(first + next)), /recorded twice/)
})

test('fixture audit finds repeated league identities and ignores programme and generic IDs', () => {
  const one = { file: 'one.json', editionKey: 'a', receipt: {
    fixtures: [{ iBISMatchId: '123', fixtureUrl: 'https://example.com/game/123?utm_source=a' }],
    viewing: [{ programmeId: 'p', nativeId: '13', broadcastUrl: 'https://example.com/game/123' }],
  } }
  const two = { file: 'two.json', receipt: {
    fixtures: [{ iBISMatchId: 123, fixtureUrl: 'https://example.com/game/123' },
      { cevMatchId: 123, fixtureUrl: 'https://example.com/game/123?token=PRIVATE' }],
    viewing: [{ programmeId: 'p', nativeId: '13' }],
  } }
  const report = auditEditionIdentities([one, two])
  assert.equal(report.distinctFixtureKeys, 3)
  assert.equal(report.fixtureObservations, 3)
  assert.equal(report.keyedEditions, 1)
  assert.equal(report.productionWrites, 0)
  assert.deepEqual(report.repeatedKeys.map(row => row.key), ['fixture-url:https://example.com/game/123', 'floorball-ibis:123'])
  assert.deepEqual(report.repeatedKeys[1].references.map(row => row.file), ['one.json', 'two.json'])
})

test('fixture audit joins explicit provider namespaces and scheduled IBU races', () => {
  const race = 'BT2627SWRLCP04SMSP'
  const report = auditEditionIdentities([
    { file: 'one.json', receipt: {
      fixtures: [{ gamePk: 99 }, { hockeyCanadaGameId: 99 },
        { source: `https://www.biathlonworld.com/startlist/${race}`, startsUtc: '2027-01-02T10:25:00Z' }],
    } },
    { file: 'two.json', receipt: {
      fixtures: [{ nativeId: '99', nativeIdNamespace: 'MLB StatsAPI gamePk' },
        { nativeId: 99, nativeIdNamespace: 'Another schedule' }],
      viewing: [{ raceId: race, source: `https://www.biathlonworld.com/startlist/${race}` }],
    } },
  ])
  assert.equal(report.fixtureObservations, 4)
  assert.equal(report.distinctFixtureKeys, 3)
  assert.deepEqual(report.repeatedKeys.map(row => row.key), ['mlb-game:99'])
})
