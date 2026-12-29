import { readFileSync } from 'node:fs'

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

function upcomingEditionWork() {
  const benchmark = readFileSync(new URL('../../docs/atlas-wiki-benchmark.md', import.meta.url), 'utf8')
  const heading = '## Upcoming events and country coverage'
  const section = benchmark.split(heading)[1]?.split(/^## /m)[0]
  if (!section) throw new Error('Missing upcoming events section in the Atlas research benchmark')
  const rows = [...section.matchAll(/^\| \[([^\]]+)\]\(([a-z0-9._#-]+)\) \| (\d{4}-\d{2}-\d{2}) \| ([^|]+) \| [^|]+ \|\r?$/gm)]
  const linkedRows = section.split(/\r?\n/).filter(line => line.startsWith('| [')).length
  if (!rows.length || rows.length !== linkedRows || new Set(rows.map(([, , href]) => href)).size !== rows.length) {
    throw new Error('Every upcoming Atlas edition needs a unique link and a covered date')
  }
  const dates = rows.map(([, , , date]) => date)
  const titles = new Set()
  const editionFiles = new Map()
  for (const [, title, href] of rows) {
    const normalizedTitle = title.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
    if (titles.has(normalizedTitle)) throw new Error('Duplicate upcoming Atlas edition title: ' + title)
    titles.add(normalizedTitle)
    const file = href.split('#')[0]
    const contents = readFileSync(new URL('../../docs/' + file, import.meta.url), 'utf8')
    if (!file.endsWith('.json')) continue
    const receipt = JSON.parse(contents)
    const key = receipt.edition?.key ?? receipt.editionId ?? receipt.editionKey
    if (typeof key !== 'string' || !key) continue
    const matchingFile = editionFiles.get(key)
    if (matchingFile) throw new Error(`Atlas edition ${key} is recorded twice in ${matchingFile} and ${file}`)
    editionFiles.set(key, file)
  }
  for (const [index, date] of dates.entries()) {
    const parsed = new Date(`${date}T00:00:00Z`)
    if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date || date < dates[index - 1]) {
      throw new Error('Invalid or out-of-order Atlas edition date: ' + date)
    }
  }
  return `<li><strong>Verify upcoming events and where to watch · ${number(rows.length)} recorded batches</strong>
    <p>Batches are ordered by the first covered sporting date. Each records sources and coverage gaps for existing sport profiles.</p>
    <details><summary>Show edition research and market findings</summary><ul>
    ${rows.map(([, title, href, date, evidence]) =>
      `<li><time datetime="${date}">${date}</time> · <a href="${escape(href)}">${escape(title)}</a> · ${escape(evidence)}</li>`).join('')}
    </ul></details><a href="atlas-wiki-benchmark.md#upcoming-events-and-country-coverage">Evidence and timings</a></li>`
}

export function renderWorkQueue(scope, accepted, holds, dossierQueue, plan) {
  const batches = new Map(plan.reconciliationBatches.map(batch => [batch.id, batch]))
  const { summary: release, profiles } = dossierQueue
  const requirementTitles = new Map(plan.requirements.map(row => [row.id, row.title]))
  const openProfiles = profiles.filter(row => row.state !== 'verified')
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
      <li><strong>Keep Supabase within the plan limits</strong><p>Compare egress and log ingestion after the billing reset. Check for repeat scans or crawler spikes before increasing refresh volume.</p><a href="atlas-operations-checkpoint.md#current-supabase-usage">Usage evidence</a></li>
      ${upcomingEditionWork()}
${draftWork}${reviewWork}
      ${pendingVerification ? `<li><strong>Verify draft profiles for release · ${number(pendingVerification)}</strong><p>Check calendars, results, places, country-specific viewing, photo rights and the sport guide. Start with upcoming events and reuse verified evidence across the same edition.</p><p>${number(awaitingReview)} await review. ${number(release.withOpenGaps)} have a review with open evidence. ${release.stale ? number(release.stale) + ' changed since review.' : ''}</p>
        ${openProfiles.length ? `<details><summary>See reviewed profiles with gaps</summary><ul class="facetList">${openProfiles.map(row =>
          `<li><a href="${escape(row.dossier)}">${escape(row.title)}</a> · ${row.state === 'stale' ? 'Review evidence changed' :
            row.gaps.map(gap => escape(requirementTitles.get(gap.id) ?? gap.id)).join(', ')}</li>`).join('')}</ul></details>` : ''}
        <a href="atlas-wiki-benchmark.md#upcoming-events-and-country-coverage">Upcoming events and country coverage</a> · <a href="#batches">Find a draft by sport</a> · <a href="atlas-wiki-scope.md">Profile evidence and release checks</a></li>` : ''}
      ${holds.length ? `<li><strong>Reopen scope holds when new evidence appears · ${number(holds.length)}</strong><p>Revisit an entry when an organizer publishes its missing rules, event or results.</p><a href="data/atlas-wiki-followup-holds.json">See each open question and its sources</a></li>` : ''}
      <li><strong>Add cleared sports and calendars in small batches</strong><p>Match each sport and fixture to its existing database record first. Check source terms, refresh cadence and request budgets before turning on a feed.</p><a href="atlas-refresh-policy.md">Refresh policy</a> · <a href="other-sports-source-map.md">Candidate calendars</a></li>
      <li><strong>Use verified evidence in discovery and social</strong><p>Review audience comparisons before using them in the daily roundup. Validate related-sport suggestions and the live-event location data for the design team.</p><a href="atlas-popularity.md">Audience evidence</a> · <a href="atlas-affinity-primary-rules-20261227.md">Related sports</a> · <a href="atlas-globe-data-contract.md">Globe data</a> · <a href="atlas-design-commission.md">Design and visuals</a></li>
    </ol>
    <p class="note">${number(stages.reusesAdmittedProfile)} entries reuse a profile. ${number(stages.retainedWithinParentScope)} are documented under a parent sport.
    <a href="atlas-wiki-benchmark.md">Research timings</a></p>
  </div>
</section>`
}
