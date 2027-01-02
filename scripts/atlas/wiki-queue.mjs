import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { dossierReleaseQueue, dossierReviewSummary } from './dossier-review.mjs'

const load = part => JSON.parse(readFileSync(new URL('../../docs/data/atlas-wiki-'+part+'.json', import.meta.url), 'utf8'))

export function profileQueue(plan, acceptance) {
  const byCandidate = new Map(acceptance.records.map(row => [row.candidateId, row]))
  if (byCandidate.size !== acceptance.records.length) throw new Error('Duplicate accepted candidate in research queue')
  const dossiers = acceptance.records.map(row => row.dossier).filter(Boolean)
  if (new Set(dossiers).size !== dossiers.length) throw new Error('Multiple research identities use the same dossier')

  const packs = plan.conditionalDossierBatches.map(batch => {
    const subjects = batch.candidateIds.flatMap(id => {
      const accepted = byCandidate.get(id)
      if (!accepted) return []
      if (accepted.plannedDossierBatchId !== batch.id) throw new Error('Wrong dossier pack for '+id)
      return [{ candidateId: id, label: accepted.researchTitle ?? accepted.label, dossier: accepted.dossier }]
    })
    const pending = subjects.filter(subject => !subject.dossier).length
    return { id: batch.id, category: batch.category, estimatedPoints: batch.sizePoints, pending, subjects }
  })

  const accepted = packs.reduce((count, pack) => count + pack.subjects.length, 0)
  if (accepted !== byCandidate.size) throw new Error('Accepted dossier candidate missing or repeated in the plan')

  const actionable = packs.filter(pack => pack.pending > 0)
  const allDrafted = packs.filter(pack => pack.subjects.length && !pack.pending)
  return {
    scopeVersion: plan.scopeVersion,
    sourceRevision: plan.source.revision,
    counts: {
      conditionalPacks: packs.length,
      packsWithoutAdmittedSubjects: packs.length - actionable.length - allDrafted.length,
      packsWithDraftWork: actionable.length,
      packsWithAllCurrentAdmissionsDrafted: allDrafted.length,
      acceptedSubjects: accepted,
      subjectsWithoutDrafts: actionable.reduce((count, pack) => count + pack.pending, 0),
    },
    actionable,
    packs,
  }
}

export function candidateProgress(baseline, firstReviews, acceptance, standalone, nested, reviewDecision, holds = []) {
  const candidateIds = new Set(baseline.candidates.map(row => row.id))
  const reviews = new Map(firstReviews.flatMap(sheet => sheet.records.map(row => [row.candidateId, {
    batchId: sheet.batchId, label: row.sourceLabel, decision: row.decision,
  }])))
  if (reviews.size !== candidateIds.size || reviews.size !== firstReviews.reduce((n, sheet) => n + sheet.records.length, 0)
      || [...reviews.keys()].some(id => !candidateIds.has(id))) {
    throw new Error('First reviews do not cover each frozen candidate once')
  }

  const laterStages = new Map()
  const record = (id, stage) => {
    if (!candidateIds.has(id) || laterStages.has(id)) throw new Error('Unknown or repeated candidate decision: ' + id)
    laterStages.set(id, stage)
  }
  for (const entry of acceptance.records) {
    record(entry.candidateId, entry.dossier ? 'admittedWithDraft' : 'admittedAwaitingDraft')
    for (const alias of entry.sameScopeWikiCandidates ?? []) record(alias.candidateId, 'reusesAdmittedProfile')
  }
  const admitted = new Set(acceptance.records.map(entry => entry.candidateId))
  for (const entry of standalone.records) {
    if (!admitted.has(entry.acceptedTargetCandidateId)) throw new Error('Missing target for ' + entry.candidateId)
    if (entry.candidateId !== entry.acceptedTargetCandidateId) record(entry.candidateId, 'reusesAdmittedProfile')
  }
  for (const entry of nested.records) record(entry.candidateId, 'retainedWithinParentScope')

  for (const hold of holds) {
    const review = reviews.get(hold.candidateId)
    if (review?.decision !== hold.firstDecision || !hold.reason ||
        hold.firstReview !== 'data/atlas-wiki-' + review.batchId.slice(5).toLowerCase() + '-first-review.json' ||
        !Array.isArray(hold.sourceUrls) || hold.sourceUrls.some(url => !/^https:\/\//.test(url))) {
      throw new Error('Invalid follow-up hold: ' + hold.candidateId)
    }
    record(hold.candidateId, 'followupUnresolved')
  }

  if (reviewDecision === 'followup_unresolved') {
    return { scopeVersion: baseline.scopeVersion, sourceRevision: baseline.source.revision,
      decision: reviewDecision, candidateCount: holds.length,
      candidates: holds.map(hold => ({ ...reviews.get(hold.candidateId), ...hold })) }
  }

  const stages = { followupUnresolved: 0, admittedWithDraft: 0, admittedAwaitingDraft: 0, reusesAdmittedProfile: 0, retainedWithinParentScope: 0, firstReviewOnly: 0 }
  const firstReviewOnlyByDecision = {}
  const candidates = []
  for (const [id, review] of reviews) {
    const stage = laterStages.get(id) ?? 'firstReviewOnly'
    stages[stage]++
    if (stage !== 'firstReviewOnly') continue
    const { decision } = review
    firstReviewOnlyByDecision[decision] = (firstReviewOnlyByDecision[decision] ?? 0) + 1
    if (reviewDecision === 'first_review_only' || reviewDecision === decision) {
      candidates.push({ candidateId: id, ...review })
    }
  }
  const summary = { scopeVersion: baseline.scopeVersion, sourceRevision: baseline.source.revision,
    candidateCount: candidateIds.size, firstReviewBatchCount: firstReviews.length, stages, firstReviewOnlyByDecision }
  if (reviewDecision === 'first_review_only') return { ...summary, candidates }
  if (reviewDecision !== undefined) {
    if (![...reviews.values()].some(review => review.decision === reviewDecision)) {
      throw new Error('Unknown first-review decision: ' + reviewDecision)
    }
    return { scopeVersion: baseline.scopeVersion, sourceRevision: baseline.source.revision,
      decision: reviewDecision, candidateCount: candidates.length, candidates }
  }
  return summary
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const plan = load('research-plan')
  const acceptance = load('accepted-research-identities')
  const filter = process.argv[2]
  const readDossier = file => readFileSync(new URL('../../docs/' + file, import.meta.url), 'utf8')
  let result
  if (filter === '--release') {
    const facet = process.argv[3]
    const release = dossierReleaseQueue(plan, acceptance, readDossier)
    const shortlist = facet === '--shortlist'
    if (facet && !shortlist && !Object.hasOwn(release.openByFacet, facet)) {
      throw new Error('Unknown release facet: ' + facet)
    }
    let profiles = release.profiles
    if (shortlist) {
      profiles = profiles.filter(profile => profile.state === 'open' && profile.gaps.length <= 2)
    } else if (facet) {
      profiles = profiles.filter(profile => profile.gaps.some(gap => gap.id === facet))
    }
    result = { ...release, profiles }
  } else if (filter === '--first-review') {
    const candidateIds = new Set(acceptance.records.filter(row => row.dossier && !row.releaseReview)
      .map(row => row.candidateId))
    const requestedPack = process.argv[3]?.toUpperCase()
    const { packs } = profileQueue(plan, acceptance)
    if (requestedPack && !packs.some(pack => pack.id === requestedPack)) {
      throw new Error('Unknown dossier pack: ' + requestedPack)
    }
    const batches = packs.filter(pack => !requestedPack || pack.id === requestedPack)
      .map(({ id, category, subjects }) => ({ id, category, profiles: subjects.filter(row => candidateIds.has(row.candidateId)) }))
      .filter(batch => batch.profiles.length > 0)
    batches.sort((a, b) => b.profiles.length - a.profiles.length || a.id.localeCompare(b.id))
    result = { awaitingFirstReview: batches.reduce((count, batch) => count + batch.profiles.length, 0), batches }
  } else if (filter === '--scope' || filter === '--review') {
    const reviewDecision = process.argv[3]
    if (filter === '--review' && !reviewDecision) throw new Error('Usage: wiki-queue.mjs --review <first-review decision>')
    const firstReviews = plan.reconciliationBatches.filter(batch => batch.candidateIds)
      .map(batch => load(batch.id.slice(5).toLowerCase() + '-first-review'))
    result = candidateProgress(load('baseline'), firstReviews, acceptance,
      load('standalone-sport-review'), load('nested-scope-review'), filter === '--review' ? reviewDecision : undefined,
      load('followup-holds').records)
  } else {
    const queue = profileQueue(plan, acceptance)
    result = filter === '--all' ? queue
      : filter ? queue.packs.find(pack => pack.id === filter.toUpperCase())
        : { counts: queue.counts, packs: queue.actionable }
  }
  if (!result) throw new Error('Unknown dossier pack: '+filter)
  if (filter === '--scope' || result.counts) {
    const release = dossierReviewSummary(plan, acceptance, readDossier)
    if (result.counts) result.counts.fullyVerifiedDossiers = release.fullyVerified
    result.dossierReleaseReview = release
  }
  console.log(JSON.stringify(result, null, 2))
}
