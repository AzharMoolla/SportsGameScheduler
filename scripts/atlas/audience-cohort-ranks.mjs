import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

function rankedObservations(observations) {
  const labels = new Set()
  for (const row of observations) {
    const key = row.subject?.trim().normalize('NFKC').toLocaleLowerCase('en-US')
    if (!key || labels.has(key) || (row.value != null && (!Number.isFinite(row.value) || row.value < 0))) {
      throw new Error('Invalid or duplicate observation: ' + row.subject)
    }
    labels.add(key)
  }
  const measured = observations.filter(row => row.value != null)
  const usePrintedOrder = measured.length < observations.length && observations.every(row => Number.isSafeInteger(row.order) && row.order > 0)
  const sorted = usePrintedOrder ? [...observations].sort((a, b) => a.order - b.order)
    : measured.sort((a, b) => b.value - a.value || a.subject.localeCompare(b.subject))
  let rank = 0
  const rows = sorted.map((row, index) => {
    if (usePrintedOrder) rank = row.order
    else if (row.value !== sorted[index - 1]?.value) rank = index + 1
    return { rank, subject: row.subject, value: row.value ?? null, ...(row.period && { period: row.period }),
      ...(row.reportedApproximation && { reportedApproximation: row.reportedApproximation }) }
  })
  return { rankingBasis: usePrintedOrder ? 'published_order' : 'measured_values', observations: rows,
    unrankedSubjects: usePrintedOrder ? [] : observations.filter(row => row.value == null).map(row => row.subject) }
}

export function audienceCohortRanks(ledger, market) {
  const marketFilter = market?.trim().toUpperCase()
  const groups = Map.groupBy(ledger.competitionAudience.filter(row => row.comparableCohort), row => row.comparableCohort)
  const results = []
  const sourceUrls = ids => [...new Set(ids)].map(id => {
    const source = ledger.sources[id]
    if (!source?.url) throw new Error('Unknown audience rank source: ' + id)
    return source.url
  })
  const add = (metadata, observations) => {
    if (marketFilter && metadata.market !== marketFilter) return
    if (observations.length < 2) return
    const ranking = rankedObservations(observations)
    if (ranking.observations.length >= 2) results.push({ ...metadata, ...ranking })
  }
  for (const survey of ledger.surveyCohorts) {
    const { id, market, metric, unit, population, fieldwork, rankScope, caveat } = survey
    add({ id, market, metric, unit, population, fieldwork, rankScope, caveat, sources: sourceUrls([survey.source]) }, survey.observations)
  }
  for (const [id, observations] of groups) {
    const { market, metric, unit } = observations[0]
    if (observations.some(row => row.market !== market || row.metric !== metric || row.unit !== unit)) {
      throw new Error('Mixed market, metric or unit in audience cohort: ' + id)
    }
    add({ id, market, metric, unit, rankScope: 'Published observations within this cohort',
      caveats: [...new Set(observations.map(row => row.caveat).filter(Boolean))],
      sources: sourceUrls(observations.map(row => row.source)) }, observations)
  }
  if (new Set(results.map(row => row.id)).size !== results.length) throw new Error('Duplicate audience ranking cohort')
  return { asOf: ledger.asOf, market: marketFilter || null, productionUse: false, cohorts: results }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const ledger = JSON.parse(readFileSync(new URL('../../docs/data/atlas-popularity.json', import.meta.url), 'utf8'))
  console.log(JSON.stringify(audienceCohortRanks(ledger, process.argv[2]), null, 2))
}
