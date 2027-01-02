import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { audienceReviewQueue } from './audience-review-queue.mjs'

const ledger = JSON.parse(readFileSync(new URL('../../docs/data/atlas-popularity.json', import.meta.url), 'utf8'))

test('audience schedules separate survey releases, reporting and historical facts', () => {
  const { due, upcoming } = audienceReviewQueue(ledger, '2027-01-15')
  assert.equal(due.some(task => task.references.some(r => r.sourceId === 'kpsaKoreaLive2025')), true)
  assert.equal(due.some(task => task.references.some(r => r.sourceId === 'spsgSpainFollowershipLead')), true)
  const tasks = [...due, ...upcoming]
  const japan = tasks.find(task => task.references.some(r => r.sourceId === 'jsaViewing2025'))
  assert.equal(japan.url, ledger.sources.jsaViewing2025.reviewUrl)
  assert.deepEqual(japan.references.filter(row => row.sourceId === 'jsaViewing2025'), [{
    sourceId: 'jsaViewing2025',
    evidenceUrl: ledger.sources.jsaViewing2025.url,
    reviewAt: '2027-03-28',
    reason: 'new_survey_wave',
  }])
  assert.ok(tasks.some(task => task.references.some(r => r.sourceId === 'pl2025' && r.reason === 'season_report_release')))
  assert.ok(tasks.every(task => !task.references.some(r => r.sourceId === 'wbc2026')))
})

test('one due PDF request preserves individual page locators and review dates', () => {
  const reports = {
    ...ledger,
    sources: { ...ledger.sources,
      sampleA: { url: 'https://example.com/report.pdf#page=3', reviewAfter: '2027-01-10' },
      sampleB: { url: 'https://example.com/report.pdf#page=4', reviewAfter: '2027-01-20' },
    },
  }
  const grouped = audienceReviewQueue(reports, '2027-01-15').due.filter(row => row.url.startsWith('https://example.com/'))
  assert.equal(grouped.length, 1)
  assert.equal(grouped[0].url, 'https://example.com/report.pdf')
  assert.equal(grouped[0].reviewAt, '2027-01-10')
  assert.deepEqual(grouped[0].references.map(row => row.reviewAt), ['2027-01-10', '2027-01-20'])
  assert.deepEqual(grouped[0].references.map(row => new URL(row.evidenceUrl).hash), ['#page=3', '#page=4'])
  assert.throws(() => audienceReviewQueue(reports, '2027-02-30'), /ISO dates/)
})
