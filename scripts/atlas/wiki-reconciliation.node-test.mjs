import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import { candidateProgress, profileQueue } from './wiki-queue.mjs'

const read = path => readFileSync(new URL('../../'+path, import.meta.url), 'utf8')
const load = part => JSON.parse(read('docs/data/atlas-wiki-'+part+'.json'))
const baseline = load('baseline')
const plan = load('research-plan')
const reconciliation = load('reconciliation')
const byId = rows => new Map(rows.map(row => [row.id, row]))
const candidates = byId(baseline.candidates)
const headings = byId(plan.inventoryHeadings)
const archives = byId(reconciliation.archiveCandidates)
const crosswalk = load('app-crosswalk-review')
const routes = new Map(crosswalk.records.map(route => [route.routeId, route]))

function verifyInputs(receipt) {
  assert.equal(receipt.scopeVersion, baseline.scopeVersion)
  assert.equal(receipt.sourceRevision, baseline.source.revision)
  for (const key of ['productionEligible','importEligible','publicationEligible']) {
    assert.equal(receipt[key], false)
  }
  assert.ok(receipt.inputs.length >= 2)
  const files = new Set()
  for (const {file,sha256} of receipt.inputs) {
    assert.match(file, /^docs\/data\/atlas-wiki-(baseline|research-plan|reconciliation)\.json$/)
    assert.ok(!files.has(file), file)
    files.add(file)
    const hash = createHash('sha256').update(read(file).replaceAll('\r\n','\n')).digest('hex')
    assert.equal(sha256, hash, file)
  }
}

test('heading review preserves the covered paths and reference IDs', () => {
  const receipt = load('heading-review')
  verifyInputs(receipt)
  const planned = plan.reconciliationBatches.filter(batch => batch.headingIds)
  assert.deepEqual(receipt.batches.map(batch => batch.batchId), planned.map(batch => batch.id))
  assert.equal(receipt.headingCount, headings.size)
  for (const [index,batch] of receipt.batches.entries()) {
    assert.deepEqual(batch.rows.map(row => row.id), planned[index].headingIds)
    for (const row of batch.rows) {
      const heading = headings.get(row.id)
      assert.equal(row.label, heading.label)
      assert.deepEqual(row.sectionPath, heading.sectionPath)
      assert.ok(row.childOccurrences >= 0)
      for (const id of row.related ?? []) assert.ok(candidates.has(id), id)
      for (const id of row.archive ?? []) assert.ok(archives.has(id), id)
      if (row.route) assert.ok(routes.has(row.route), row.route)
    }
  }
})

test('archive comparison covers each unmatched row once and preserves real evidence references', () => {
  const receipt = load('archive-difference-review')
  verifyInputs(receipt)
  const planned = plan.reconciliationBatches.filter(batch => batch.archiveIds)
  assert.deepEqual(receipt.batches.map(batch => batch.batchId), planned.map(batch => batch.id))
  assert.equal(receipt.archiveCount, reconciliation.counts.archiveWithoutExactWikiCandidate)
  const totals = {}
  for (const [index,batch] of receipt.batches.entries()) {
    assert.deepEqual(batch.rows.map(row => row.archiveId), planned[index].archiveIds)
    for (const row of batch.rows) {
      const archive = archives.get(row.archiveId)
      assert.equal(archive.wikiCandidateIds.length, 0)
      assert.equal(row.archiveLabel, archive.label)
      assert.equal(row.canonicalSportId, null)
      assert.deepEqual(row.candidateEvidence.map(item => item.id), row.candidateIds)
      for (const id of row.headingIds) assert.ok(headings.has(id), id)
      for (const item of row.candidateEvidence) {
        assert.equal(item.sourceLabel, candidates.get(item.id).label)
        assert.match(item.receipt, /^atlas-wiki-i\d{3}-first-review\.json$/)
        const evidence = JSON.parse(read('docs/data/'+item.receipt))
        assert.ok(evidence.records.some(record => record.candidateId === item.id), item.id)
      }
      totals[row.kind] = (totals[row.kind] ?? 0) + 1
    }
  }
  assert.deepEqual(totals, receipt.counts)
})

test('cross-batch relations link distinct, known candidate pairs', () => {
  const receipt = load('cross-batch-review')
  verifyInputs(receipt)
  const seen = new Set()
  const acceptedIds = new Set(load('accepted-research-identities').records.map(row => row.candidateId))
  for (const relation of receipt.relationships) {
    const ids = relation.subjects.map(subject => subject.candidateId)
    assert.equal(new Set(ids).size, 2)
    const key = ids.sort().join(':')
    assert.ok(!seen.has(key), key)
    seen.add(key)
    for (const subject of relation.subjects) {
      assert.equal(candidates.get(subject.candidateId).label, subject.sourceLabel)
    }
    if (relation.kind === 'repeated_scope' || relation.kind === 'alias_candidate') {
      assert.ok(!ids.every(id => acceptedIds.has(id)), key)
    }
  }
})

test('accepted research identities preserve occurrence provenance and have no production credit', () => {
  const receipt = load('accepted-research-identities')
  verifyInputs(receipt)
  assert.equal(receipt.records.length, receipt.counts.acceptedResearchIdentities)
  assert.equal(new Set(receipt.records.map(row => row.candidateId)).size, receipt.records.length)
  const archiveIds = receipt.records.flatMap(row => row.existingArchiveIds)
  assert.equal(new Set(archiveIds).size, archiveIds.length)
  const archiveDifferences = new Map(load('archive-difference-review').batches.flatMap(batch =>
    batch.rows.map(row => [row.archiveId, {batchId: batch.batchId, ...row}])))
  const aliasIds = new Set(archiveIds)
  let linkedAliases = 0
  const wikiAliasIds = new Set(receipt.records.map(row => row.candidateId))
  let linkedWikiAliases = 0
  let laterAdmissions = 0
  assert.equal(receipt.records.filter(row => row.dossier).length, receipt.counts.dossiersWithStagedEvidence)
  const packByCandidate = new Map(plan.conditionalDossierBatches.flatMap(batch =>
    batch.candidateIds.map(id => [id, batch.id])))
  for (const row of receipt.records) {
    const candidate = candidates.get(row.candidateId)
    assert.equal(row.label, candidate.label)
    assert.deepEqual(row.occurrenceIds, candidate.occurrences.map(item => item.occurrenceId))
    assert.deepEqual(row.existingArchiveIds, candidate.existingArchiveIds)
    assert.equal(row.canonicalSportId, null)
    assert.equal(row.acceptedFor, 'research_profiling')
    assert.equal(row.plannedDossierBatchId, packByCandidate.get(row.candidateId))
    for (const alias of row.researchArchiveAliases ?? []) {
      const review = archiveDifferences.get(alias.archiveId)
      assert.ok(review && !aliasIds.has(alias.archiveId), alias.archiveId)
      assert.deepEqual(review.candidateIds, [row.candidateId])
      assert.equal(alias.label, review.archiveLabel)
      assert.equal(alias.archiveDifferenceBatchId, review.batchId)
      assert.equal(alias.usage, 'research_scope_and_search_only')
      aliasIds.add(alias.archiveId)
      linkedAliases++
    }
    if (row.governingEvidence) {
      const evidence = JSON.parse(read('docs/'+row.firstReview))
      const record = evidence.records.find(item => item.candidateId === row.candidateId)
      assert.equal(record.decision, row.scopeType === 'discipline' ? 'discipline_candidate' : 'sport_candidate')
      assert.deepEqual(row.governingEvidence, record.evidenceIds.map(key => evidence.sources[key]))
    }
    if (row.additionalScopeEvidence) {
      const evidence = JSON.parse(read('docs/'+row.firstReview))
      const initial = evidence.records.find(record => record.candidateId === row.candidateId)
      assert.equal(row.additionalScopeEvidence.previousDecision, initial.decision)
      assert.ok(row.additionalScopeEvidence.sourceUrls.length > 1)
      assert.ok(row.additionalScopeEvidence.sourceUrls.every(url => url.startsWith('https://')))
      laterAdmissions++
    }
    for (const alias of row.sameScopeWikiCandidates ?? []) {
      assert.ok(!wikiAliasIds.has(alias.candidateId), alias.candidateId)
      const pair = [row.candidateId, alias.candidateId].sort()
      const originalMatch = load('cross-batch-review').relationships.some(relation => relation.kind === 'repeated_scope'
        && relation.subjects.map(subject => subject.candidateId).sort().join() === pair.join())
      if (!originalMatch) {
        const evidence = alias.scopeEvidence
        assert.ok(evidence?.basis && evidence.usage === 'research_scope_only')
        assert.ok(evidence.sourceUrls?.length >= 2 && evidence.sourceUrls.every(url => url.startsWith('https://')))
        const original = JSON.parse(read('docs/' + evidence.firstReview))
        assert.ok(original.records.some(record => record.candidateId === alias.candidateId))
      }
      assert.deepEqual(alias.occurrenceIds, candidates.get(alias.candidateId).occurrences.map(item => item.occurrenceId))
      wikiAliasIds.add(alias.candidateId)
      linkedWikiAliases++
    }
    if (row.existingRouteKey) {
      const route = routes.get(row.existingRouteKey)
      assert.equal(route.scope, 'sport')
      assert.ok(route.primaryReferences.some(reference => reference.id === row.candidateId))
    }
    if (row.dossier) {
      assert.match(row.dossier, /^atlas-dossier-[a-z0-9-]+\.md$/)
      assert.ok(read('docs/'+row.dossier).includes(row.candidateId))
    }
  }
  assert.equal(linkedAliases, receipt.counts.researchArchiveAliasLinks)
  assert.equal(linkedWikiAliases, receipt.counts.sameScopeWikiCandidateLinks)
  assert.equal(laterAdmissions, receipt.counts.followupScopeAdmissions)
})

test('standalone sport decisions cover every provisional sport exactly once', () => {
  const review = load('standalone-sport-review')
  verifyInputs(review)
  const accepted = new Map(load('accepted-research-identities').records.map(row => [row.candidateId, row]))
  const provisional = new Map()
  for (const batch of plan.reconciliationBatches.filter(row => row.kind === 'inventory_identity_and_reuse')) {
    const receipt = load(batch.id.slice(5).toLowerCase()+'-first-review')
    for (const row of receipt.records.filter(record => record.decision === 'sport_candidate')) {
      provisional.set(row.candidateId, batch.id)
    }
  }
  const pending = new Set([...provisional.keys()].filter(id => !accepted.has(id)))
  const reviewed = new Set()
  let admissions = 0
  for (const row of review.records) {
    assert.ok(!reviewed.has(row.candidateId), row.candidateId)
    reviewed.add(row.candidateId)
    assert.equal(row.sourceBatch, provisional.get(row.candidateId))
    assert.equal(row.label, candidates.get(row.candidateId).label)
    assert.ok(plan.conditionalDossierBatches.some(batch =>
      batch.id === row.plannedDossierBatchId && batch.candidateIds.includes(row.candidateId)))
    assert.ok(row.decisionBasis && row.evidenceUrls.length && row.evidenceUrls.every(url => /^https:\/\//.test(url)))
    assert.ok(accepted.has(row.acceptedTargetCandidateId), row.candidateId)
    if (row.outcome === 'admitted_for_research') {
      assert.equal(row.acceptedTargetCandidateId, row.candidateId)
      admissions++
    } else {
      assert.ok(['same_sport', 'equivalent_in_governed_scope'].includes(row.outcome))
      assert.ok(pending.delete(row.candidateId), row.candidateId)
    }
  }
  assert.equal(pending.size, 0)
  assert.deepEqual(review.counts, {
    reviewed: reviewed.size,
    admissions,
    existingProfilesReused: reviewed.size - admissions,
  })
})

test('nested sporting objects have one source identity and no duplicate profile in the active queue', () => {
  const nested = load('nested-scope-review')
  verifyInputs(nested)
  const acceptance = load('accepted-research-identities')
  const resolved = new Set(acceptance.records.map(row => row.candidateId))
  const admitted = new Set(resolved)
  const refs = new Set(), counts = {}
  for (const row of nested.records) {
    const candidate = candidates.get(row.candidateId)
    assert.ok(candidate && !resolved.has(row.candidateId) && !refs.has(row.researchRef), row.candidateId)
    resolved.add(row.candidateId)
    refs.add(row.researchRef)
    assert.equal(row.canonicalId, null)
    assert.equal(row.label, candidate.label)
    assert.deepEqual(row.occurrences, candidate.occurrences.map(item => item.occurrenceId))
    assert.ok(row.sourceRefs.length && row.sourceRefs.every(ref => Object.hasOwn(nested.sources, ref)))
    if (row.parentHeadingId) assert.ok(headings.has(row.parentHeadingId))
    if (row.parentCandidateId) assert.ok(candidates.has(row.parentCandidateId))
    if (row.relatedCandidateIds) {
      assert.equal(new Set(row.relatedCandidateIds).size, row.relatedCandidateIds.length)
      for (const target of row.relatedCandidateIds) assert.ok(admitted.has(target) && target !== row.candidateId)
    }
    const firstReview = load(row.firstReviewBatch.slice(5).toLowerCase()+'-first-review')
    assert.ok(firstReview.records.some(record => record.candidateId === row.candidateId
      && record.decision === (row.firstReviewDecision ?? 'discipline_candidate')))
    counts[row.recordKind] = (counts[row.recordKind] ?? 0) + 1
  }
  assert.deepEqual(nested.counts, counts)
  const queue = profileQueue(plan, acceptance)
  assert.equal(queue.counts.acceptedSubjects, acceptance.counts.acceptedResearchIdentities)
  assert.equal(queue.counts.subjectsWithoutDrafts + acceptance.counts.dossiersWithStagedEvidence, queue.counts.acceptedSubjects)
  assert.ok(queue.actionable.every(pack => pack.pending && pack.subjects.some(subject => !subject.dossier)))
})

test('pool strokes, race formats and swimming techniques reuse the pool research identity', () => {
  const pool = load('accepted-research-identities').records.find(row => row.candidateId === 'WIKI-4ca35e37fa15fc4c')
  assert.equal(pool?.dossier, 'atlas-dossier-swimming.md')
  assert.equal(pool?.plannedDossierBatchId, 'WIKI-D412')
  const shapes = load('nested-scope-review').records
  const poolFormats = shapes.filter(row => row.parentCandidateId === pool.candidateId
    && ['pool_swimming_format', 'pool_swimming_technique'].includes(row.recordKind))
  assert.deepEqual(poolFormats.map(row => row.variant), ['backstroke', 'breaststroke', 'butterfly',
    'freestyle', 'individual-medley', 'medley-relay', 'front-crawl'])
  assert.equal(poolFormats.find(row => row.variant === 'front-crawl').recordKind, 'pool_swimming_technique')
  const strokes = shapes.find(row => row.candidateId === 'WIKI-2d511da697e75172')
  assert.equal(strokes.parentCandidateId, pool.candidateId)
  assert.equal(strokes.variant, 'swimming-stroke-family')
  assert.ok(shapes.filter(row => row.recordKind === 'finswimming_format')
    .every(row => row.parentResearchRef === 'cmas-finswimming' && row.parentCandidateId === null))
  const matrix = read('docs/' + pool.dossier).split('## Viewing review')[1].split('## Bulk source receipt')[0]
  const marketCodes = [...matrix.matchAll(/^\| ([A-Z]{2}(?: [A-Z]{2})*) \|/gm)].flatMap(match => match[1].split(' '))
  assert.deepEqual(marketCodes.sort(), [...plan.viewingMarkets.initialCountryCodes].sort())
})

test('frozen candidates count once regardless of review, alias and admission history', () => {
  const firstReviews = plan.reconciliationBatches.filter(batch => batch.candidateIds)
    .map(batch => load(batch.id.slice(5).toLowerCase() + '-first-review'))
  const acceptance = load('accepted-research-identities')
  const standalone = load('standalone-sport-review')
  const nested = load('nested-scope-review')
  const holds = load('followup-holds').records
  const result = candidateProgress(baseline, firstReviews, acceptance, standalone, nested, undefined, holds)
  assert.equal(result.stages.followupUnresolved, holds.length)
  const unresolved = candidateProgress(baseline, firstReviews, acceptance, standalone, nested, 'followup_unresolved', holds)
  assert.deepEqual(unresolved.candidates.map(row=>row.candidateId), holds.map(row=>row.candidateId))
  assert.throws(() => candidateProgress(baseline, firstReviews, acceptance, standalone, nested, undefined, [...holds, holds[0]]), /repeated candidate decision/)
  assert.equal(result.candidateCount, candidates.size)
  assert.equal(Object.values(result.stages).reduce((sum, n) => sum + n, 0), candidates.size)
  assert.equal(result.stages.admittedWithDraft, acceptance.counts.dossiersWithStagedEvidence)
  assert.equal(result.stages.admittedWithDraft + result.stages.admittedAwaitingDraft, acceptance.records.length)
  assert.equal(result.stages.reusesAdmittedProfile, standalone.counts.existingProfilesReused + acceptance.counts.sameScopeWikiCandidateLinks)
  assert.equal(result.stages.retainedWithinParentScope, nested.records.length)
  assert.equal(Object.values(result.firstReviewOnlyByDecision).reduce((sum, n) => sum + n, 0), result.stages.firstReviewOnly)
  const firstReviewByCandidate = new Map(firstReviews.flatMap(sheet =>
    sheet.records.map(row => [row.candidateId, { batchId: sheet.batchId, label: row.sourceLabel, decision: row.decision }])))
  const listed = new Set()
  for (const [decision, count] of Object.entries(result.firstReviewOnlyByDecision)) {
    const queue = candidateProgress(baseline, firstReviews, acceptance, standalone, nested, decision, holds)
    assert.equal(queue.candidateCount, count)
    for (const { candidateId, ...review } of queue.candidates) {
      assert.equal(listed.has(candidateId), false)
      listed.add(candidateId)
      assert.deepEqual(review, firstReviewByCandidate.get(candidateId))
    }
  }
  assert.equal(listed.size, result.stages.firstReviewOnly)
  for (const entry of acceptance.records) {
    assert.equal(listed.has(entry.candidateId), false)
    for (const alias of entry.sameScopeWikiCandidates ?? []) assert.equal(listed.has(alias.candidateId), false)
  }
  for (const entry of [...standalone.records, ...nested.records, ...holds]) assert.equal(listed.has(entry.candidateId), false)
  assert.throws(() => candidateProgress(baseline, firstReviews, acceptance, standalone, nested, 'typo'), /Unknown first-review decision/)
})

test('darts session times and regional carrier evidence stay at their verified scopes', () => {
  const edition = JSON.parse(read('docs/atlas-darts-2026-27-edition.json'))
  verifyInputs(edition)
  const sessions = new Map(edition.sessions.map(row => [row.sessionRef, row]))
  assert.equal(sessions.size, edition.sessions.length)
  assert.equal(sessions.size, edition.counts.sessions)
  assert.equal(new Set(edition.sessions.map(row => row.localDate)).size, edition.counts.sessionDays)
  assert.equal(new Set(edition.sessions.map(row => row.key)).size, edition.counts.sessions)
  assert.deepEqual(sessions.get('S30').phases, ['3', '4'])
  assert.equal(sessions.get('S36').scheduledStartUtc, '2027-01-03T20:00:00Z')
  const orderedMatches = new Set()
  for (const row of edition.playerOrder) {
    assert.equal(sessions.get(row.sessionRef).localDate, '2026-12-27')
    assert.equal(row.scheduledMatchStartUtc, null)
    assert.equal(row.actualStartUtc, null)
    orderedMatches.add(row.sessionRef + '/' + row.order)
  }
  assert.equal(orderedMatches.size, edition.playerOrder.length)
  assert.equal(edition.auditedMatch.actualStartUtc, null)
  assert.equal(sessions.get(edition.auditedMatch.sessionRef).localDate, edition.auditedMatch.date)
  assert.deepEqual(edition.marketMatrix.map(row => row.market), plan.viewingMarkets.initialCountryCodes)
  assert.equal(edition.marketMatrix.filter(row => row.announcedProvider).length, edition.counts.marketsWithNamedEditionProvider)
  assert.equal(edition.marketMatrix.filter(row => row.testedPlayback).length, 0)
  const exactMarkets = edition.marketMatrix.filter(row => row.exactProviderSessionEvidence.length).map(row => row.market)
  assert.equal(exactMarkets.length, edition.counts.marketsWithExactProviderSessionEvidence)
  assert.deepEqual(exactMarkets, ['AU', 'DE', 'ES', 'GB', 'ID', 'IE', 'JP', 'ZA'])
  for (const market of edition.marketMatrix) {
    for (const programme of market.programmeEvidence ?? []) {
      assert.ok(market.exactProviderSessionEvidence.includes(programme.sessionRef))
      assert.ok(programme.sourceRefs.every(source => edition.sources[source]))
      assert.equal(Date.parse(programme.localFrom), Date.parse(programme.programmeStartUtc))
    }
  }
  const irelandFinal = edition.marketMatrix.find(row => row.market === 'IE').programmeEvidence[0]
  assert.equal(irelandFinal.sessionRef, 'S36')
  assert.equal(irelandFinal.programmeStartUtc, '2027-01-03T19:30:00Z')
  const australiaEvening = edition.marketMatrix.find(row => row.market === 'AU').programmeEvidence.find(row => row.sessionRef === 'S28')
  assert.equal(australiaEvening.localFrom.slice(0, 10), '2026-12-29')
  const indonesia = edition.marketMatrix.find(row => row.market === 'ID')
  assert.deepEqual(indonesia.exactProviderSessionEvidence, ['S27', 'S28'])
  for (const listing of indonesia.providerSessionDetail.windows) {
    assert.equal(Date.parse(listing.localFrom), Date.parse(sessions.get(listing.sessionRef).scheduledStartUtc))
    assert.ok(edition.sources[listing.source])
  }
  assert.equal(indonesia.providerSessionDetail.windows[1].localFrom.slice(0, 10), '2026-12-29')
  assert.equal(indonesia.countryServiceRoute, null)
  const southAfrica = edition.marketMatrix.find(row => row.market === 'ZA')
  const evening = southAfrica.providerSessionDetail.windows.find(row => row.sessionRef === 'S30')
  assert.equal(Date.parse(evening.localFrom), Date.parse(sessions.get('S30').scheduledStartUtc))
  assert.equal(evening.localThrough.slice(0, 10), '2026-12-30')
  const japan = edition.marketMatrix.find(row => row.market === 'JP')
  assert.deepEqual(japan.exactProviderSessionEvidence, ['S35', 'S36'])
  for (const listing of japan.programmeEvidence) {
    assert.equal(Date.parse(sessions.get(listing.sessionRef).scheduledStartUtc) - Date.parse(listing.programmeStartUtc), 15 * 60_000)
    assert.equal(listing.nativeServiceProgrammeId, null)
  }
  const nigeria = edition.marketMatrix.find(row => row.market === 'NG')
  assert.deepEqual(nigeria.exactProviderSessionEvidence, [])
  assert.deepEqual(nigeria.conditionalLocalRoute.localStartLead.map(row => row.sessionRef), ['S25', 'S26'])
  assert.equal(nigeria.countryServiceRoute, null)
  const spain = edition.januaryFinalRoundsViewing.ES
  assert.deepEqual(spain.catalogueProgrammes.map(row => row.sessionRef), ['S33', 'S34', 'S35', 'S36'])
  for (const listing of spain.catalogueProgrammes) {
    assert.equal(Date.parse(listing.programmeStartLocal), Date.parse(listing.programmeStartUtc))
    assert.equal(listing.programmeStartUtc, sessions.get(listing.sessionRef).scheduledStartUtc)
  }
  assert.equal(edition.marketMatrix.find(row => row.market === 'CA').announcedProvider, 'Premier Sports Canada')
  assert.equal(edition.marketMatrix.find(row => row.market === 'PL').pdctv, 'conflicting_exclusion')
})

test('Big Bash keeps regional and exact programme evidence apart', () => {
  const bundle = JSON.parse(read('docs/atlas-bbl-2026-27-bundle.json'))
  assert.equal(bundle.productionEligible, false)
  assert.equal(bundle.importEligible, false)
  const fixtures = new Map(bundle.fixtures.map(row => [row.id, row]))
  assert.equal(fixtures.size, bundle.fixtures.length)
  for (const offer of bundle.programmeEvidence) {
    assert.ok(fixtures.has(offer.match))
    assert.ok(offer.sourceRefs.every(source => bundle.sources[source]))
    assert.equal(offer.playbackVerified, false)
    if (offer.tier === 'exact_regional_live_grid') {
      assert.equal(offer.markets.length, 0)
      assert.match(offer.region, /Southern Africa/)
    }
  }
  const ukOpener = bundle.programmeEvidence.find(row => row.match === 15 && row.markets.includes('GB'))
  assert.match(ukOpener.broadcastStartReference, /08:10 UTC/)
  assert.equal(Date.parse(fixtures.get(15).scheduledStartUtc), Date.parse('2026-12-28T08:15:00Z'))
})

test('United Cup preserves local dates, unknown bracket teams and exact-offer scope', () => {
  const bundle = JSON.parse(read('docs/atlas-united-cup-2027-bundle.json'))
  assert.equal(bundle.ties.length, 25)
  assert.equal(new Set(bundle.ties.map(row => row.key)).size, 25)
  const groups = bundle.ties.filter(row => row.group)
  assert.equal(groups.length, 18)
  assert.equal(new Set(groups.flatMap(row => row.teams)).size, 18)
  for (const group of ['A', 'B', 'C', 'D', 'E', 'F']) {
    assert.equal(new Set(groups.filter(row => row.group === group).map(row => row.teams.join('-'))).size, 3)
  }
  assert.equal(bundle.ties.filter(row => row.teams === null).length, 7)
  assert.ok(bundle.ties.every(row => row.actualStartUtc === null))
  const sydney = groups.find(row => row.teams.join('-') === 'FRA-GBR')
  assert.equal(sydney.date, '2027-01-02')
  assert.equal(sydney.scheduledStartUtc, '2027-01-01T23:30:00Z')
  assert.equal(sydney.group, 'D')
  const nig = bundle.marketDirectory.find(row => row.market === 'NG')
  assert.equal(nig.directoryProvider, 'SuperSport')
  assert.equal(nig.evidenceState, 'dated_edition_day_blocks')
  const extra = bundle.additionalMarketProgrammes
  assert.equal(extra.productionEligible, false)
  assert.equal(extra.superSportDays.length, 10)
  assert.equal(new Set(extra.superSportDays.map(day => day.live.masterGridDate)).size, 10)
  assert.deepEqual(extra.markets.filter(market => market.channel).map(market => market.channel.feed), ['VR1A', 'VR1'])
  for (const market of extra.markets) {
    assert.equal(market.exactMatchListing, null)
    assert.equal(market.localPlaybackVerified, false)
  }
  for (const day of extra.superSportDays) {
    assert.equal(day.live.masterCode, 'L')
    assert.equal(day.highlightPremiere?.masterCode ?? 'P', 'P')
    assert.equal(day.highlightRepeat?.masterCode ?? 'R', 'R')
    assert.equal(Date.parse(day.live.conditionalLocal.NG.from), Date.parse(day.live.conditionalLocal.ZA.from))
    assert.equal(Date.parse(day.live.conditionalLocal.NG.from), Date.parse(day.live.conditionalUtcFrom))
  }
  assert.deepEqual(bundle.marketDirectory.map(row => row.market), plan.viewingMarkets.initialCountryCodes)
  assert.ok(bundle.marketDirectory.every(row => row.localPlaybackVerified === false))
  const italy = extra.markets.find(row => row.market === 'IT')
  assert.equal(italy.namedTies.length, 2)
  for (const listing of italy.namedTies) {
    const tie = bundle.ties.find(row => row.key === listing.tieKey)
    assert.equal(Date.parse(listing.eventLocal), Date.parse(tie.scheduledStartUtc))
    assert.equal(listing.programmeStartLocal, null)
  }
  assert.equal(bundle.exactOfferSample.find(row => row.market === 'DE').tieKey, null)
  assert.equal(bundle.jpOffers.find(row => row.day === 10).publishedReplayThrough, '2027-01-24T23:59:00+09:00')
})

test('Budapest result-book fixtures and regional access preserve timing and evidence scope', () => {
  const receipt = JSON.parse(read('docs/atlas-world-athletics-budapest-2026-bundle.json'))
  const discipline = new Map(load('nested-scope-review').records.map(row => [row.researchRef, row.candidateId]))
  assert.deepEqual(receipt.marketMatrix.map(row => row.market), plan.viewingMarkets.initialCountryCodes)
  assert.equal(receipt.marketMatrix.filter(row => row.verifiedAnnouncedService).length, receipt.marketsWithNamedHistoricalService)
  assert.equal(receipt.marketMatrix.filter(row => row.regionalLead).length, receipt.marketsWithSecondaryTerritoryLead)
  const fixtureIds = new Set(receipt.fixtures.map(fixture => fixture.fixtureKey))
  assert.equal(fixtureIds.size, receipt.edition.fixtureSamples)
  for (const { market, verifiedAnnouncedService, regionalLead, currentReplayEntitlement } of receipt.marketMatrix) {
    assert.equal(currentReplayEntitlement, 'unverified')
    for (const claim of [verifiedAnnouncedService, regionalLead].filter(Boolean)) {
      assert.ok(claim.sourceRefs.every(ref => Object.hasOwn(receipt.sources, ref)), market)
    }
  }
  for (const fixture of receipt.fixtures) {
    assert.equal(fixture.frozenCandidateId, discipline.get(fixture.researchRef))
    assert.equal(fixture.canonicalEventId, null)
    assert.equal(fixture.startUtc, new Date(fixture.localDate+'T'+fixture.actualLocalStart+':00+02:00').toISOString())
    assert.ok(receipt.sessions.some(session => fixture.sessionRef === session.ref && fixture.localDate === session.localDate))
    if (fixture.scheduledLocalStart) assert.ok(Object.hasOwn(receipt.sources, fixture.scheduledSourceRef))
  }
  const markets = new Set(receipt.marketMatrix.map(row => row.market))
  for (const sighting of receipt.fixtureViewing) {
    assert.ok(fixtureIds.has(sighting.fixtureKey) && markets.has(sighting.market) && Object.hasOwn(receipt.sources, sighting.sourceRef))
    assert.equal(sighting.currentReplayEntitlement, 'unverified')
  }
  const brazil = receipt.fixtureViewing.find(row => row.market === 'BR')
  assert.equal(brazil.mode, 'historical_exact_final_live_announcement')
  assert.equal(receipt.fixtures.find(row => row.fixtureKey === brazil.fixtureKey).researchRef, '400m-hurdles')
})

test('Chengdu territory evidence stays at edition scope and the sample fixtures retain source evidence', () => {
  const receipt = JSON.parse(read('docs/atlas-world-games-chengdu-2025-bundle.json'))
  assert.deepEqual(receipt.marketMatrix.map(row => row.market), plan.viewingMarkets.initialCountryCodes)
  assert.equal(receipt.marketMatrix.filter(row => row.namedHistoricEditionPartners.length).length, receipt.counts.editionPartnerMarkets)
  assert.ok(receipt.marketMatrix.every(row => row.exactSessionLive === 'unknown' && row.currentReplay === 'unknown'))
  assert.equal(new Set(receipt.events.map(row => row.competitionRef)).size, receipt.events.length)
  const sourceIds = new Set(receipt.sources.map(row => row.id))
  for (const event of receipt.events) {
    assert.equal(event.canonicalEventId, null)
    assert.equal(event.territorialCoverage, 'unknown')
    assert.equal(event.currentReplay, 'unknown')
    assert.equal(candidates.get(event.candidateId).label, event.sportLabel)
    assert.ok(event.proofSourceIds.every(id => sourceIds.has(id)))
  }
  const womenFinal = receipt.events.find(event => event.upstreamMatchId === 'W22')
  assert.equal(womenFinal.localDate, '2025-08-13')
  assert.equal(womenFinal.excludedConflictingDate.localDate, '2025-08-12')
  const canoe = receipt.events.filter(event => event.scheduleCode === 'CPO')
  assert.deepEqual(canoe.map(event => event.scheduledUtc), ['2025-08-16T11:20:00Z', '2025-08-16T12:00:00Z'])
  assert.deepEqual(canoe.map(event => event.upstreamMatchScope.category), ['women', 'men'])
  for (const event of canoe) {
    assert.equal(event.upstreamMatchScope.number, 24)
    assert.equal(event.actualStartUtc, null)
    assert.equal(Date.parse(event.localDate + 'T' + event.localTime + ':00+08:00'), Date.parse(event.scheduledUtc))
  }
})

test('Milano Cortina keeps edition routes and exact-event rights separate', () => {
  const receipt = JSON.parse(read('docs/atlas-milano-cortina-2026-paralympic-bundle.json'))
  assert.deepEqual(receipt.marketMatrix.map(row => row.market), plan.viewingMarkets.initialCountryCodes)
  const providers = new Map(receipt.providers.map(provider => [provider.id, provider]))
  const sources = new Set(receipt.sources.map(source => source.id))
  assert.equal(receipt.counts.publisherReferences, providers.size)
  assert.equal(receipt.worldwideNonexclusiveAudio.mode, 'audio')
  for (const row of receipt.marketMatrix) {
    assert.ok(sources.has(row.sourceRef))
    assert.equal(row.exactSessionLive, 'unknown')
    assert.equal(row.currentReplay, 'unknown')
    assert.equal(new Set(row.destinations.map(item => item.providerId)).size, row.destinations.length)
    for (const item of row.destinations) {
      const provider = providers.get(item.providerId)
      assert.ok(provider)
      if (item.editionPackage) assert.equal(provider.mode, 'daily_highlights_only')
    }
  }
  for (const id of ['trt-tr', 'nrk-no']) assert.equal(providers.get(id).url, null)
  assert.match(providers.get('nine-au').url, /9now\.com\.au\/shows\/paralympic-/)
  assert.equal(providers.get('supersport').mode, 'daily_highlights_announced')
  assert.equal(new Set(receipt.events.map(event => event.sport)).size, receipt.edition.sports)
  for (const event of receipt.events) {
    assert.ok(candidates.has(event.frozenCandidateId))
    assert.ok(event.sourceRefs.every(id => sources.has(id)))
    assert.ok(event.date >= receipt.edition.earliestCompetitionDate && event.date <= receipt.edition.ceremonyWindow.end)
    assert.equal(event.canonicalEventId, null)
  }
  const eventKeys = new Set(receipt.events.map(event => event.key))
  for (const overlay of receipt.eventViewing) {
    assert.ok(eventKeys.has(overlay.eventKey))
    assert.ok(sources.has(overlay.sourceRef))
    assert.ok(plan.viewingMarkets.initialCountryCodes.includes(overlay.market))
    assert.equal(overlay.currentPlayback, 'unknown')
  }
  const bankedSlalom = receipt.events.find(event => event.key === 'snowboard-m-banked-slalom-sb-ul')
  assert.equal(bankedSlalom.date, '2026-03-13')
  assert.equal(bankedSlalom.scheduledProgrammeStart, '09:00')
  assert.equal(bankedSlalom.actualStart, null)
})

test('Formula E revisions preserve race keys, date precision and territorial scope', () => {
  const receipt = JSON.parse(read('docs/atlas-formula-e-2027-bundle.json'))
  const series = load('nested-scope-review').records.find(row => row.researchRef === receipt.edition.seriesRef)
  assert.equal(series.candidateId, receipt.edition.candidateId)
  assert.equal(series.parentCandidateId, receipt.edition.parentCandidateId)
  assert.deepEqual(receipt.marketMatrix.map(row => row.market), plan.viewingMarkets.initialCountryCodes)
  const races = new Map(receipt.races.map(race => [race.key, race]))
  assert.equal(races.size, 21)
  assert.equal(new Set(receipt.races.map(race => race.venueKey)).size, 13)
  assert.deepEqual(receipt.races.map(race => race.round), Array.from({ length: 21 }, (_, index) => index + 1))
  for (const race of receipt.races) {
    assert.equal(race.key, `formula-e:s13:${race.venueKey}:${race.venueRace}`)
    assert.ok(race.sourceRefs.every(ref => receipt.sources[ref]))
    assert.equal(race.canonicalEventId, null)
    assert.equal(race.result, null)
    assert.equal(race.sessions.some(session => session.kind === 'race'), race.raceTimePrecision === 'scheduled_minute')
    const local = new Intl.DateTimeFormat('sv-SE', {
      timeZone: race.timezone, dateStyle: 'short', timeStyle: 'short',
    })
    for (const session of race.sessions) {
      assert.equal(local.format(new Date(session.scheduledStartUtc)), `${session.localDate} ${session.scheduledLocalStart}`)
      assert.equal(session.actualStartUtc, null)
      assert.ok(race.sourceRefs.includes(session.sourceRef))
    }
  }
  assert.equal(races.get('formula-e:s13:jeddah:1').raceLocalDate, '2027-04-16')
  assert.equal(races.get('formula-e:s13:jeddah:2').raceLocalDate, '2027-04-17')
  assert.equal(races.get('formula-e:s13:mexico-city:1').sessions.find(s => s.kind === 'race').scheduledStartUtc, '2027-01-16T21:05:00.000Z')
  assert.equal(races.get('formula-e:s13:austin:1').raceTimePrecision, 'date')
  assert.equal(races.get('formula-e:s13:monaco:2').raceTimePrecision, 'date')
  for (const change of receipt.observedChanges) {
    assert.ok(races.has(change.raceKey))
    assert.ok(receipt.sources[change.sourceRef])
    const current = races.get(change.raceKey)
    assert.ok(current.round !== change.previousRound || current.raceLocalDate !== change.previousDate)
  }
  const confirmed = receipt.marketMatrix.filter(row => row.confirmedSeason13)
  assert.deepEqual(confirmed.map(row => row.market), ['AR', 'AU', 'BR', 'GB', 'IE', 'JP', 'NZ', 'US'])
  assert.equal(confirmed.length, receipt.counts.marketsWithConfirmedSeason13)
  for (const row of receipt.marketMatrix) {
    assert.equal(row.currentPlayback, 'unverified')
    if (row.confirmedSeason13) assert.ok(receipt.sources[row.confirmedSeason13.sourceRef])
  }
  for (const listing of receipt.raceListings) {
    assert.ok(races.has(listing.raceKey))
    assert.ok(receipt.sources[listing.sourceRef])
    assert.equal(listing.currentPlayback, 'unverified')
  }
  assert.equal(receipt.raceListings.find(row => row.market === 'NZ').viewerLocalDate, '2027-01-17')
  assert.equal(receipt.raceListings.find(row => row.market === 'SG').viewerLocalDate, '2027-01-17')
  assert.ok(!receipt.marketMatrix.some(row => row.market === 'SG'))
  const [openerListings] = receipt.organizerRaceBroadcastListings
  const opener = races.get(openerListings.raceKey)
  assert.equal(openerListings.rawTerritoryCount, openerListings.reviewedPanelMarkets.length + openerListings.marketHolds.length + openerListings.outOfPanelTerritoryCount)
  assert.equal(openerListings.urlPrecision, 'shared_service_hub')
  assert.equal(openerListings.eligibleForLocalWatchLink, false)
  assert.deepEqual(openerListings.marketHolds.map(row => row.market), ['RU'])
  assert.ok(openerListings.marketHolds.every(row => row.conflictingSourceRefs.every(ref => receipt.sources[ref])))
  assert.ok(openerListings.reviewedPanelMarkets.includes('GB'))
  assert.ok(openerListings.reviewedPanelMarkets.includes('FR'))
  assert.ok(!openerListings.reviewedPanelMarkets.some(market => ['CA', 'MX', 'NG', 'RU'].includes(market)))
  const panel = new Set(receipt.marketMatrix.map(row => row.market))
  const exactPanel = new Set([...receipt.raceListings.map(row => row.market), ...openerListings.reviewedPanelMarkets].filter(market => panel.has(market)))
  assert.equal(exactPanel.size, receipt.counts.panelMarketsWithExactRaceListings)
  assert.equal(openerListings.currentPlayback, 'unverified')
  assert.equal(openerListings.sessions.length, 4)
  for (const session of openerListings.sessions) {
    assert.equal(session.scheduledTrackStartUtc, opener.sessions.find(row => row.kind === session.kind).scheduledStartUtc)
    assert.ok(Date.parse(session.broadcasterAirtimeUtc) <= Date.parse(session.scheduledTrackStartUtc))
    assert.ok(receipt.sources[session.sourceRef].endsWith('/broadcasts'))
  }
  assert.equal(openerListings.sessions.find(row => row.kind === 'race').broadcasterAirtimeUtc, '2027-01-16T20:30:00.000Z')
  assert.equal(receipt.marketMatrix.find(row => row.market === 'MX').confirmedSeason13, null)
})

test('African competition research separates exact national awards and historic leads', () => {
  const bundle = JSON.parse(read('docs/atlas-africa-competition-editions.json'))
  const plan = JSON.parse(read('docs/data/atlas-wiki-research-plan.json'))
  const { wafcon2026: football, bal2027: basketball } = bundle
  for (const competition of [football, basketball]) {
    assert.deepEqual(competition.rightsPanel.map(row => row.market), plan.viewingMarkets.initialCountryCodes)
    assert.ok(competition.rightsPanel.every(row => row.currentPlayback === 'unverified'))
  }
  const rights = new Map(football.rightsPanel.map(offer => [offer.market, offer]))
  assert.equal(rights.get('NG').historicEvidence.channel, '202')
  assert.equal(rights.get('GB').historicEvidence.service, 'E4')
  assert.equal(rights.get('CA').status, 'unknown')
  assert.equal(rights.get('ZA').status, 'historic_regional_lead')
  assert.equal(Date.parse(football.final.scheduledAtLocal), Date.parse(football.final.scheduledAtUtc))
  assert.equal(football.final.actualAtUtc, null)
  assert.equal(basketball.schedule.groups.reduce((sum, group) => sum + group.fixtureCountAnnounced, 0), 30)
  assert.ok(basketball.schedule.groups.every(group => group.exactGames.length === 0))
  assert.ok(basketball.rightsPanel.every(offer => offer.status === 'unknown'))
  assert.equal(bundle.importEligible, false)
})

test('Tour de Ski keeps host programme clocks and market-specific coverage separate', () => {
  const bundle = JSON.parse(read('docs/atlas-tour-de-ski-2027-bundle.json'))
  const plan = JSON.parse(read('docs/data/atlas-wiki-research-plan.json'))
  assert.deepEqual(bundle.marketPanel.map(row => row.market), plan.viewingMarkets.initialCountryCodes)
  assert.equal(bundle.importEligible, false)
  assert.equal(bundle.productionEligible, false)
  assert.deepEqual(bundle.stages.map(row => row.stage), [1, 2, 3, 4, 5, 6, 7, 8])
  assert.equal(bundle.stages.flatMap(row => row.sessions).length, 16)
  for (const stage of bundle.stages) {
    assert.equal(stage.source, bundle.venues[stage.venue].source)
    assert.ok(bundle.sources[stage.source])
    for (const session of stage.sessions) {
      assert.ok(session.local.startsWith(stage.date))
      assert.ok(session.local.endsWith(bundle.edition.localOffset))
      assert.equal(new Date(session.local).toISOString().replace('.000Z', 'Z'), session.utc)
      assert.equal(session.actualUtc, null)
    }
  }
  for (const market of bundle.marketPanel) {
    assert.equal(market.playback, 'unverified')
    for (const offer of market.evidence) {
      assert.ok(bundle.sources[offer.source])
      assert.ok(offer.stages?.every(stage => bundle.stages.some(row => row.stage === stage)) ?? true)
      if (offer.programmeLocal) {
        assert.equal(Date.parse(offer.programmeLocal), Date.parse(offer.programmeUtc))
        assert.equal(offer.programmeLocal.slice(0, 10), bundle.stages.find(row => row.stage === offer.stages[0]).date)
      }
    }
  }
  const austrianWomen = bundle.marketPanel.find(row => row.market === 'AT').evidence.find(row => row.source === 'atWomenMass')
  assert.equal(austrianWomen.programmeUtc, '2027-01-02T09:20:00Z')
  assert.equal(bundle.stages[1].sessions.find(row => row.group === 'women').utc, '2027-01-02T09:25:00Z')
  assert.equal(bundle.stages[2].sessions.find(row => row.group === 'women').utc, '2027-01-03T12:20:00Z')
  assert.equal(bundle.fisNativeSchedule.races.find(row => row.codex === '0027').earlierClockEvidence.timeCET, '10:15')
  assert.equal(bundle.fisNativeSchedule.races.find(row => row.codex === '0029').earlierClockEvidence.timeCET, '13:15')
  const norway = bundle.marketPanel.find(row => row.market === 'NO')
  assert.deepEqual(norway.evidence.filter(offer => offer.status === 'country_guide_evidence').map(offer => [offer.provider, offer.stages]), [
    ['Viaplay', [1, 2, 3]], ['TV 2', [4, 5, 6, 7, 8]],
  ])
  const norwegianWindows = norway.evidence.filter(offer => offer.source === 'noLinearGuide')
  assert.equal(norwegianWindows.length, 6)
  assert.equal(norwegianWindows[0].scheduledAirtime.utc, '2027-01-01T10:40:00Z')
  const czechProgrammes = bundle.additionalMarketPanel.find(row => row.market === 'CZ').evidence
  assert.equal(czechProgrammes.length, 14)
  const czechLive = bundle.additionalMarketPanel[0].onlineProgrammes
  assert.equal(czechLive.length, 7)
  assert.equal(czechLive.filter(row => !czechProgrammes.some(linear => linear.programmeId === row.programmeId)).length, 2)
  const czechWomen = czechProgrammes.find(row => row.programmeId === '227471291251002')
  assert.equal(czechWomen.listedPlayerAvailability.availableFromUtc, '2027-01-02T09:20:00Z')
  assert.equal(czechWomen.linearAirings[0].utc, '2027-01-02T17:15:00Z')
  assert.equal(czechWomen.linearAirings[1].utc, '2027-01-03T02:20:00Z')
  assert.equal(bundle.marketPanel.find(row => row.market === 'NG').evidence.length, 0)
  assert.equal(bundle.stages.at(-1).sessions.find(row => row.group === 'women').utc, '2027-01-10T14:40:00Z')
})

test('World Juniors preserves edition blackouts, local listings and Alberta clocks', () => {
  const bundle = JSON.parse(read('docs/atlas-world-juniors-2027-bundle.json'))
  const plan = JSON.parse(read('docs/data/atlas-wiki-research-plan.json'))
  const policy = bundle.territoryPolicy
  const panel = plan.viewingMarkets.initialCountryCodes
  assert.deepEqual(policy.initialPanelBlocked, panel.filter(code => policy.blockedCountryCodes.includes(code)))
  assert.deepEqual(policy.initialPanelPolicyCovered, panel.filter(code => !policy.blockedCountryCodes.includes(code)))
  assert.deepEqual(Object.keys(bundle.localProviderEvidence).sort(), policy.blockedCountryCodes)
  assert.ok(policy.initialPanelPolicyCovered.includes('NG'))
  assert.ok(policy.initialPanelPolicyCovered.includes('GB'))
  assert.equal(bundle.gates.playbackVerifiedCountryCount, 0)
  assert.equal(bundle.productionEligible, false)
  assert.equal(bundle.importEligible, false)
  assert.equal(bundle.publicationEligible, false)
  const games = new Map(bundle.eventSlice.map(game => [game.key, game]))
  assert.equal(games.size, 6)
  for (const game of games.values()) {
    assert.ok(game.scheduledLocal.endsWith(bundle.edition.timeBasis.offset))
    assert.equal(new Date(game.scheduledLocal).toISOString().replace('.000Z', 'Z'), game.scheduledUtc)
    assert.ok(bundle.edition.venues[game.venue])
    assert.equal(game.actualUtc, null)
  }
  for (const [market, offers] of Object.entries(bundle.localProviderEvidence)) {
    assert.ok(policy.blockedCountryCodes.includes(market))
    for (const offer of offers) {
      assert.ok(bundle.sources[offer.source])
      if (offer.gameKey) {
        assert.ok(games.has(offer.gameKey))
        assert.equal(offer.playbackVerified, false)
      }
      if (offer.listedStartLocal) {
        assert.equal(Date.parse(offer.listedStartLocal), Date.parse(games.get(offer.gameKey).scheduledUtc))
      }
      if (offer.broadcastBeginsLocal) {
        assert.ok(Date.parse(offer.broadcastBeginsLocal) < Date.parse(games.get(offer.gameKey).scheduledUtc))
      }
    }
  }
  assert.ok(Object.values(bundle.localProviderEvidence).every(offers => offers.length))
  assert.equal(games.get('2026-12-27-group-a-de-fi').scheduledUtc, '2026-12-28T01:30:00Z')
  const existing = Object.entries(bundle.existingFixtureMatches.byGameKey)
  assert.deepEqual(existing.map(([gameKey]) => gameKey).sort(), [...games.keys()].sort())
  assert.equal(new Set(existing.map(([, [fixtureId]]) => fixtureId)).size, games.size)
  assert.equal(new Set(existing.map(([, [, providerId]]) => providerId)).size, games.size)
  const canadaLatvia = bundle.localProviderEvidence.LV.find(offer => offer.source === 'lvCanadaExact')
  assert.equal(canadaLatvia.listedStartLocal.slice(0, 10), '2026-12-29')
  const czechSlovakiaUsa = bundle.localProviderEvidence.CZ.find(offer => offer.source === 'czSlovakiaUsa')
  assert.equal(Date.parse(czechSlovakiaUsa.listedStartLocal) - Date.parse(czechSlovakiaUsa.broadcastBeginsLocal), 30 * 60_000)
  const czechCanadaLatvia = bundle.localProviderEvidence.CZ.find(offer => offer.source === 'czCanadaLatvia')
  assert.equal(czechCanadaLatvia.listedStartLocal.slice(0, 10), '2026-12-29')
  const extra = bundle.additionalProgrammeEvidence
  assert.equal(extra.productionEligible, false)
  assert.equal(extra.playbackVerified, false)
  assert.ok(bundle.sources[extra.scheduleSource])
  const extraGames = new Map(extra.records.map(game => [game.iihfGameNumber, game]))
  for (const offer of extra.markets) {
    const game = extraGames.get(offer.gameNumber)
    assert.equal(Date.parse(offer.puckLocal), Date.parse(game.scheduledUtc))
    assert.equal(Date.parse(game.scheduledVenueLocal), Date.parse(game.scheduledUtc))
    assert.equal(offer.playbackVerified, false)
    for (const source of [offer.localRights?.source, offer.programme?.source, offer.otherOffer?.source]) {
      if (source) assert.ok(bundle.sources[source])
    }
  }
  const norwayCanada = extra.markets.find(row => row.market === 'NO' && row.gameNumber === 13)
  assert.equal(norwayCanada.programme.startLocal, '2026-12-30T00:00:00+01:00')
  assert.equal(extraGames.get(13).scheduledVenueLocal, '2026-12-29T17:00:00-06:00')
  const swissCzech = extra.markets.find(row => row.market === 'CZ' && row.gameNumber === 11)
  assert.equal(swissCzech.programme.alternateLinear.listedStart.utc, '2026-12-29T18:15:00Z')
  assert.equal(extraGames.get(11).scheduledUtc, '2026-12-29T18:00:00Z')
  assert.equal(extra.markets.find(row => row.market === 'CH' && row.gameNumber === 17).programme, null)
  assert.equal(extraGames.get(15).publicEventId, '50e7a24f-c803-48ae-b049-b82b09ba5c76')
  assert.equal(extraGames.get(16).publicEventId, 'd194a021-b8f3-4797-a98c-95d1331e3345')
  assert.equal(extraGames.get(17).publicEventId, null)
  assert.equal(extraGames.get(18).publicEventId, null)
  const czechPlayoffs = bundle.playoffViewingEvidence.slots.filter(slot => slot.programmes.CZ?.live)
  assert.deepEqual(czechPlayoffs.map(slot => slot.gameNumber), [22, 23, 24, 25, 26, 27, 28, 29])
  for (const slot of czechPlayoffs) {
    const offer = slot.programmes.CZ.live
    assert.equal(offer.startUtc, slot.scheduledUtc)
    assert.equal(Date.parse(offer.startLocal), Date.parse(offer.startUtc))
  }
  const czechFinal = czechPlayoffs.at(-1).programmes.CZ
  assert.notEqual(czechFinal.recording.programmeId, czechFinal.live.programmeId)
  assert.equal(czechFinal.recording.startLocal, '2027-01-06T10:10:00+01:00')
  assert.ok(extraGames.get(11).publicEventId)

})

test('Spengler Cup preserves knockout territory, bracket slots and programme clocks', () => {
  const bundle = JSON.parse(read('docs/atlas-spengler-cup-2026-bundle.json'))
  assert.deepEqual(bundle.marketMatrix.map(row => row.market), plan.viewingMarkets.initialCountryCodes)
  assert.equal(bundle.importEligible, false)
  const fixtures = new Map(bundle.fixtures.map(row => [row.game, row]))
  assert.equal(fixtures.size, 7)
  for (const fixture of fixtures.values()) {
    assert.equal(Date.parse(fixture.scheduledPuck.local), Date.parse(fixture.scheduledPuck.utc))
    assert.equal(fixture.actualPuckUtc, null)
    assert.equal(fixture.sportEurope.playbackVerified, false)
    assert.equal(fixture.sportEurope.countries.includes('CH'), fixture.phase !== 'group_torriani' && fixture.phase !== 'group_cattini')
  }
  assert.deepEqual(fixtures.get(7).matchParticipants, ['Ilves Tampere', 'HC Davos'])
  assert.deepEqual(fixtures.get(8).matchParticipants, ['U.S. Collegiate Selects', 'Adler Mannheim'])
  assert.equal(fixtures.get(7).bracketSlots, false)
  assert.equal(fixtures.get(9).bracketSlots, true)
  const poland = bundle.marketMatrix.find(row => row.market === 'PL')
  const live = poland.routes.find(row => row.mode === 'scheduled_live')
  assert.deepEqual(live.programmes.map(row => row.game), [7, 8, 9, 10, 11])
  assert.ok(live.programmes.every(row => row.preferredClock === null))
  const final = bundle.swissProgrammes.find(row => row.game === 11)
  assert.equal(final.listedStart.local, '2026-12-31T11:55:00+01:00')
  assert.equal(fixtures.get(11).scheduledPuck.local, '2026-12-31T12:10:00+01:00')
})

test('Pokljuka rights and domestic airtime preserve race and programme scope', () => {
  const bundle = JSON.parse(read('docs/atlas-biathlon-pokljuka-2027-bundle.json'))
  const races = new Map(bundle.events.map(race => [race.id, race]))
  assert.equal(races.size, 4)
  assert.deepEqual(bundle.globalStreaming.excludedMarkets, ['FR', 'CH', 'NO', 'FI', 'SE', 'PL', 'RU', 'BY'])
  for (const market of bundle.exactProgrammes) {
    assert.equal(new Set(market.programme.map(row => row.raceId)).size, 4)
    assert.ok(market.programme.every(row => races.has(row.raceId)))
  }
  const at = bundle.exactProgrammes.find(market => market.market === 'AT')
  const delayed = at.programme.find(row => row.mode === 'scheduled_coverage_after_race_start')
  assert.equal(delayed.clock, '14:50')
  assert.equal(races.get(delayed.raceId).startsLocal, '2027-01-02T14:10:00+01:00')
  assert.equal(bundle.productionEligible, false)
})

test('Lead-in tennis and alpine winter broadcasts retain programme timezone exceptions', () => {
  const tennis = JSON.parse(read('docs/atlas-brisbane-international-2027-bundle.json'))
  assert.equal(tennis.edition.wta.from, '2027-01-03')
  assert.equal(tennis.edition.atp.from, '2027-01-04')
  assert.ok(tennis.australia.programmes.every(row => row.zone === null && row.utc === null))
  const alpine = JSON.parse(read('docs/atlas-alpine-bormio-vitranc-2026-27-bundle.json'))
  for (const offer of alpine.viewing) {
    assert.ok(alpine.sources[offer.source])
    assert.ok(alpine.races.find(race => race.codex === offer.codex).sessions.find(session => session.number === offer.session))
    assert.equal(Date.parse(offer.programmeLocal) || null, Date.parse(offer.programmeUtc) || null)
  }
  const bormio = alpine.races.find(race => race.codex === '0024')
  assert.equal(bormio.sessions[0].scheduledUtc, '2026-12-28T10:30:00Z')
  assert.equal(alpine.viewing.find(offer => offer.market === 'AT' && offer.codex === '0024').programmeUtc, '2026-12-28T10:10:00Z')
})

test('January curling retains the venue-local zone as well as the UTC instant', () => {
  const bundle = JSON.parse(read('docs/atlas-curling-early-january-2027-bundle.json'))
  for (const draw of bundle.miyota.draws) {
    assert.match(draw.local, /[+]09:00$/)
    assert.equal(Date.parse(draw.local), Date.parse(draw.utc))
  }
  for (const session of bundle.lohja.sessions) {
    assert.match(session.local, /[+]02:00$/)
    assert.equal(Date.parse(session.local), Date.parse(session.utc))
  }
  assert.equal(bundle.miyota.viewing[0].windows[1].start.local, '2027-01-01T15:56:00+09:00')
  const mooseJaw = bundle.laterEditions.find(edition => edition.timeZone === 'America/Regina')
  assert.equal(mooseJaw.openingMatches[0].local, '2027-01-07T12:00:00-06:00')
})

test('January ice hockey and handball preserve exact fixture identity and blackout scope', () => {
  const hockey = JSON.parse(read('docs/atlas-iihf-womens-u18-2027-bundle.json'))
  assert.equal(new Set(hockey.fixtures.map(game => game.hockeyCanadaGameId)).size, 12)
  assert.ok(hockey.fixtures.every(game => Date.parse(game.scheduledPuck.local) === Date.parse(game.scheduledPuck.utc)))
  assert.ok(hockey.broadcasterPolicy.notAvailableIn.includes('US'))
  assert.ok(!hockey.broadcasterPolicy.notAvailableIn.includes('FI'))
  const handball = JSON.parse(read('docs/atlas-ihf-mens-world-championship-2027-bundle.json'))
  assert.equal(new Set(handball.openingFixtures.map(game => game.nativeId)).size, 28)
  assert.ok(handball.openingFixtures.every(game => Date.parse(game.startsLocal) === Date.parse(game.startsUtc)))
  const opener = handball.openingFixtures.find(game => game.nativeId === '307513')
  assert.equal(opener.startsLocal, '2027-01-13T17:30:00+01:00')
  const preliminary = [...handball.openingFixtures, ...handball.linkedLaterFixtures]
  assert.equal(preliminary.length, 48)
  assert.ok(preliminary.every(game => Date.parse(game.startsLocal) === Date.parse(game.startsUtc)))
  for (const group of 'ABCDEFGH') assert.equal(preliminary.filter(game => game.group === group).length, 6)
  assert.equal(handball.bracketSchedule.length, 64)
  assert.equal(new Set([...preliminary, ...handball.bracketSchedule].map(game => game.nativeId)).size, 112)
  assert.ok(handball.bracketSchedule.every(game => game.startsLocal === null && game.startsUtc === null && game.startPrecision === 'date_only'))
  assert.equal(handball.productionEligible, false)
})

test('venue comparison never treats a place reference as a reviewed map point', () => {
  const receipt = JSON.parse(read('docs/atlas-wiki-venue-event-crosswalk.json'))
  const keys = new Set()
  for (const venue of receipt.records) {
    assert.ok(!keys.has(venue.key), venue.key)
    keys.add(venue.key)
    assert.equal(venue.canonicalVenueId, null)
    assert.equal(venue.displayPointEligible, false)
    if (!venue.coordinates) continue
    const point = venue.coordinates
    assert.equal(point.globe, 'Q2')
    if (venue.footprintReview) {
      const review = venue.footprintReview
      assert.equal(venue.independentFootprintReview, true)
      assert.equal(review.coordinateInside, true)
      assert.equal(review.source, 'https://www.openstreetmap.org/way/' + review.way)
      assert.ok(review.version > 0)
    }
    assert.ok(Math.abs(point.latitude) <= 90 && Math.abs(point.longitude) <= 180)
    assert.match(point.source, /^https:\/\/www\.wikidata\.org\/wiki\/Special:EntityData\/Q\d+\.json\?revision=\d+$/)
  }
  const rosewall = receipt.records.find(venue => venue.key === 'au:sydney:ken-rosewall-arena')
  assert.equal(rosewall.footprintReview.confirmation, 'coordinate_subject_scope_held')
  const deployed = receipt.records.filter(venue => venue.productionPointEvidence)
  assert.equal(deployed.length, 2)
  for (const venue of deployed) {
    const evidence = venue.productionPointEvidence
    assert.equal(evidence.publicVenueId, venue.hostedArenaJoin.publicArenaVenueId)
    assert.equal(evidence.migration, '20261229090600')
    assert.equal(evidence.latitude, venue.coordinates.latitude)
    assert.equal(evidence.longitude, venue.coordinates.longitude)
  }
})

test('Korfbal Challenge fixture clocks survive mismatched Eyecons catalogue clocks', () => {
  const receipt = JSON.parse(read('docs/atlas-korfbal-challenge-2026-bundle.json'))
  assert.equal(receipt.fixtures.length, 9)
  assert.equal(new Set(receipt.fixtures.map(fixture => fixture.watch.programId)).size, 9)
  assert.equal(receipt.fixtures.filter(fixture => fixture.sourceMatchUrl).length, 7)
  assert.equal(receipt.review.territorialRightsConfirmed, 0)
  assert.ok(receipt.fixtures.every(fixture => !fixture.watch.playbackVerified &&
    Date.parse(fixture.utcStart) === Date.parse(fixture.localStart)))
  assert.deepEqual(receipt.fixtures.filter(fixture => fixture.clockHold).map(fixture => [
    fixture.watch.programId, fixture.utcStart, fixture.watch.programmeLocalStart,
  ]), [
    ['8189', '2026-12-29T16:45:00Z', '2026-12-29T17:30:00+01:00'],
    ['8193', '2026-12-30T18:00:00Z', '2026-12-30T17:30:00+01:00'],
  ])
})

test('PGA Tour round join keeps expected tee guidance apart from the disputed provider time', () => {
  const receipt = JSON.parse(read('docs/atlas-pga-tour-american-express-2027-bundle.json'))
  assert.equal(new Set(receipt.rounds.map(round => round.publicEventId)).size, 4)
  assert.ok(receipt.rounds.every(round => round.officialExactStartUtc === null &&
    Date.parse(round.approximateFirstTeeLocal) === Date.parse(round.approximateFirstTeeUtc)))
  const final = receipt.rounds.find(round => round.round === 4)
  assert.equal(Date.parse(final.storedProviderStartUtc) - Date.parse(final.approximateFirstTeeUtc), 3_600_000)
  assert.ok(receipt.viewing.every(offer => !offer.exactProgramme && !offer.playbackVerified))
})

test('Super Smash keeps the two competition categories and EPG conflicts separate', () => {
  const receipt = JSON.parse(read('docs/atlas-nzc-super-smash-2026-27-bundle.json'))
  const fixtures = receipt.fixtures
  assert.equal(new Set(fixtures.map(row => row.ref)).size, 64)
  assert.equal(fixtures.filter(row => row.gender === 'women').length, 32)
  assert.equal(fixtures.filter(row => row.sourceMatchUrl).length, 6)
  assert.equal(fixtures.filter(row => row.domesticProgramme?.status === 'dated_programme').length, 22)
  assert.deepEqual(fixtures.filter(row => row.domesticProgramme?.status.endsWith('_conflict'))
    .map(row => [row.date, row.domesticProgramme.status]), [
    ['2026-12-30', 'provider_date_conflict'],
    ['2027-01-17', 'provider_clock_conflict'],
  ])
  for (const row of fixtures) assert.equal(Date.parse(row.scheduledStart.local), Date.parse(row.scheduledStart.utc))
})

test('Fort Wayne reconciles full round robin pairings and keeps bracket entrants open', () => {
  const receipt = JSON.parse(read('docs/atlas-curling-early-january-2027-bundle.json'))
  const fortWayne = receipt.laterEditions.find(row => row.country === 'US' && row.eventId === '50')
  const draw = fortWayne.drawFixtures
  assert.equal(new Set(draw.map(row => row.matchId)).size, 32)
  const pool = draw.filter(row => row.stage === 'round robin')
  assert.equal(new Set(pool.map(row => [...row.teams].sort().join('|'))).size, 28)
  assert.ok(draw.filter(row => row.stage !== 'round robin').every(row => row.teams === null))
  assert.equal(draw.find(row => row.matchId === '5616').utc, '2027-01-07T19:00:00Z')
  assert.equal(draw.find(row => row.matchId === '5646').utc, '2027-01-11T00:00:00Z')
})

test('Dakar replacement edition preserves the official clock and keeps transfer days out of stage counts', () => {
  const bundle = JSON.parse(read('docs/atlas-dakar-2027-bundle.json'))
  assert.equal(bundle.edition.sportCandidateId, 'WIKI-dfeecb9f5e5dfbe2')
  assert.deepEqual(bundle.edition.hostCountries, ['PT', 'MA'])
  assert.equal(bundle.edition.stageGroupClockOffset, '+00:00')
  assert.equal(bundle.stages.length, 13)
  assert.equal(new Set(bundle.stages.map(stage => stage.ref)).size, 13)
  assert.ok(bundle.stages.every(stage =>
    stage.scheduledUtc === stage.day + 'T' + stage.rallyClock + ':00Z'
      && bundle.sources[stage.clockSource] && stage.timedSectionStartUtc === null
      && stage.actualStartUtc === null && stage.exactVenuePoint === null))
  assert.ok(bundle.nonCompetitionDays.every(day => day.createsSeparateStage === false
    && !bundle.stages.some(stage => stage.day === day.day)))
  assert.equal(bundle.stages.find(stage => stage.ref.endsWith(':02')).scheduledUtc, '2027-01-12T05:40:00Z')
  assert.deepEqual(bundle.marketMatrix.map(row => row.market).sort(), [...plan.viewingMarkets.initialCountryCodes].sort())
  assert.equal(bundle.marketMatrix.find(row => row.market === 'NG').level, 'country_evidence_open')
  assert.ok(bundle.marketMatrix.every(row => row.playbackVerified === false))
  assert.equal(bundle.productionEligible, false)
})

test('Four Hills keeps distinct codices, scoring clocks and local delivery evidence', () => {
  const bundle = JSON.parse(read('docs/atlas-four-hills-2026-27-bundle.json'))
  const sessions = new Map(bundle.sessions.map(session => [session.codex, session]))
  assert.equal(bundle.sessions.length, 16)
  assert.equal(sessions.size, 16)
  assert.equal(new Set(bundle.sessions.map(session => session.ref)).size, 16)
  for (const venue of Object.keys(bundle.venues)) {
    const atVenue = bundle.sessions.filter(session => session.venue === venue)
    assert.deepEqual(atVenue.map(session => session.category + ':' + session.phase).sort(),
      ['men:competition', 'men:qualification', 'women:competition', 'women:qualification'])
  }
  for (const session of sessions.values()) {
    assert.equal(session.ref, 'fis:2027:JP:' + session.codex)
    assert.ok(bundle.sources[session.clockSource] && bundle.sources[session.identitySource])
    assert.equal(Date.parse(session.scheduledLocal), Date.parse(session.scheduledUtc))
    assert.equal(session.actualUtc, null)
  }
  assert.equal(sessions.get('0332').scheduledUtc, '2026-12-31T13:00:00Z')
  assert.equal(bundle.knownConflicts.find(conflict => conflict.codex === '0332').alternateCET, '16:00')
  assert.ok(bundle.editionOnlySegments.every(segment => !segment.createsFixture
    && !bundle.sessions.some(session => session.day === segment.day)))
  assert.deepEqual(bundle.marketMatrix.map(market => market.market).sort(),
    [...plan.viewingMarkets.initialCountryCodes].sort())
  for (const market of [...bundle.marketMatrix, ...bundle.additionalCountryEvidence]) {
    for (const offer of market.offers) {
      assert.ok(bundle.sources[offer.source])
      assert.ok(offer.codex.every(codex => sessions.has(codex)))
      assert.equal(offer.playbackVerified, false)
      if (offer.broadcastBeginsLocal) {
        const airing = Date.parse(offer.broadcastBeginsLocal)
        const event = Date.parse(sessions.get(offer.codex[0]).scheduledUtc)
        if (offer.mode === 'recorded_linear') assert.ok(airing > event)
        else assert.ok(airing <= event)
      }
    }
  }
  const czechAirings = bundle.additionalCountryEvidence.find(row => row.market === 'CZ').offers
  assert.equal(czechAirings.filter(row => row.mode === 'listed_live').length, 5)
  assert.equal(new Set(czechAirings.map(row => row.programmeId)).size, 7)
  assert.ok(czechAirings.filter(row => row.coverage === 'second_round_only').every(row => row.mode === 'recorded_linear'))
  const austrianORF = bundle.marketMatrix.find(row => row.market === 'AT').offers
  assert.equal(austrianORF.length, 7)
  assert.equal(new Set(austrianORF.flatMap(row => row.codex)).size, 7)
  const germanZDF = bundle.marketMatrix.find(row => row.market === 'DE').offers.find(row => row.source === 'deZDF')
  assert.equal(germanZDF.broadcastBeginsLocal, '2026-12-29T16:00:00+01:00')
  assert.equal(sessions.get('0022').scheduledLocal, '2026-12-29T16:30:00+01:00')
  assert.ok(bundle.marketMatrix.every(market => !market.playbackVerified))
  assert.equal(bundle.marketMatrix.find(market => market.market === 'NG').level, 'country_evidence_open')
  assert.ok(bundle.marketMatrix.find(market => market.market === 'NO').offers[1].codex
    .every(codex => sessions.get(codex).venue === 'bischofshofen'))
const pl = bundle.marketMatrix.find(row => row.market === 'PL').programmeEvidence
  const jp = bundle.marketMatrix.find(row => row.market === 'JP').programmeEvidence
  assert.equal(pl.programmes.length, 16)
  assert.equal(jp.programmes.length, 6)
  assert.equal(jp.programmes.filter(row => row.abema).length, 4)
  for (const programme of [...pl.programmes, ...jp.programmes]) {
    assert.equal(Date.parse(programme.eventScheduledLocal), Date.parse(sessions.get(programme.codex).scheduledUtc))
    assert.equal(programme.eventActualUtc, null)
  }
  const conflict = pl.programmes.find(row => row.codex === '0337')
  assert.equal(conflict.offsetFromEventMinutes, 65)
  assert.equal(pl.clockConflict.codex, '0337')
  assert.equal(pl.playbackVerified, false)
  assert.equal(jp.playbackVerified, false)
  assert.equal(bundle.edition.womenFirstFullTournament, true)
  assert.equal(bundle.productionEligible, false)
})

test('Indoor Tour keeps date-only calendar, fixture clocks and territorial programmes scoped', () => {
  const bundle = JSON.parse(read('docs/atlas-world-athletics-indoor-2027-bundle.json'))
  assert.equal(bundle.productionEligible, false)
  assert.equal(bundle.calendar.firstGold, 'belgrade')
  assert.equal(bundle.calendar.firstWholeSeason.date, '2026-12-05')
  assert.equal(bundle.meetings.length, new Set(bundle.meetings.map(meet => meet.key)).size)
  for (const meet of bundle.meetings) {
    assert.equal(meet.actualStartUtc, null)
    for (const clock of meet.clocks) {
      assert.ok(bundle.sources[clock.source])
      assert.equal(Date.parse(clock.local), Date.parse(clock.utc))
    }
  }
  const namedTerritories = bundle.markets.filter(market => market.exactLocalOffers.length)
  assert.deepEqual(namedTerritories.map(market => market.market), ['US'])
  assert.equal(namedTerritories[0].exactLocalOffers[0].fromUtc, '2027-02-06T21:00:00Z')
  assert.equal(namedTerritories[0].exactLocalOffers[0].meet, 'boston')
  const [karlsruhe] = bundle.markets.find(market => market.market === 'DE').announcedServiceOffers
  assert.equal(karlsruhe.meet, 'karlsruhe')
  assert.equal(karlsruhe.fromUtc, '2027-02-07T15:00:00Z')
  assert.equal(karlsruhe.programmeId, null)
  assert.equal(karlsruhe.programmeUrl, null)
  assert.equal(bundle.exactUnscopedOffers.length, 3)
  assert.ok(bundle.exactUnscopedOffers.every(offer => offer.playbackVerified === false))
  assert.ok(bundle.markets.every(market => market.playbackVerified === false))
})

test('Australian Open keeps main-draw dates, doors, rights and programme claims separate', () => {
  const bundle = JSON.parse(read('docs/atlas-australian-open-2027-bundle.json'))
  assert.equal(bundle.editionId, 'tennis:australian-open:2027')
  assert.equal(bundle.productionEligible, false)
  assert.equal(bundle.localEvent.mainDrawFirstDate, '2027-01-17')
  assert.equal(bundle.localEvent.mainDrawLastDate, '2027-01-31')
  assert.equal(bundle.localEvent.firstMatchTime, null)
  assert.equal(Date.parse(bundle.localEvent.dayOneGatesOpenLocal), Date.parse(bundle.localEvent.dayOneGatesOpenUtc))
  const markets = new Map(bundle.markets.map(row => [row.market, row]))
  assert.equal(markets.size, 14)
  for (const row of markets.values()) {
    assert.equal(row.playbackVerified, false)
    assert.ok(row.sources.every(source => bundle.sources[source]))
  }
  for (const code of ['NG', 'ZA', 'BR', 'US', 'CA', 'NZ', 'GB', 'IE', 'CN']) assert.equal(markets.get(code).programme.length, 0)
  for (const code of ['JP', 'AU', 'ES', 'DE']) assert.ok(markets.get(code).programme.length)
  const india = markets.get('IN').programme
  assert.equal(india.length, 1)
  assert.equal(india[0].mode, 'scheduled_live_edition')
  assert.equal(india[0].clock, null)
  const australianOpeningWeek = markets.get('AU').openingWeekProgrammes
  assert.equal(australianOpeningWeek.filter(row => row.mode === 'scheduled_live').length, 4)
  assert.equal(australianOpeningWeek.filter(row => row.mode === 'scheduled_studio').length, 4)
  assert.equal(new Set(australianOpeningWeek.map(row => row.entryId)).size, australianOpeningWeek.length)
  for (const row of australianOpeningWeek) assert.equal(Date.parse(row.displayLocal), Date.parse(row.inferredProgrammeUtc))
  const japan = markets.get('JP').programme
  assert.equal(japan.length, 7)
  assert.equal(Date.parse(japan[0].local), Date.parse(japan[0].utc))
  assert.equal(Date.parse(japan[0].hostEquivalentLocal), Date.parse(japan[0].utc))
})
