import { pathToFileURL } from 'node:url'
import { readEditionIndex } from './edition-index.mjs'
import { normalizeUrl } from './reconcile-sources.mjs'

const identities = {
  publicEventId: 'silbo-public-event',
  iBISMatchId: 'floorball-ibis',
  cevMatchId: 'cev-match',
  splMatchId: 'saudi-pro-league-match',
  optaMatchId: 'opta-match',
  supersportMatchId: 'supersport-match',
  fotMobMatchId: 'fotmob-match',
  gamePk: 'mlb-game',
  hockeyCanadaGameId: 'hockey-canada-game',
}
const explicitNamespaces = new Map([
  ['MLB StatsAPI gamePk', 'mlb-game'],
  ['LFH public fixture data-match-id', 'lfh-match'],
  ['CBV ChampionshipMatch_ID', 'cbv-match'],
  ['Sports Bull Haruko competition match ID', 'sports-bull-haruko-match'],
])
const matchUuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i
const fixtureLinks = [
  'fixtureUrl', 'matchUrl', 'officialFixtureUrl', 'officialMatchUrl', 'officialGameUrl', 'nativeMatchUrl',
  'hostGameSummaryUrl', 'organizerMatchUrl', 'sourceMatchUrl', 'sourceGameUrl', 'fisRaceUrl', 'officialRaceUrl',
]

function fixtureKeys(row, ibsfRace) {
  const keys = []
  if (typeof row.frvbMatchId === 'string' && matchUuid.test(row.frvbMatchId)) {
    keys.push('frvb-match:' + row.frvbMatchId.toLowerCase())
  }
  for (const [field, namespace] of Object.entries(identities)) {
    const id = row[field]
    if ((typeof id === 'string' && /^[\w:-]+$/.test(id)) || Number.isSafeInteger(id)) {
      keys.push(`${namespace}:${id}`)
    }
  }
  const declaredNamespace = explicitNamespaces.get(row.nativeIdNamespace)
  if (declaredNamespace && /^\d+$/.test(row.nativeId)) {
    keys.push(`${declaredNamespace}:${row.nativeId}`)
  }
  if (row.nativeMatchIdNamespace === 'WKBL DataLab game ID' &&
      /^\d{8}$/.test(row.nativeMatchId) &&
      row.nativeMatchSource === `https://datalab.wkbl.or.kr/gameinfo?id=${row.nativeMatchId}`) {
    keys.push(`wkbl-datalab-match:${row.nativeMatchId}`)
  }
  const rfedhSchedule = /^https:\/\/www\.hockey\.fedhielo\.com\/league\/(\d+)\?liga=(\d+)$/
  const rfedhLeague = rfedhSchedule.exec(row.scheduleSource)
  if (rfedhLeague && Number.isSafeInteger(row.matchNumber) && row.matchNumber > 0 &&
      row.fixtureKey === `rfedh:lnhh:2026-27:${rfedhLeague[2]}:${row.matchNumber}`) {
    keys.push(`rfedh-league-match:${rfedhLeague[1]}:${rfedhLeague[2]}:${row.matchNumber}`)
  }
  if (row.gameCentre && URL.canParse(row.gameCentre)) {
    const url = new URL(row.gameCentre)
    const match = url.searchParams.get('match')
    if (url.origin === 'https://schedule.wnbl.com.au' && url.pathname === '/match' &&
        url.searchParams.get('league') === 'WNBL' && matchUuid.test(match) && match === row.officialId) {
      keys.push(`wnbl-match:${match.toLowerCase()}`)
    }
  }
  // IBU competition URLs carry the race ID. Programme rows can refer to it
  // but only official scheduled race rows participate in the fixture join.
  const ibuSource = typeof row.source === 'string' && typeof row.startsUtc === 'string'
    ? row.source.match(/^https:\/\/www\.biathlonworld\.com\/(?:[a-z]{2}\/)?(?:results|startlist)\/(BT\d{4}[A-Z0-9_]+)\/?(?:[?#].*)?$/)
    : null
  if (ibuSource) keys.push(`ibu-race:${ibuSource[1]}`)
  if (ibsfRace && /^\d{6}$/.test(row.ibsfCompetitionId)) {
    keys.push(`ibsf-competition:${row.ibsfCompetitionId}`)
  }
  const nzcArchive = /^https:\/\/archive\.blackcaps\.co\.nz\/Scorecards\/\d+\/\d+\.html$/
  if (nzcArchive.test(row.sourceMatchUrl) && /^w?tt\d+$/.test(row.archiveMatchId)) {
    keys.push(`nzc-t20-archive-match:${row.archiveMatchId}`)
  }
  const usCurling = typeof row.sourceMatchUrl === 'string'
    ? row.sourceMatchUrl.match(/^https:\/\/uscaeventofficiating\.com\/event\/(\d+)\/draw\/(\d+)\/?$/)
    : null
  if (usCurling && usCurling[2] === row.matchId) {
    keys.push(`usa-curling-event-draw:${usCurling[1]}:${usCurling[2]}`)
  }
  // Club pairs appear twice on double-header dates. The league's match ID
  // survives URL suffixes and distinguishes the women's and men's games.
  const aplMatch = /^https:\/\/aleagues\.com\.au\/match\/a-league-(?:men|women)\/[a-z0-9-]+\/?$/
  if (aplMatch.test(row.nativeMatchUrl) && /^[a-z0-9]{25}$/.test(row.nativeId)) {
    keys.push(`apl-match:${row.nativeId}`)
  }
  if (typeof row.fixtureUrl === 'string' && /^\d+$/.test(row.fppMatchCenterId) &&
      row.fixtureUrl === `https://fpp.assyssoftware.es/intranet/web/partido.asp?id=${row.fppMatchCenterId}`) {
    keys.push(`fpp-rink-hockey-match:${row.fppMatchCenterId}`)
  }
  const worldAthleticsId = row.worldAthleticsCompetitionId
  if (typeof worldAthleticsId === 'string' && /^\d{7}$/.test(worldAthleticsId) &&
      row.worldAthleticsCompetitionSource === `https://worldathletics.org/competition/calendar-results/results/${worldAthleticsId}`) {
    keys.push(`world-athletics-competition:${worldAthleticsId}`)
  }
  const ihfMatch = typeof row.source === 'string'
    ? row.source.match(/^https:\/\/www\.ihf\.info\/competitions\/(?:men|women)\/\d+\/[a-z0-9-]+\/\d+\/match-center\/(\d+)$/)
    : null
  if (ihfMatch && row.nativeId === ihfMatch[1]) keys.push(`ihf-match:${row.nativeId}`)
  const wplGuide = typeof row.leagueMatchCentre === 'string'
    ? row.leagueMatchCentre.match(/^https:\/\/www\.wplt20\.com\/matches\/([^/]+)\/[a-z0-9-]+\/?$/)
    : null
  if (wplGuide && matchUuid.test(wplGuide[1]) && wplGuide[1] === row.nativeGuid) {
    keys.push(`wpl-match:${row.nativeGuid.toLowerCase()}`)
  }
  const wplClubGuide = typeof row.clubLocator?.url === 'string'
    ? row.clubLocator.url.match(/^https:\/\/www\.mumbaiindians\.com\/scores\/[a-z-]+-match-([a-z]+\d+)\/?$/)
    : null
  if (wplClubGuide && wplClubGuide[1] === row.clubLocator.id) {
    keys.push(`mumbai-indians-match:${row.clubLocator.id}`)
  }
  for (const field of fixtureLinks) {
    if (typeof row[field] !== 'string') continue
    const aquaticsClubMatch = row[field].match(
      /^https:\/\/europeanaquatics\.org\/sports\/water-polo\/club-competitions\/schedule\/#\/match-details\/(?:startlist|results|matchstats)\/([A-Z]{3}\/\d+\/[A-Z]\d{2}\/\d+\/[A-Z0-9]{3}\/[A-Z0-9]{3}\/EA\d{2})$/,
    )
    if (aquaticsClubMatch) {
      keys.push('ea-club-match:' + aquaticsClubMatch[1])
      continue
    }
    try {
      const url = new URL(normalizeUrl(row[field]))
      if (!url.username && !url.password && ![...url.searchParams.keys()].some(
        name => /token|password|secret|session|credential|signature|^key$|^auth$/i.test(name))) {
        keys.push('fixture-url:' + url.href)
      }
    } catch {
      // Invalid or sensitive URLs do not participate in the public audit.
    }
  }
  return new Set(keys)
}

export function auditEditionIdentities(rows) {
  const byKey = new Map()
  const sourcesWithFixtureKeys = new Set()
  const keysPerBatch = rows.map(row => row.editionKeys?.length ?? Number(Boolean(row.editionKey)))
  const keyedEditions = keysPerBatch.reduce((count, keys) => count + keys, 0)
  const batchesWithEditionKeys = keysPerBatch.filter(keys => keys > 0).length
  let fixtureObservations = 0

  for (const { file, receipt } of rows) {
    function recordFixture(keys, path) {
      if (!keys.size) return
      fixtureObservations++
      sourcesWithFixtureKeys.add(file)
      for (const key of keys) {
        if (!byKey.has(key)) byKey.set(key, [])
        byKey.get(key).push({ file, path: path || '.' })
      }
    }

    const editionKey = receipt?.edition?.key
    const lundYear = typeof editionKey === 'string' && editionKey.match(/^basketball:lundaspelen:(\d{4})$/)?.[1]
    const lundMatchCentre = lundYear &&
      `https://lundaspelenbasketball.cupmanager.net/${lundYear}/result/match/`
    if (lundMatchCentre && receipt.matchCentrePrefix === lundMatchCentre && Array.isArray(receipt.fixtureManifest)) {
      for (const [dayIndex, day] of receipt.fixtureManifest.entries()) {
        if (!Array.isArray(day.nativeFixtureIds)) continue
        for (const [index, id] of day.nativeFixtureIds.entries()) {
          if (typeof id === 'string' && /^\d+$/.test(id)) {
            recordFixture(new Set([`fixture-url:${lundMatchCentre}${id}`]), `fixtureManifest[${dayIndex}].nativeFixtureIds[${index}]`)
          }
        }
      }
    }

    const bowlsEdition = receipt?.edition?.editionKey
    const isPotters = /^world-bowls-tour:potters:\d{4}$/.test(bowlsEdition) &&
      receipt?.selectedScope?.fixtureSource === 'https://www.pottersresorts.com/world-bowls/schedule/'
    const ibsfEvents = new Set()
    for (const source of Object.values(receipt?.sources ?? {})) {
      if (typeof source !== 'string' || !URL.canParse(source)) continue
      const url = new URL(source)
      if (url.origin === 'https://www.ibsf.org' && url.pathname === '/en/races-and-results' &&
          !url.username && !url.password) {
        const event = url.searchParams.get('tx_fmresults_list[event_id]')
        const season = url.searchParams.get('tx_fmresults_list[season_id]')
        if (/^\d{6}$/.test(event) && /^\d{7}$/.test(season)) ibsfEvents.add(event)
      }
    }
    // Heat programme rows reuse the competition ID, so only organizer race lists qualify.
    const stops = Array.isArray(receipt?.stops) ? receipt.stops : []
    const ibsfRaces = new Set([receipt, ...stops]
      .filter(stop => ibsfEvents.has(stop?.organizerEventId) && Array.isArray(stop.races))
      .flatMap(stop => stop.races))
    function visit(node, path = '') {
      if (!node || typeof node !== 'object') return
      if (Array.isArray(node)) {
        node.forEach((item, index) => visit(item, `${path}[${index}]`))
        return
      }
      const keys = fixtureKeys(node, ibsfRaces.has(node))
      if (isPotters && /^fixtures\[\d+\]$/.test(path) && /^[A-Za-z0-9 ]+$/.test(node.officialPrintedMatchLabel ?? '')) {
        const label = node.officialPrintedMatchLabel.trim().toLowerCase().replaceAll(/ +/g, '-')
        if (label) keys.add(`${bowlsEdition}:${label}`)
      }
      recordFixture(keys, path)
      for (const [key, child] of Object.entries(node)) visit(child, path ? path + '.' + key : key)
    }
    visit(receipt)
  }

  const repeatedKeys = [...byKey].filter(([, references]) => references.length > 1)
    .map(([key, references]) => ({ key, references }))
    .sort((a, b) => a.key.localeCompare(b.key))
  return {
    indexedEditions: rows.length,
    keyedEditions,
    batchesWithEditionKeys,
    batchesWithoutEditionKeys: rows.length - batchesWithEditionKeys,
    jsonReceipts: rows.filter(row => row.receipt).length,
    sourcesWithFixtureKeys: sourcesWithFixtureKeys.size,
    fixtureObservations,
    distinctFixtureKeys: byKey.size,
    repeatedKeys,
    rule: 'Repeated keys require canonical fixture reuse. Programme IDs and generic native IDs lack a safe cross-edition join.',
    productionWrites: 0,
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(auditEditionIdentities(readEditionIndex()), null, 2))
}
