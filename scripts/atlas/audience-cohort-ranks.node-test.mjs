import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { audienceCohortRanks } from './audience-cohort-ranks.mjs'

const ledger = {
  asOf: '2026-12-29',
  sources: { example: { url: 'https://example.com/poll' } },
  competitionAudience: [],
  surveyCohorts: [],
}

test('ranks measured ties within one market and omits missing values from the ranking', () => {
  const survey = { id: 'sample', source: 'example', market: 'CA', metric: 'stated interest', unit: 'percent',
    observations: [{ subject: 'A', value: 10 }, { subject: 'B', value: 10 }, { subject: 'C', value: 0 }, { subject: 'D', value: null }] }
  const report = audienceCohortRanks({ ...ledger, surveyCohorts: [survey, { ...survey, id: 'us-only', market: 'US' }] }, 'ca')
  assert.equal(report.productionUse, false)
  assert.equal(report.cohorts.length, 1)
  assert.deepEqual(report.cohorts[0].observations.map(({ rank, subject, value }) => [rank, subject, value]),
    [[1, 'A', 10], [1, 'B', 10], [3, 'C', 0]])
  assert.deepEqual(report.cohorts[0].unrankedSubjects, ['D'])
})

test('rejects a cohort that crosses markets or mixes incompatible metrics', () => {
  const a = { subject: 'A', source: 'example', market: 'CA', comparableCohort: 'sample', metric: 'average viewers', unit: 'people', value: 20 }
  assert.throws(() => audienceCohortRanks({ ...ledger, competitionAudience: [a, { ...a, subject: 'B', market: 'US' }] }), /Mixed market/)
  assert.throws(() => audienceCohortRanks({ ...ledger, competitionAudience: [a, { ...a, subject: 'B', metric: 'unique viewers' }] }), /Mixed market/)
})

test('reports the existing published order with unknown figures and independent market cohorts', () => {
  const current = JSON.parse(readFileSync(new URL('../../docs/data/atlas-popularity.json', import.meta.url)))
  const uk = audienceCohortRanks(current, 'GB')
  const sports = uk.cohorts.find(row => row.id === 'sport-followership-uk-ey-2025-08')
  assert.equal(sports.rankingBasis, 'published_order')
  assert.deepEqual(sports.observations[0], { rank: 1, subject: 'soccer', value: null })
  assert.equal(uk.cohorts.every(row => row.market === 'GB'), true)
  assert.ok(audienceCohortRanks(current).cohorts.length > uk.cohorts.length)
})
