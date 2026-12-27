import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { isUnconfirmedMidnightPlaceholder } from '../../supabase/functions/_shared/thesportsdb-time.ts'
import { isOverdue } from '../../supabase/functions/_shared/refresh-policy.ts'
import { canonicalLeagueId } from '../../supabase/functions/_shared/league-identity.ts'

const DAY = 86400_000
const FULL_AUDIT_INTERVAL = 18 * 3600_000
const SCAN_WINDOWS = {
  full: { lookback: 30 * DAY, lookahead: 180 * DAY },
  active: { lookback: 2 * DAY, lookahead: 30 * DAY },
  social: { lookback: 0, lookahead: 26 * 3600_000 },
}
const normalizedTitle = title => String(title ?? '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

export function dataHealthScope({ socialWindow = false, scheduled = false, lastFullAuditAt } = {}, now = Date.now()) {
  if (socialWindow) return 'social'
  const age = now - Date.parse(lastFullAuditAt)
  return scheduled && age >= 0 && age < FULL_AUDIT_INTERVAL ? 'active' : 'full'
}

// Findings identify records for review; no automatic merging, deletion or invented times.
export function assessEventHealth(events, now = Date.now()) {
  const findings = []
  const duplicates = new Map()
  const providers = new Map()
  const add = (code, severity, event) => findings.push({ code, severity, eventId: event.id, sport: event.sports?.key ?? null, provider: event.provider_key, leagueId: event.league_id ?? null })
  for (const event of events) {
    // Reviewed aliases remain stored for provenance/old URLs but are not separate fixtures.
    if (event.canonical_event_id) continue
    const start = Date.parse(event.starts_at)
    const upcoming = Number.isFinite(start) && start >= now && start <= now + 30 * DAY
    if (!Number.isFinite(start) && !event.starts_at_tbd) add('missing-or-invalid-confirmed-time', 'error', event)
    const dateOnly = isUnconfirmedMidnightPlaceholder({ startsAt: event.starts_at, startsAtTbd: event.starts_at_tbd, providerKey: event.provider_key, sportKey: event.sports?.key, precision: event.precision ?? event.metadata?.starts_at_precision })
    if (dateOnly && !event.starts_at_tbd) add('date-only-stored-as-exact', 'error', event)
    if (event.status === 'live' && (!Number.isFinite(start) || start < now - 7 * DAY)) {
      const recovery=event.reconciliation ?? event.metadata?.reconciliation
      const attempted=Date.parse(recovery?.last_attempt_at), next=Date.parse(recovery?.next_attempt_at)
      const managed=recovery?.state==='unconfirmed' && Number.isFinite(attempted) && attempted<=now &&
        Number.isFinite(next) && next>=now-48*3600_000 && next<=now+8*DAY
      add(managed?'provider-result-unconfirmed':'stale-live-status',managed?'quarantined':'error',event)
    }
    if (event.status === 'finished' && start > now + DAY) add('future-event-marked-finished', 'error', event)
    const overdue = upcoming && isOverdue({ startsAt: event.starts_at, lastCheckedAt: event.last_checked_at, providerKey: event.provider_key }, now)
    if (overdue) add('upcoming-event-overdue', 'error', event)
    if (upcoming) {
      const key = `${event.sports?.key ?? 'unknown'}/${event.provider_key ?? 'unknown'}`
      const summary = providers.get(key) ?? { upcoming: 0, stale: 0 }
      summary.upcoming++
      if (overdue) summary.stale++
      providers.set(key, summary)
    }
    if (event.league_id && Number.isFinite(start) && normalizedTitle(event.title)) {
      // Parallel bracket slots can share a caption and kickoff before either team is known.
      // Their provider match IDs identify separate slots; TBD text cannot establish duplication.
      const unknownPairing = event.sports?.key === 'esports' && /\b(?:TBD|TBC)\s+vs\.?\s+(?:TBD|TBC)\b/i.test(event.title)
      if (unknownPairing) add('unresolved-bracket-participants', 'warning', event)
      const identity = unknownPairing ? `slot:${event.provider_key}:${event.provider_event_id || event.id}` : normalizedTitle(event.title)
      const key = `${canonicalLeagueId(event.league_id)}|${identity}|${new Date(start).toISOString()}`
      const group = duplicates.get(key) ?? []
      group.push(event)
      duplicates.set(key, group)
    }
  }
  const duplicateGroups = [...duplicates.values()].filter(group => group.length > 1).map(group => ({
    title: group[0].title, startsAt: group[0].starts_at, sport: group[0].sports?.key,
    leagueId: canonicalLeagueId(group[0].league_id),
    eventIds: group.map(event => event.id), providers: [...new Set(group.map(event => event.provider_key))],
    sources: group.map(event => ({ eventId: event.id, provider: event.provider_key, providerEventId: event.provider_event_id })),
  }))
  // Per-source isolation: when only a small share of upcoming fixtures (a few leagues) is overdue,
  // quarantine those leagues instead of failing the whole pipeline. The media bot independently
  // refuses fixtures not checked within 48 h, so quarantined fixtures are never promoted.
  // Above 25% stale it is a pipeline-wide outage and stays a hard error.
  const upcomingCount = events.filter(event => !event.canonical_event_id && Date.parse(event.starts_at) >= now && Date.parse(event.starts_at) <= now + 30 * DAY).length
  const staleFindings = findings.filter(finding => finding.code === 'upcoming-event-overdue')
  const quarantinedLeagues = []
  if (staleFindings.length && staleFindings.length <= 0.25 * upcomingCount) {
    const byLeague = new Map()
    for (const finding of staleFindings) {
      finding.severity = 'quarantined'
      const key = finding.leagueId ?? 'unknown'
      byLeague.set(key, { leagueId: finding.leagueId, sport: finding.sport, provider: finding.provider, stale: (byLeague.get(key)?.stale ?? 0) + 1 })
    }
    quarantinedLeagues.push(...byLeague.values())
  }
  // One bad record is a repair task, not an outage. On 2026-12-21 a single baseball game stuck as
  // "live" failed every operations run and blocked every social post for days. Record-level findings
  // are quarantined and reported; only a widespread defect (a broken import) fails the pipeline.
  const recordLimit = Math.max(20, Math.ceil(0.01 * events.length))
  const recordFindings = findings.filter(finding => finding.severity === 'error' && finding.code !== 'upcoming-event-overdue')
  const quarantinedRecords = recordFindings.length + duplicateGroups.length
  const widespread = quarantinedRecords > recordLimit
  if (!widespread) for (const finding of recordFindings) finding.severity = 'quarantined'
  const counts = {}
  for (const finding of findings) counts[finding.code] = (counts[finding.code] ?? 0) + 1
  if (duplicateGroups.length) counts['possible-duplicate-fixtures'] = duplicateGroups.length
  return {
    ok: !findings.some(finding => finding.severity === 'error') && !widespread,
    checkedAt: new Date(now).toISOString(), eventsChecked: events.length, reviewedAliases: events.filter(event => event.canonical_event_id).length,
    upcomingDuplicateGroups: duplicateGroups.filter(group => Date.parse(group.startsAt) >= now).length, counts,
    freshnessPolicy: { rule: 'overdue after two missed scheduled checks, never sooner than 48 h', horizonDays: 30 },
    providers: Object.fromEntries(providers), quarantinedLeagues, quarantinedRecords, recordLimit, findings, duplicateGroups,
    limitations: ['Public fixtures only; private saved references, queue delivery, Auth, and backups require separate acceptance checks.', 'Duplicate candidates require provider/source review; identical titles and starts are not sufficient authority to merge.', 'An empty sport may be seasonal; coverage must be disclosed rather than fabricated.'],
  }
}

export async function runDataHealth(db, outDir, { scope = 'full' } = {}) {
  const now = Date.now()
  const events = []
  const pageSize = 500
  const socialWindow = scope === 'social'
  const maxPages = socialWindow ? 10 : 60
  let afterId
  const { lookback, lookahead } = SCAN_WINDOWS[scope]
  const from = new Date(now - lookback).toISOString()
  const through = new Date(now + lookahead).toISOString()
  for (let page = 0; page < maxPages; page++) {
    const query = db.from('events')
      .select('id,canonical_event_id,title,starts_at,starts_at_tbd,status,provider_key,provider_event_id,league_id,last_checked_at,precision:metadata->>starts_at_precision,reconciliation:metadata->reconciliation,sports(key)')
      .eq('visibility', 'public')
    if (socialWindow) query.is('canonical_event_id', null).gte('starts_at', from).lte('starts_at', through)
    else query.or(`and(starts_at.gte.${from},starts_at.lte.${through}),status.eq.live,starts_at.is.null`)
    if (afterId) query.gt('id', afterId)
    const { data, error } = await query.order('id').limit(pageSize).abortSignal(AbortSignal.timeout(20_000))
    if (error) throw new Error(`Data health could not read page ${page + 1}: ${error.message}`)
    events.push(...(data ?? []))
    afterId = data?.at(-1)?.id
    if (!data?.length || data.length < pageSize) {
      const report = assessEventHealth(events, now)
      report.scan = { scope, from, through, includesAllLiveAndUndated: !socialWindow }
      if (socialWindow) report.socialWindow = { from, through }
      if (!events.length) { report.ok = false; report.counts['empty-public-inventory'] = 1 }
      mkdirSync(outDir, { recursive: true })
      writeFileSync(path.join(outDir, 'data-health.json'), JSON.stringify(report, null, 2))
      writeFileSync(path.join(outDir, 'data-health.md'), `# Silbo data health\n\nChecked ${report.checkedAt}; ${events.length} public source rows, including ${report.reviewedAliases} reviewed aliases.\n\nUpcoming duplicate candidates: ${report.upcomingDuplicateGroups}.\n\nResult: ${report.ok ? 'PASS' : 'FAIL'}\n\n${Object.entries(report.counts).map(([code, count]) => `- ${code}: ${count}`).join('\n') || 'No findings.'}\n\nQuarantined records: ${report.quarantinedRecords} (the run fails above ${report.recordLimit}).\n\nFreshness: a fixture is overdue after two missed scheduled checks (see refresh-policy.ts), never sooner than 48 hours. This is a monitoring policy, not a promised refresh SLA.\n\n${report.limitations.join('\n\n')}\n`)
      return report
    }
  }
  throw new Error(`Data health exceeded its ${maxPages * pageSize}-record budget; scan is incomplete.`)
}
