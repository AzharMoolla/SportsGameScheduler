import { readEditionIndex } from './edition-index.mjs'

const number = value => value.toLocaleString('en-US')
const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const order = (a, b) => a.label.localeCompare(b.label, 'en') || a.candidateId.localeCompare(b.candidateId)

function sourceList(rows, batches) {
  const groups = Map.groupBy(rows, row => row.batchId)
  return `<details><summary>See ${number(rows.length)} entries and their first reviews</summary>
    ${[...groups].sort(([a], [b]) => a.localeCompare(b)).map(([id, entries]) => {
      const batch = batches.get(id)
      if (!batch) throw new Error('Missing research batch ' + id)
      const receipt = id.slice(5).toLowerCase()
      return `<p><strong>${escape(batch.category)} · ${escape(id)} · ${number(entries.length)} left</strong></p>
        <ul class="facetList">${entries.sort(order).map(row =>
          `<li><a href="data/atlas-wiki-${receipt}-first-review.json">${escape(row.label)}</a></li>`).join('')}</ul>`
    }).join('')}</details>`
}

function nextCoveredWindow(row, asOf) {
  return (row.coveredWindows ?? [row]).find(window => window.through >= asOf)
}

function editionDate({ month, date, through = date }) {
  const time = value => `<time datetime="${escape(value)}">${escape(value)}</time>`
  if (month) return `${time(month)} · day pending`
  return through === date ? time(date) : `${time(date)} to ${time(through)}`
}

function upcomingEditionWork(rows, asOf) {
  const firstDay = Date.parse(asOf)
  const nextWeek = new Date(firstDay + 7 * 86_400_000).toISOString().slice(0, 10)
  const next = [], earlier = []
  for (const row of rows) {
    const window = nextCoveredWindow(row, asOf)
    if (window) next.push({ ...row, date: window.date, through: window.through })
    else earlier.push({ ...row, date: row.coveredWindows?.at(-1).date ?? row.date })
  }
  next.sort((a, b) => a.date.localeCompare(b.date))
  earlier.sort((a, b) => b.through.localeCompare(a.through))
  const due = next.filter(row => row.date < nextWeek)
  const later = next.filter(row => row.date >= nextWeek)
  const section = (title, items) => items.length ? `<details><summary>${title} · ${number(items.length)}</summary><ul>
    ${items.map(row =>
      `<li>${editionDate(row)} · <a href="${escape(row.href)}">${escape(row.title)}</a> · ${escape(row.evidence)}</li>`).join('')}
    </ul></details>` : ''
  return `<li><strong>Verify upcoming events and where to watch · ${number(rows.length)} recorded batches</strong>
    <p>The first group includes date windows overlapping ${asOf} to ${new Date(firstDay + 6 * 86_400_000).toISOString().slice(0, 10)}. Receipts give the specific competition dates and viewing evidence. Grouped receipts show the next date window when it is recorded separately.</p>
    ${section('Next seven days', due)}${section('Later dates', later)}${section('Earlier covered dates', earlier)}
    <a href="atlas-wiki-benchmark.md#upcoming-events-and-country-coverage">Evidence and timings</a></li>`
}

export function prioritizeDossierWork(records, profiles, editions, asOf) {
  const direct = new Map(records.filter(row => row.dossier).map(row => [row.dossier, row.candidateId]))
  const byPack = Map.groupBy(records.filter(row => row.plannedDossierBatchId), row => row.plannedDossierBatchId)
  const nextEdition = new Map()
  for (const row of editions) {
    const window = nextCoveredWindow(row, asOf)
    if (!window) continue
    const { receipt } = row
    const edition = receipt?.edition
    const packIds = [receipt?.dossierPack, edition?.dossierPack, edition?.plannedDossierBatchId]
      .map(pack => byPack.get(pack)).filter(matches => matches?.length === 1).map(matches => matches[0].candidateId)
    const ids = [direct.get(row.file), direct.get(receipt?.dossier), receipt?.sportCandidateId, receipt?.candidateId,
      edition?.sportCandidateId, edition?.candidateId, ...packIds,
      ...(Array.isArray(receipt?.sportCandidateIds) ? receipt.sportCandidateIds : []),
      ...(Array.isArray(edition?.sports) ? edition.sports.map(sport => sport.candidateId) : [])]
    for (const id of ids) {
      if (id && (!nextEdition.has(id) || window.date < nextEdition.get(id).date)) {
        nextEdition.set(id, { ...row, date: window.date, through: window.through })
      }
    }
  }

  const reviewed = new Set(profiles.map(row => row.candidateId))
  const open = profiles.filter(row => row.state !== 'verified')
  const awaiting = records.filter(row => row.dossier && nextEdition.has(row.candidateId) && !reviewed.has(row.candidateId))
    .map(row => ({ candidateId: row.candidateId, title: row.researchTitle ?? row.label, dossier: row.dossier, state: 'awaiting' }))
  return [...open, ...awaiting].map(row => ({ ...row, nextEdition: nextEdition.get(row.candidateId) }))
    .sort((a, b) => (a.nextEdition?.date ?? '9999-12-31').localeCompare(b.nextEdition?.date ?? '9999-12-31'))
}

export function renderWorkQueue(scope, accepted, holds, dossierQueue, plan, asOf, audienceCohorts) {
  const batches = new Map(plan.reconciliationBatches.map(batch => [batch.id, batch]))
  const { summary: release, profiles } = dossierQueue
  const requirementTitles = new Map(plan.requirements.map(row => [row.id, row.title]))
  const editions = readEditionIndex()
  const openProfiles = prioritizeDossierWork(accepted.records, profiles, editions, asOf)
  const { stages } = scope
  const groups = [
    ['discipline_candidate', 'Decide which disciplines need their own profile', 'Check governing rules and an exact competition. Reuse the existing profile when the scope matches.'],
    ['format_candidate', 'Place competition formats under the right sport', 'Keep a format under its parent unless it has independently governed competition.'],
    ['family_context', 'Connect sport families and related entries', 'Link family and context labels to the applicable sport. Keep useful variants and shared source evidence together.'],
    ['scope_hold', 'Review entries with limited evidence', 'Look for a usable governing or event source. Record what is missing where the scope still cannot be resolved.'],
  ]
  let listedEntries = 0
  const reviewWork = groups.map(([decision, title, description]) => {
    const rows = scope.candidates.filter(row => row.decision === decision ||
      (decision === 'family_context' && row.decision === 'context_candidate'))
    listedEntries += rows.length
    return rows.length ? `<li><strong>${title} · ${number(rows.length)}</strong><p>${description}</p>${sourceList(rows, batches)}</li>` : ''
  }).join('')
  if (listedEntries !== stages.firstReviewOnly || holds.length !== stages.followupUnresolved) {
    throw new Error('An open sport entry is missing from the dashboard work queue')
  }
  const needsDraft = accepted.records.filter(row => !row.dossier)
  const draftWork = needsDraft.length ? `<li><strong>Draft approved sports · ${number(needsDraft.length)}</strong>
    <p>Use the first review and the profile evidence requirements.</p><ul class="facetList">${needsDraft.map(row =>
      `<li><a href="${escape(row.firstReview)}">${escape(row.researchTitle ?? row.label)}</a></li>`).join('')}</ul></li>` : ''
  const pendingVerification = stages.admittedWithDraft - release.fullyVerified
  const awaitingReview = stages.admittedWithDraft - release.reviewed - release.stale
  return `<section id="work" aria-labelledby="workTitle">
  <div class="sectionhead"><h2 id="workTitle">Work queue</h2></div>
  <div class="panel">
    <div class="activityBand">
      <div><b>${number(scope.candidateCount)}</b> Sport candidates reviewed</div>
      <div><b>${number(stages.firstReviewOnly + stages.followupUnresolved)}</b> Sport identities still to resolve</div>
      <div><b>${number(stages.admittedWithDraft)}</b> Draft sport profiles<small>${number(release.fullyVerified)} fully verified</small></div>
    </div>
    <p>Check live issues first, then start with the first research item that can move. Each sport entry moves through review, drafting and verification. Aliases and formats can reuse an existing profile.</p>
    <ol class="workQueue">
      <li><strong>Check live jobs and drain the older fixture backlog</strong><p>Track first attempts and confirmed outcomes. Escalate stalled retries or fresh failures using the production receipts.</p><a href="atlas-operations-checkpoint.md">Latest operations check</a></li>
      <li><strong>Keep Supabase within the plan limits</strong><p>Compare egress and log ingestion after the billing reset. Check for repeat scans or crawler spikes before increasing refresh volume.</p><a href="atlas-operations-checkpoint.md#current-supabase-usage">Usage evidence</a> · <a href="atlas-monthly-operating-cost.md">Monthly cost and checkup estimate</a></li>
      ${upcomingEditionWork(editions, asOf)}
${draftWork}${reviewWork}
      ${pendingVerification ? `<li><strong>Verify draft profiles for release · ${number(pendingVerification)}</strong><p>Check calendars, results, places, country-specific viewing, photo rights and the sport guide. Start with upcoming events and reuse verified evidence across the same edition.</p><p>${number(awaitingReview)} await review. ${number(release.withOpenGaps)} have a review with open evidence. ${release.stale ? number(release.stale) + ' changed since review.' : ''}</p>
        ${openProfiles.length ? `<details><summary>See priority profiles and open evidence</summary><ul class="facetList">${openProfiles.map(row =>
          `<li><a href="${escape(row.dossier)}">${escape(row.title)}</a> · ${row.state === 'awaiting' ? 'First evidence review' :
            row.state === 'stale' ? 'Review evidence changed' : row.gaps.map(gap => escape(requirementTitles.get(gap.id) ?? gap.id)).join(', ')}
            ${row.nextEdition ? ` · <a href="${escape(row.nextEdition.href)}">${escape(row.nextEdition.title)}</a> · ${editionDate(row.nextEdition)}` : ''}</li>`).join('')}</ul></details>` : ''}
        <a href="atlas-wiki-benchmark.md#upcoming-events-and-country-coverage">Upcoming events and country coverage</a> · <a href="#batches">Find a draft by sport</a> · <a href="atlas-wiki-scope.md">Profile evidence and release checks</a></li>` : ''}
      ${holds.length ? `<li><strong>Reopen scope holds when new evidence appears · ${number(holds.length)}</strong><p>Revisit an entry when an organizer publishes its missing rules, event or results.</p><a href="data/atlas-wiki-followup-holds.json">See each open question and its sources</a></li>` : ''}
      <li><strong>Add cleared sports and calendars in small batches</strong><p>Match each sport and fixture to its existing database record first. Check source terms, refresh cadence and request budgets before turning on a feed.</p><a href="atlas-refresh-policy.md">Refresh policy</a> · <a href="other-sports-source-map.md">Candidate calendars</a></li>
      <li><strong>Use verified evidence in discovery and social</strong><p>${number(audienceCohorts)} comparable audience groups have research rankings. Verify which measures and markets qualify for the daily roundup. Validate related-sport suggestions and live-event locations for the design team.</p><a href="atlas-popularity.md#query-the-audience-rankings">Audience evidence and rankings</a> · <a href="atlas-affinity-primary-rules-20261227.md">Related sports</a> · <a href="atlas-globe-data-contract.md">Globe data</a> · <a href="atlas-design-commission.md">Design and visuals</a></li>
    </ol>
    <p class="note">${number(stages.reusesAdmittedProfile)} entries reuse a profile. ${number(stages.retainedWithinParentScope)} are documented under a parent sport.
    <a href="atlas-wiki-benchmark.md">Research timings</a></p>
  </div>
</section>`
}
