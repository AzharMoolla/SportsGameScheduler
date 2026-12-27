import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import test from 'node:test'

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
  assert.equal(receipt.records.filter(row => row.dossier).length, receipt.counts.dossiersWithStagedEvidence)
  assert.equal(receipt.counts.fullyVerifiedDossiers, 0)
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
    assert.ok(Math.abs(point.latitude) <= 90 && Math.abs(point.longitude) <= 180)
    assert.match(point.source, /^https:\/\/www\.wikidata\.org\/wiki\/Special:EntityData\/Q\d+\.json\?revision=\d+$/)
  }
})
