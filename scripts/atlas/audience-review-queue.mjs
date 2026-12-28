import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { normalizeUrl } from './reconcile-sources.mjs'

const day = 86_400_000
const isoDay = timestamp => new Date(timestamp).toISOString().slice(0, 10)
const validDay = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && Number.isFinite(Date.parse(value)) && isoDay(Date.parse(value)) === value

export function audienceReviewQueue(ledger, asOf) {
  if (!validDay(asOf) || !validDay(ledger.asOf) || !validDay(ledger.nextReviewAt)) {
    throw new Error('Expected ISO dates for audience review')
  }
  const sources = new Map(Object.entries(ledger.sources))
  const work = new Map()
  function remember(sourceId, cadence, reason) {
    if (!sources.has(sourceId)) throw new Error('Unknown audience source: ' + sourceId)
    const prior = work.get(sourceId)
    if (!prior || cadence < prior.cadence) work.set(sourceId, { cadence, reason })
  }

  for (const row of ledger.surveyCohorts) remember(row.source, 90, 'new_survey_wave')
  for (const row of ledger.sportInterest) {
    remember(row.source ?? ledger.sportInterestDefaults.source, 90, 'new_survey_wave')
  }
  for (const row of ledger.corroboration) remember(row.source, 90, 'new_survey_wave')
  for (const row of ledger.competitionAudience) {
    if (['league', 'series'].includes(row.kind)) remember(row.source, 120, 'season_report_release')
    else if (!sources.has(row.source)) throw new Error('Unknown audience source: ' + row.source)
  }

  const groups = new Map()
  for (const [sourceId, source] of sources) {
    if (source.reviewAfter == null && !work.has(sourceId)) continue
    const evidence = new URL(normalizeUrl(source.url))
    const url = new URL(normalizeUrl(source.reviewUrl ?? source.url))
    if ([evidence, url].some(address => address.username || address.password)) {
      throw new Error('Non-public audience source: ' + sourceId)
    }
    const checked = source.lastReviewedAt ?? source.retrievedAt
    if (checked != null && (!validDay(checked) || checked > asOf)) {
      throw new Error('Invalid audience review date: ' + sourceId)
    }
    if (source.reviewAfter != null && !validDay(source.reviewAfter)) {
      throw new Error('Invalid audience review deadline: ' + sourceId)
    }
    const reason = source.reviewAfter ? 'resolve_evidence_gap' : work.get(sourceId).reason
    const reviewAt = source.reviewAfter ?? (checked
      ? isoDay(Date.parse(checked) + work.get(sourceId).cadence * day)
      : ledger.nextReviewAt)
    // Keep evidence anchors in the task while grouping a single PDF request.
    const evidenceUrl = evidence.href
    if (/^#page=\d+$/.test(url.hash)) url.hash = ''
    if (!groups.has(url.href)) groups.set(url.href, { url: url.href, reviewAt, references: [] })
    const group = groups.get(url.href)
    if (reviewAt < group.reviewAt) group.reviewAt = reviewAt
    group.references.push({ sourceId, evidenceUrl, reviewAt, reason })
  }
  const ordered = [...groups.values()].sort((a, b) => a.reviewAt.localeCompare(b.reviewAt) || a.url.localeCompare(b.url))
  return {
    asOf,
    due: ordered.filter(row => row.reviewAt <= asOf),
    upcoming: ordered.filter(row => row.reviewAt > asOf),
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const ledger = JSON.parse(readFileSync(new URL('../../docs/data/atlas-popularity.json', import.meta.url), 'utf8'))
  const asOf = process.argv[2] ?? isoDay(Date.now())
  console.log(JSON.stringify(audienceReviewQueue(ledger, asOf), null, 2))
}
