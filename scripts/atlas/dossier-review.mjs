import { createHash } from 'node:crypto'

const verifiedStates = new Set(['verified_current', 'verified_historical', 'not_applicable_with_reason'])
const reviewedStates = new Set([...verifiedStates, 'unknown_after_bounded_search', 'blocked'])

export function dossierDigest(markdown) {
  return createHash('sha256').update(markdown.replaceAll('\r\n', '\n')).digest('hex')
}

export function dossierReviewSummary(plan, accepted, readDossier) {
  const required = plan.requirements.map(facet => facet.id)
  const summary = { reviewed: 0, fullyVerified: 0, withOpenGaps: 0, stale: 0 }
  for (const { candidateId, dossier, releaseReview } of accepted.records) {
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
    if (dossierSha256 !== dossierDigest(readDossier(dossier))) {
      summary.stale++
      continue
    }
    summary.reviewed++
    if (required.every(id => verifiedStates.has(facets[id].state))) summary.fullyVerified++
    else summary.withOpenGaps++
  }
  return summary
}
