import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { auditEditionIdentities } from './edition-identity-audit.mjs'
import { readEditionIndex } from './edition-index.mjs'

test('Potters match labels are scoped to their edition and exclude viewing entries', () => {
  const receipt = JSON.parse(readFileSync(new URL('../../docs/atlas-world-indoor-bowls-potters-2027-bundle.json', import.meta.url), 'utf8'))
  assert.equal(receipt.fixtures.length, 76)
  const fixture = receipt.fixtures.find(row => row.officialPrintedMatchLabel === 'Open Singles Final')
  assert.equal(fixture.utcStart, '2027-01-24T14:00:00Z')
  const copy = { ...receipt, fixtures: [fixture], programmes: [fixture] }
  const otherYear = { ...copy, edition: { editionKey: 'world-bowls-tour:potters:2028' } }
  const report = auditEditionIdentities([
    { file: 'full', receipt },
    { file: 'repeat', receipt: copy },
    { file: 'next', receipt: otherYear },
  ])
  assert.equal(report.fixtureObservations, 78)
  assert.deepEqual(report.repeatedKeys.map(row => row.key), ['world-bowls-tour:potters:2027:open-singles-final'])
})

test('Women’s Premier League audit joins exact native and club fixture locators', () => {
  const nativeGuid = '10514d40-cdf3-41f5-8953-0e5872418d14'
  const leagueMatchCentre = 'https://www.wplt20.com/matches/' + nativeGuid + '/rcb-vs-mi'
  const clubLocator = {
    id: 'dcwmin01232027276074',
    url: 'https://www.mumbaiindians.com/scores/dc-vs-mi-match-dcwmin01232027276074',
  }
  const receipt = { fixtures: [{ nativeGuid, leagueMatchCentre }, { clubLocator }],
    programmes: [{ nativeGuid, programmeId: clubLocator.id }] }
  const report = auditEditionIdentities([{ file: 'one', receipt }, { file: 'two', receipt: {
    fixtures: [{ nativeGuid, leagueMatchCentre }, { clubLocator },
      { nativeGuid: 'mismatched', leagueMatchCentre }, { clubLocator: { ...clubLocator, id: 'mismatched' } }],
  } }])
  assert.equal(report.fixtureObservations, 4)
  assert.deepEqual(report.repeatedKeys.map(row => row.key), [
    'mumbai-indians-match:' + clubLocator.id,
    'wpl-match:' + nativeGuid,
  ])
})

test('Women’s Premier League viewing retains channel names and market clocks', () => {
  const bundle = JSON.parse(readFileSync(new URL('../../docs/atlas-wpl-2027-bundle.json', import.meta.url), 'utf8'))
  const listings = bundle.fixtures.flatMap(fixture => fixture.programmes)
  const sky = listings.filter(listing => listing.market === 'GB')
  assert.equal(sky.length, 20)
  assert.deepEqual([...new Set(sky.map(listing => listing.channel))].sort(), [
    'Sky Sports Cricket', 'Sky Sports Main Event', 'Sky Sports Mix', 'Sky Sports+',
  ])
  assert.equal(new Set(sky.map(listing => listing.utc + '|' + listing.channel)).size, sky.length)
  const nepal = listings.filter(listing => listing.market === 'NP')
  assert.equal(nepal.length, 1)
  assert.equal(nepal[0].local, '2027-01-14T19:45:00+05:45')
  assert.equal(Date.parse(nepal[0].local), Date.parse(nepal[0].utc))
  assert.equal(bundle.fixtures.length, 22)
  assert.equal(new Set(bundle.fixtures.map(fixture => fixture.id)).size, 22)
  assert.ok(bundle.fixtures.every(fixture => Date.parse(fixture.startLocal) === Date.parse(fixture.startUtc)))
  const willow = listings.filter(listing => listing.provider === 'Willow by Cricbuzz on TrillerTV')
  assert.equal(willow.length, 8)
  assert.equal(new Set(willow.map(listing => listing.programmeId)).size, 4)
  assert.deepEqual([...new Set(willow.map(listing => listing.market))].sort(), ['CA', 'US'])
  assert.ok(willow.every(listing => Date.parse(listing.local) === Date.parse(listing.utc)))
})

test('European Aquatics club fixtures keep the identity in the schedule URL fragment', () => {
  const receipt = JSON.parse(readFileSync(new URL(
    '../../docs/atlas-european-aquatics-women-january-2027-bundle.json', import.meta.url,
  ), 'utf8'))
  const fixtures = receipt.editions.flatMap(edition => edition.fixtures)
  assert.equal(fixtures.length, 20)
  assert.equal(fixtures.filter(fixture => fixture.startsAtUtc).length, 5)
  assert.equal(new Set(fixtures.flatMap(fixture => fixture.viewing ? [fixture.viewing.programmeId] : [])).size, 4)
  const [alimos] = fixtures
  const resultUrl = alimos.organizerMatchUrl.replace('/startlist/', '/results/')
  const report = auditEditionIdentities([
    { file: 'all', receipt },
    { file: 'result', receipt: { fixtures: [{ officialMatchUrl: resultUrl }] } },
  ])
  assert.equal(report.fixtureObservations, 21)
  assert.equal(report.distinctFixtureKeys, 20)
  assert.deepEqual(report.repeatedKeys.map(row => row.key), ['ea-club-match:' + alimos.eaClubMatchPath])
})

test('edition index retains one ordered, keyed receipt and rejects repeated editions', () => {
  const heading = '## Upcoming events and country coverage\n'
  const first = '| [Cup](one.json) | 2027-01-01 | Two games. | 1m |\n'
  const next = '| [Cup update](two.json) | 2027-01-02 | Two more games. | 1m |\n'
  const lookup = text => file => file === 'atlas-wiki-benchmark.md' ? heading + text : '{"editionKey":"cup-2027"}'
  assert.equal(readEditionIndex(lookup(first))[0].editionKey, 'cup-2027')
  assert.throws(() => readEditionIndex(lookup(first + next)), /recorded twice/)
})

test('edition index uses a reviewed through date when a batch covers later fixtures', () => {
  const lookup = date => file => file === 'atlas-wiki-benchmark.md'
    ? `## Upcoming events and country coverage\n| [Cup](cup.json) | 2026-12-28 to ${date} | Multiple fixtures. | 1m |\n`
    : '{}'
  assert.equal(readEditionIndex(lookup('2027-01-05'))[0].through, '2027-01-05')
  assert.throws(() => readEditionIndex(lookup('2026-12-27')), /date range/)
  assert.throws(() => readEditionIndex(lookup('2027-02-29')), /date range/)
})

test('month-level editions sort by calendar bounds and preserve month precision', () => {
  const source = (month, receipt = { competitionMonth: month }) => file =>
    file === 'atlas-wiki-benchmark.md'
      ? `## Upcoming events and country coverage\n| [Cup](cup.json) | ${month} | Exact days pending. | One source |`
      : JSON.stringify(receipt)
  const row = readEditionIndex(source('2028-02'))[0]
  assert.equal(row.month, '2028-02')
  assert.equal(row.date, '2028-02-01')
  assert.equal(row.through, '2028-02-29')
  assert.throws(() => readEditionIndex(source('2028-13')), /edition month/)
  assert.throws(() => readEditionIndex(source('2028-02', { competitionMonth: '2028-03' })), /does not match/)
})

test('edition index safeguards individual edition keys in a shared research batch', () => {
  const heading = '## Upcoming events and country coverage\n'
  const batch = '| [Road racing](batch.json) | 2026-12-31 | Two cities. | 1m |\n'
  const update = '| [One race update](race.json) | 2027-01-01 | New watch lead. | 1m |\n'
  const receipt = JSON.stringify({ editions: [{ editionKey: 'race:city-1:2026' },
    { editionKey: 'race:city-2:2026' }, { key: 'unscoped-key' }] })
  const lookup = text => file => ({
    'atlas-wiki-benchmark.md': heading + text,
    'batch.json': receipt,
    'race.json': '{"editionId":"race:city-2:2026"}',
  })[file]
  const rows = readEditionIndex(lookup(batch))
  assert.equal(rows.length, 1)
  assert.equal(auditEditionIdentities(rows).keyedEditions, 2)
  assert.throws(() => readEditionIndex(lookup(batch + update)), /race:city-2:2026 is recorded twice/)
})

test('edition index joins legacy scoped aliases while leaving venue and provider IDs local', () => {
  const heading = '## Upcoming events and country coverage\n'
  const first = '| [Regional series](one.json) | 2027-01-01 | Several races. | One source |\n'
  const next = '| [Update](two.json) | 2027-01-02 | One race. | One source |\n'
  const lookup = text => file => ({
    'atlas-wiki-benchmark.md': heading + text,
    'one.json': JSON.stringify({ edition: { id: 'ski-jumping:four-hills:2027' }, editions: [
      { key: 'mountain:tour:stage-7' }, { id: 'road-racing:city:2027' },
      { id: '63035' }, { key: 'aspen' },
    ] }),
    'two.json': '{"editionKey":"mountain:tour:stage-7"}',
  })[file]
  assert.deepEqual(readEditionIndex(lookup(first))[0].editionKeys, [
    'ski-jumping:four-hills:2027', 'mountain:tour:stage-7', 'road-racing:city:2027',
  ])
  assert.throws(() => readEditionIndex(lookup(first + next)), /mountain:tour:stage-7 is recorded twice/)
})

test('grouped edition coverage accepts separate windows and rejects overlap or an inconsistent outer range', () => {
  const windows = [
    { date: '2027-01-09', through: '2027-01-11' },
    { date: '2027-02-20', through: '2027-02-21' },
  ]
  const lookup = coveredWindows => file => file === 'atlas-wiki-benchmark.md'
    ? '## Upcoming events and country coverage\n| [League](league.json) | 2027-01-09 to 2027-02-21 | Two windows. | 1m |\n'
    : JSON.stringify({ coveredWindows })
  assert.deepEqual(readEditionIndex(lookup(windows))[0].coveredWindows, windows)
  assert.throws(() => readEditionIndex(lookup([{ ...windows[0], through: '2027-02-20' }, windows[1]])), /coverage windows/)
  assert.throws(() => readEditionIndex(lookup([windows[1]])), /coverage windows/)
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

test('World Athletics competition IDs require a matching federation locator', () => {
  const id = '7244492'
  const meeting = {
    worldAthleticsCompetitionId: id,
    worldAthleticsCompetitionSource: 'https://worldathletics.org/competition/calendar-results/results/' + id,
  }
  const report = auditEditionIdentities([
    { file: 'one.json', receipt: { meetings: [meeting] } },
    { file: 'two.json', receipt: { meetings: [meeting] } },
    { file: 'three.json', receipt: { programmes: [{ ...meeting, worldAthleticsCompetitionSource: 'https://example.com/' }] } },
  ])
  assert.equal(report.fixtureObservations, 2)
  assert.deepEqual(report.repeatedKeys.map(row => row.key), ['world-athletics-competition:7244492'])
})

test('IBSF counts organizer races while ignoring heat programmes', () => {
  const ibsf = 'https://www.ibsf.org/en/races-and-results?tx_fmresults_list%5Bevent_id%5D=200916&tx_fmresults_list%5Bseason_id%5D=1000060'
  const stop = {
    organizerEventId: '200916',
    races: [{ ibsfCompetitionId: '505636' }],
    programmes: [{ ibsfCompetitionId: '505636', heat: 2 }],
  }
  const report = auditEditionIdentities([
    { file: 'one.json', receipt: { ...stop, sources: { ibsf } } },
    { file: 'two.json', receipt: { stops: [stop], sources: { ibsf } } },
    { file: 'three.json', receipt: { ...stop, organizerEventId: '200915', sources: { ibsf } } },
    { file: 'four.json', receipt: { ...stop, sources: { ibsf: ibsf.replace('www.ibsf.org', 'example.com') } } },
  ])
  assert.equal(report.fixtureObservations, 2)
  assert.deepEqual(report.repeatedKeys, [{
    key: 'ibsf-competition:505636',
    references: [{ file: 'one.json', path: 'races[0]' }, { file: 'two.json', path: 'stops[0].races[0]' }],
  }])
})

test('Canadian ringette and IHF links identify exact fixtures across receipts', () => {
  const ringette = {
    officialGameUrl: 'https://www.ringettecanadaevents.ca/division/0/36102/game/view/2160690',
  }
  const handball = {
    nativeId: '307513',
    source: 'https://www.ihf.info/competitions/men/308/2027-world-championship/263667/match-center/307513',
  }
  const report = auditEditionIdentities([
    { file: 'one.json', receipt: { fixtures: [ringette, handball] } },
    { file: 'two.json', receipt: { fixtures: [ringette, handball, { ...handball, nativeId: '307514' }] } },
    { file: 'viewing.json', receipt: { programmes: [{ source: handball.source }] } },
  ])
  assert.equal(report.fixtureObservations, 4)
  assert.deepEqual(report.repeatedKeys.map(row => row.key), [
    'fixture-url:' + ringette.officialGameUrl,
    'ihf-match:307513',
  ])
})

test('WNBL audits official game centre UUIDs without counting viewing receipts', () => {
  const id = '69fdab6c-7351-11f1-8280-41ccd118dd05'
  const gameCentre = `https://schedule.wnbl.com.au/match?league=WNBL&match=${id}&year=2026`
  const report = auditEditionIdentities([{ file: 'wnbl.json', receipt: {
    games: [{ gameCentre, officialId: id }, { gameCentre, officialId: 'another-id' }],
    broadcast: [{ nativeId: id, source: gameCentre }],
  } }])
  assert.equal(report.fixtureObservations, 1)
  assert.equal(report.distinctFixtureKeys, 1)
  assert.equal(report.repeatedKeys.length, 0)
})

test('WKBL audit keys matches individually and ignores the shared schedule day', () => {
  const fixture = id => ({
    officialRowDateId: '20270102', nativeMatchId: id, nativeMatchIdNamespace: 'WKBL DataLab game ID',
    nativeMatchSource: `https://datalab.wkbl.or.kr/gameinfo?id=${id}`,
  })
  const report = auditEditionIdentities([
    { file: 'one.json', receipt: { fixtures: [fixture('04701053'), fixture('04701054')] } },
    { file: 'two.json', receipt: { fixtures: [fixture('04701054')] } },
  ])
  assert.equal(report.distinctFixtureKeys, 2)
  assert.deepEqual(report.repeatedKeys.map(row => row.key), ['wkbl-datalab-match:04701054'])
})

test('NZC archive and USA Curling identities require the corresponding fixture locators', () => {
  const archive = (directory, id) => ({
    archiveMatchId: id, sourceMatchUrl: `https://archive.blackcaps.co.nz/Scorecards/${directory}/1462506.html`,
  })
  const draw = eventId => ({
    matchId: '5615', sourceMatchUrl: `https://uscaeventofficiating.com/event/${eventId}/draw/5615`,
  })
  const report = auditEditionIdentities([
    { file: 'one.json', receipt: { fixtures: [archive(1462, 'wtt10069'), draw(50)] } },
    { file: 'two.json', receipt: {
      fixtures: [archive(1463, 'wtt10069'), draw(51), { matchId: '5615' }, { archiveMatchId: 'wtt10069' }],
    } },
  ])
  assert.equal(report.fixtureObservations, 4)
  assert.equal(report.distinctFixtureKeys, 7)
  assert.deepEqual(report.repeatedKeys.map(row => row.key), ['nzc-t20-archive-match:wtt10069'])
})

test('A-League double-headers keep separate fixture IDs and detect URL aliases', () => {
  const fixture = (league, suffix, nativeId) => ({
    nativeId, nativeMatchUrl: `https://aleagues.com.au/match/a-league-${league}/sydney-vs-brisbane-roar-02-01-2027${suffix}/`,
  })
  const women = 'ayedewulqyis0pmg1qg949tlg'
  const men = '4ypqvi3431wbg8y5i8m932gb8'
  const report = auditEditionIdentities([
    { file: 'round.json', receipt: { fixtures: [fixture('women', '-2', women), fixture('men', '', men)] } },
    { file: 'followup.json', receipt: { fixtures: [fixture('women', '-3', women)] } },
  ])
  assert.equal(report.distinctFixtureKeys, 5)
  assert.deepEqual(report.repeatedKeys.map(row => row.key), [`apl-match:${women}`])
})

test('Lund fixture IDs join a match-page URL and ignore an unscoped manifest', () => {
  const prefix = 'https://lundaspelenbasketball.cupmanager.net/2027/result/match/'
  const manifest = { matchCentrePrefix: prefix, fixtureManifest: [{ nativeFixtureIds: ['89670855', '90700030'] }] }
  const report = auditEditionIdentities([
    { file: 'lund.json', receipt: { ...manifest, edition: { key: 'basketball:lundaspelen:2027' } } },
    { file: 'unscoped.json', receipt: manifest },
    { file: 'match.json', receipt: { fixtureUrl: prefix + '90700030' } },
  ])
  assert.equal(report.fixtureObservations, 3)
  assert.equal(report.distinctFixtureKeys, 2)
  assert.deepEqual(report.repeatedKeys.map(row => row.key), ['fixture-url:' + prefix + '90700030'])
})

test('RFEDH match numbers stay scoped to the federation competition', () => {
  const fixture = (competition, matchNumber) => ({
    matchNumber,
    scheduleSource: `https://www.hockey.fedhielo.com/league/741?liga=${competition}`,
    fixtureKey: `rfedh:lnhh:2026-27:${competition}:${matchNumber}`,
  })
  const original = fixture(3628, 33)
  const report = auditEditionIdentities([
    { file: 'schedule.json', receipt: { fixtures: [original, fixture(3628, 36), fixture(3629, 33)] } },
    { file: 'recheck.json', receipt: { fixtures: [original, { ...original, fixtureKey: 'unscoped' }] } },
  ])
  assert.equal(report.fixtureObservations, 4)
  assert.equal(report.distinctFixtureKeys, 3)
  assert.deepEqual(report.repeatedKeys.map(row => row.key), ['rfedh-league-match:741:3628:33'])
})

test('FRVB audit counts fixture UUIDs with held clocks and excludes historical calibration rows', () => {
  const receipt = JSON.parse(readFileSync(new URL('../../docs/atlas-rwanda-volleyball-january-2027-bundle.json', import.meta.url), 'utf8'))
  const first = receipt.fixtures[0]
  const report = auditEditionIdentities([
    { file: 'opener', receipt },
    { file: 'followup', receipt: { fixtures: [{ ...first, frvbMatchId: first.frvbMatchId.toUpperCase() }] } },
  ])
  assert.equal(report.distinctFixtureKeys, 4)
  assert.equal(report.fixtureObservations, 5)
  assert.deepEqual(report.repeatedKeys.map(row => row.key), [`frvb-match:${first.frvbMatchId}`])
})

test('Haruko counts only competition match IDs and joins each free programme to the listed fixtures', () => {
  const receipt = JSON.parse(readFileSync(new URL('../../docs/atlas-haruko-high-school-volleyball-2027-bundle.json', import.meta.url), 'utf8'))
  const report = auditEditionIdentities([{ file: 'haruko', receipt }])
  assert.equal(report.distinctFixtureKeys, 102)
  assert.deepEqual(report.repeatedKeys, [])

  const tverFixtures = new Set(receipt.tver.programmes.flatMap(programme => programme.fixtureIds))
  assert.equal(receipt.tver.programmes.length, 20)
  assert.equal(tverFixtures.size, 100)

  const finals = receipt.fixtures.filter(fixture => fixture.round === 'final')
  assert.equal(finals.length, 2)
  assert.ok(finals.every(fixture => !tverFixtures.has(fixture.nativeId)))
  assert.equal(finals.find(fixture => fixture.gender === 'men').startsAt, '2027-01-10T04:30:00Z')
  assert.equal(finals.find(fixture => fixture.gender === 'women').startsAt, '2027-01-10T02:00:00Z')
})
