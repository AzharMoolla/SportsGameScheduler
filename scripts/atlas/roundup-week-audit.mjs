import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { auditDailyRoundup, normalizeAudienceReviews } from './audience-sidecar.mjs'

const dayMs = 86_400_000
const torontoDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto' })
const isoDay = time => new Date(time).toISOString().slice(0, 10)

export function auditRoundupWeek(captures, { from, targetMarket, ...settings } = {}) {
  const firstDay = Date.parse(from)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from ?? '') || !Number.isFinite(firstDay) || isoDay(firstDay) !== from) {
    throw new Error('Supply the first Toronto calendar day as YYYY-MM-DD')
  }
  if (!/^[A-Z]{2}$/.test(targetMarket ?? '')) throw new Error('Supply a two-letter audience market')

  const days = new Map(Array.from({ length: 7 }, (_, index) => [isoDay(firstDay + index * dayMs), []]))
  let outOfWindow = 0
  for (const capture of captures) {
    const timestamp = Date.parse(capture?.capturedAt)
    if (!Number.isFinite(timestamp)) throw new Error('Every capture must include a valid timestamp')
    const bucket = days.get(torontoDate.format(timestamp))
    if (bucket) bucket.push(capture)
    else outOfWindow++
  }

  const results = []
  for (const [date, capturesForDay] of days) {
    const sent = capturesForDay.filter(capture => Array.isArray(capture.publishedIds) && capture.publishedIds.length > 0)
    if (!sent.length) {
      results.push({ date, state: capturesForDay.length ? 'no_confirmed_publication' : 'capture_missing' })
      continue
    }
    const uniqueDeliveries = new Map(sent.map(capture => [JSON.stringify(capture), capture]))
    if (uniqueDeliveries.size !== 1) {
      results.push({ date, state: 'conflicting_confirmed_captures', confirmedCaptures: uniqueDeliveries.size })
      continue
    }
    const [representative] = uniqueDeliveries.values()
    const comparison = auditDailyRoundup(representative, { targetMarket, ...settings })
    results.push({
      date,
      state: comparison.baselineMatchesCaptured && comparison.baselineMatchesPublished
        ? 'matched_confirmed_publication' : 'selection_mismatch',
      codeRevision: comparison.codeRevision,
      matchingRevision: comparison.sameCodeRevision,
      candidates: comparison.candidateCount,
      eligible: comparison.eligibleCount,
      published: comparison.publishedIds.length,
      publishedWithComparableEvidence: comparison.comparisons.filter(row =>
        comparison.publishedIds.includes(row.eventId) && row.comparisons.some(item => item.rank !== null)).length,
      repeatedCopies: sent.length - 1,
    })
  }

  const matchedDays = results.filter(day =>
    day.state === 'matched_confirmed_publication' && day.matchingRevision !== false && day.codeRevision).length
  return {
    market: targetMarket,
    dateBasis: 'America/Toronto',
    from,
    through: isoDay(firstDay + 6 * dayMs),
    matchedDays,
    allSevenDaysReplayed: matchedDays === 7,
    daysWithComparableAudience: results.filter(day => day.publishedWithComparableEvidence > 0).length,
    outOfWindow,
    days: results,
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [targetMarket, from, ...paths] = process.argv.slice(2)
  const docs = new URL('../../docs/', import.meta.url)
  const load = basename => JSON.parse(readFileSync(new URL(basename, docs), 'utf8'))
  const cohorts = normalizeAudienceReviews([
    load('data/atlas-audience-review.json'),
    load('data/atlas-audience-review-02.json'),
  ])
  const identities = load('atlas-audience-identity-join.json')
  const captures = paths.map(file => JSON.parse(readFileSync(file, 'utf8')))
  console.log(JSON.stringify(auditRoundupWeek(captures, { from, targetMarket, cohorts, identities }), null, 2))
}
