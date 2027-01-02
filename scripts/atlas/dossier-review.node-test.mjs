import assert from 'node:assert/strict'
import test from 'node:test'
import { dossierDigest, dossierReleaseQueue, dossierReviewSummary } from './dossier-review.mjs'

const plan = { requirements: [{id:'identity'}, {id:'viewing'}] }
const markdown = '# Reviewed dossier\n'
const verified = { state:'verified_historical', finding:'Dated organizer record', sources:['https://example.test/final'] }
const profile = (viewing, text = markdown) => ({
  candidateId: 'WIKI-example',
  dossier: 'atlas-dossier-example.md',
  releaseReview: {
    reviewedOn: '2026-12-28',
    dossierSha256: dossierDigest(text),
    facets: { identity: verified, viewing }
  }
})
const summarize = (rows, text = markdown) => dossierReviewSummary(plan, {records:rows}, () => text)

test('review completeness, open evidence and changed drafts are counted separately', () => {
  const gap = { ...verified, state: 'unknown_after_bounded_search' }
  assert.deepEqual(summarize([{}, profile(verified), profile(gap), profile(verified, '# Replaced')]),
    {reviewed:2, fullyVerified:1, withOpenGaps:1, stale:1})
  assert.equal(summarize([profile(verified)], '# Reviewed dossier\r\n').fullyVerified, 1)
})

test('a missing facet or a verified claim without its source is rejected', () => {
  assert.throws(() => summarize([profile(undefined)]), /Invalid dossier release review/)
  assert.throws(() => summarize([profile({...verified, sources:[]})]), /Invalid dossier release review/)
})

test('release work ranks fewer gaps first and excludes stale and cleared facets', () => {
  const gap = { ...verified, state: 'blocked' }
  const two = { ...profile(gap), candidateId: 'WIKI-two' }
  two.releaseReview.facets.identity = gap
  const one = { ...profile(gap), candidateId: 'WIKI-one' }
  const restored = { ...profile(verified), candidateId: 'WIKI-restored' }
  const stale = { ...profile(gap, '# Replaced'), candidateId: 'WIKI-stale' }
  const result = dossierReleaseQueue(plan, { records: [two, restored, stale, one] }, () => markdown)
  assert.deepEqual(result.profiles.map(row => [row.candidateId, row.state, row.gaps.length]), [
    ['WIKI-one', 'open', 1], ['WIKI-two', 'open', 2], ['WIKI-stale', 'stale', 0], ['WIKI-restored', 'verified', 0],
  ])
  assert.deepEqual(result.openByFacet, { identity: 1, viewing: 2 })
})
