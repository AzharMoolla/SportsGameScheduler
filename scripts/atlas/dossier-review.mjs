import { createHash } from 'node:crypto'

const verifiedStates = new Set(['verified_current', 'verified_historical', 'not_applicable_with_reason'])
const reviewedStates = new Set([...verifiedStates, 'unknown_after_bounded_search', 'blocked'])

export function dossierDigest(markdown) {
  return createHash('sha256').update(markdown.replaceAll('\r\n', '\n')).digest('hex')
}

export function dossierReleaseQueue(plan, accepted, readDossier) {
  const required = plan.requirements.map(facet => facet.id)
  const summary = { reviewed: 0, fullyVerified: 0, withOpenGaps: 0, stale: 0 }
  const profiles = []
  const openByFacet = Object.fromEntries(required.map(id => [id, 0]))
  for (const { candidateId, label, researchTitle, dossier, releaseReview } of accepted.records) {
    if (!releaseReview) continue
    const { reviewedOn, dossierSha256, facets } = releaseReview
    if (!dossier || !/^atlas-dossier-[a-z0-9-]+\.md$/.test(dossier) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(reviewedOn) || !/^[0-9a-f]{64}$/.test(dossierSha256) ||
        !facets || Object.keys(facets).length !== required.length ||
        !required.every(id => {
          const review = facets[id]
          return review && reviewedStates.has(review.state) && Boolean(review.finding?.trim()) &&
            Array.isArray(review.sources) && review.sources.every(link => /^https:\/\//.test(link)) &&
            (review.sources.length > 0 || review.state === 'not_applicable_with_reason')
        })) {
      throw new Error('Invalid dossier release review for ' + candidateId)
    }
    const profile = { candidateId, title: researchTitle ?? label, dossier, reviewedOn }
    if (dossierSha256 !== dossierDigest(readDossier(dossier))) {
      summary.stale++
      profiles.push({ ...profile, state: 'stale', gaps: [] })
      continue
    }
    const gaps = required.filter(id => !verifiedStates.has(facets[id].state))
      .map(id => ({ ...facets[id], id }))
    for (const gap of gaps) openByFacet[gap.id]++
    summary.reviewed++
    if (!gaps.length) summary.fullyVerified++
    else summary.withOpenGaps++
    profiles.push({ ...profile, state: gaps.length ? 'open' : 'verified', gaps })
  }
  const rank = { open: 0, stale: 1, verified: 2 }
  profiles.sort((a, b) => rank[a.state] - rank[b.state] || a.gaps.length - b.gaps.length ||
    a.reviewedOn.localeCompare(b.reviewedOn) || a.candidateId.localeCompare(b.candidateId))
  return { summary, openByFacet, profiles }
}

export function dossierReviewSummary(plan, accepted, readDossier) {
  return dossierReleaseQueue(plan, accepted, readDossier).summary
}
