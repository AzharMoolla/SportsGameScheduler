import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const AGENT = 'SilboScheduleWatch'
const HOUR = 3600_000
export const SOURCE_WATCH_POLICY = Object.freeze({ maxDailyRequests: 24, maxSourcesPerRun: 12, minCadenceHours: 168, maxBackoffHours: 672, maxBytes: 2 * 1024 * 1024, timeoutMs: 20_000 })

export function validateRegistry(registry) {
  const ids = new Set(), urls = new Set()
  for (const source of registry.sources) {
    const url = new URL(source.url)
    if (url.protocol !== 'https:' || url.username || url.password || url.port ||
      !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(url.hostname) || /(?:^|\.)(localhost|local|internal)$/i.test(url.hostname)) throw new Error('Public HTTPS destinations only')
    if (ids.has(source.id) || urls.has(source.url)) throw new Error('Duplicate source ID or destination')
    if (!source.sports.length || !source.evidence || !Number.isFinite(source.monitor.cadenceHours) || source.monitor.cadenceHours < SOURCE_WATCH_POLICY.minCadenceHours) throw new Error('Source evidence, sport and weekly minimum cadence required')
    ids.add(source.id); urls.add(source.url)
  }
}

// Advertised crawl delays require review instead of an automatic wait-and-crawl.
export function robotsAllows(text, url) {
  const groups = []; let group = { agents: [], rules: [], delay: false }, started = false
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.split('#')[0].trim(); const split = line.indexOf(':')
    if (split < 0) continue
    const key = line.slice(0, split).trim().toLowerCase(), value = line.slice(split + 1).trim()
    if (key === 'user-agent') {
      if (started) { groups.push(group); group = { agents: [], rules: [], delay: false }; started = false }
      if (value) group.agents.push(value.toLowerCase())
    } else if (group.agents.length) {
      started = true
      if (key === 'crawl-delay' && Number(value) > 0) group.delay = true
      if (['allow', 'disallow'].includes(key) && value) group.rules.push({ allow: key === 'allow', value })
    }
  }
  groups.push(group)
  const specificity = g => Math.max(0, ...g.agents.filter(a => a !== '*' && AGENT.toLowerCase().includes(a)).map(a => a.length))
  const longest = Math.max(0, ...groups.map(specificity))
  const relevant = groups.filter(g => longest ? specificity(g) === longest : g.agents.includes('*'))
  if (relevant.some(g => g.delay)) return false
  const target = new URL(url), resource = target.pathname + target.search
  const matches = relevant.flatMap(g => g.rules).filter(rule => {
    const pattern = rule.value.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\\$$/, '$')
    return new RegExp('^' + pattern).test(resource)
  }).sort((a, b) => b.value.length - a.value.length || Number(b.allow) - Number(a.allow))
  return matches[0]?.allow ?? true
}

async function boundedBody(response) {
  if (Number(response.headers.get('content-length')) > SOURCE_WATCH_POLICY.maxBytes) { await response.body?.cancel(); throw new Error('Response exceeds byte limit') }
  const chunks = []; let size = 0
  if (response.body) for await (const chunk of response.body) {
    size += chunk.length
    if (size > SOURCE_WATCH_POLICY.maxBytes) throw new Error('Response exceeds byte limit')
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

export async function watchSources(registry, state, { now = Date.now(), fetcher = fetch, maxSources = SOURCE_WATCH_POLICY.maxSourcesPerRun } = {}) {
  validateRegistry(registry)
  if (state.version !== 1) throw new Error('Missing or incompatible retained crawl state; initialize explicitly after review')
  state.sources ??= {}; state.hosts ??= {}
  const day = new Date(now).toISOString().slice(0, 10)
  if (!state.daily) state.daily = { day, requests: Math.min(SOURCE_WATCH_POLICY.maxDailyRequests, Object.values(state.sources).filter(s => s.checkedAt?.startsWith(day)).length * 2) }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(state.daily.day) || !Number.isInteger(state.daily.requests) || state.daily.requests < 0 || state.daily.requests > SOURCE_WATCH_POLICY.maxDailyRequests) throw new Error('Invalid retained request counter; review state before crawling')
  if (state.daily.day !== day) state.daily = { day, requests: 0 }
  const report = { checkedAt: new Date(now).toISOString(), requests: 0, checks: [], changed: [], gaps: [] }
  const due = registry.sources.filter(s => s.monitor.enabled && (!state.sources[s.id]?.nextCheckAt || Date.parse(state.sources[s.id].nextCheckAt) <= now))
    .sort((a, b) => (Date.parse(state.sources[a.id]?.checkedAt ?? '') || 0) - (Date.parse(state.sources[b.id]?.checkedAt ?? '') || 0) || (a.priority ?? 50) - (b.priority ?? 50))
  const hosts = new Set()
  const read = async (url, headers = {}) => {
    if (state.daily.requests >= SOURCE_WATCH_POLICY.maxDailyRequests) throw new Error('Daily request budget exhausted')
    report.requests++
    state.daily.requests++
    const response = await fetcher(url, { redirect: 'manual', signal: AbortSignal.timeout(SOURCE_WATCH_POLICY.timeoutMs), headers: { 'User-Agent': `${AGENT}/1.0 (+https://silbosports.com/about)`, ...headers } })
    if ([429, 503].includes(response.status)) {
      const retry = response.headers.get('retry-after')
      const until = /^\d+$/.test(retry ?? '') ? now + Number(retry) * 1000 : Date.parse(retry ?? '')
      state.hosts[new URL(url).origin] = new Date(Math.min(8.64e15, Math.max(now + SOURCE_WATCH_POLICY.minCadenceHours * HOUR, Number.isFinite(until) ? until : now))).toISOString()
    }
    return response
  }
  for (const source of due) {
    if (report.checks.length >= Math.min(maxSources, SOURCE_WATCH_POLICY.maxSourcesPerRun) || state.daily.requests > SOURCE_WATCH_POLICY.maxDailyRequests - 2) break
    const origin = new URL(source.url).origin
    if (hosts.has(origin) || Date.parse(state.hosts[origin] ?? '') > now) continue
    hosts.add(origin)
    const previous = state.sources[source.id] ?? {}, current = { ...previous, checkedAt: new Date(now).toISOString() }
    try {
      const robots = await read(origin + '/robots.txt')
      if (robots.status !== 404 && (!robots.ok || !robotsAllows((await boundedBody(robots)).toString('utf8'), source.url))) {
        await robots.body?.cancel().catch(() => {})
        throw new Error(`Robots unavailable/disallowed or delay needs review (${robots.status})`)
      }
      if (robots.status === 404) await robots.body?.cancel()
      const response = await read(source.url, { ...(previous.etag ? { 'If-None-Match': previous.etag } : {}), ...(previous.lastModified ? { 'If-Modified-Since': previous.lastModified } : {}) })
      current.httpStatus = response.status
      if (response.status === 304) {
        await response.body?.cancel()
        if (!previous.hash) throw new Error('304 received without a previous content baseline')
        current.status = 'unchanged'
      } else {
        if (!response.ok) { await response.body?.cancel(); throw new Error(`HTTP ${response.status}; redirects require review`) }
        const type = response.headers.get('content-type') ?? ''
        if (!/text\/|application\/(?:pdf|json|xml|octet-stream)/i.test(type)) { await response.body?.cancel(); throw new Error('Unexpected content type') }
        const bytes = await boundedBody(response)
        if (!bytes.length) throw new Error('Empty response')
        current.hash = createHash('sha256').update(bytes).digest('hex')
        current.status = previous.hash ? previous.hash === current.hash ? 'unchanged' : 'changed' : 'baseline'
        current.etag = response.headers.get('etag'); current.lastModified = response.headers.get('last-modified')
        if (current.status === 'changed') report.changed.push(source.id)
      }
      current.failures = 0; delete current.error
    } catch (error) {
      current.failures = (previous.failures ?? 0) + 1
      current.status = 'review_required'; current.error = error.message
    }
    const cadence = Math.max(source.monitor.cadenceHours, Math.min(SOURCE_WATCH_POLICY.maxBackoffHours, SOURCE_WATCH_POLICY.minCadenceHours * 2 ** Math.min(current.failures, 2)))
    current.nextCheckAt = new Date(Math.max(now + cadence * HOUR, Date.parse(state.hosts[origin] ?? '') || 0)).toISOString()
    state.sources[source.id] = current
    report.checks.push({ id: source.id, name: source.name, url: source.url, ...current })
  }
  report.gaps = registry.supportedOrPlannedSports.filter(sport => !registry.sources.some(source => source.sports.includes(sport) && ['schedule_page', 'calendar_landing'].includes(source.format)))
  report.pending = registry.sources.filter(s => s.ingestionStatus === 'review_required').length
  report.dailyRequests = state.daily.requests
  return report
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const registry = JSON.parse(readFileSync('docs/data/schedule-sources.json', 'utf8'))
  if (process.argv.includes('--catalog')) {
    validateRegistry(registry)
    const lines = ['# Master schedule source directory', '',
      'Generated from `schedule-sources.json`. Edit that registry, then run `node scripts/operations/source-watch.mjs --catalog`.', '',
      'This is a growing destination register, not a claim of complete coverage of every league/team. Unmapped competitionIds/teamIds remain explicit. Legacy candidate lists are historical research; this is the current operational index.', '',
      '## Monitoring and promotion', '',
      `- Daily rotating job: at most ${SOURCE_WATCH_POLICY.maxSourcesPerRun} destinations per run / ${SOURCE_WATCH_POLICY.maxDailyRequests} HTTP requests per UTC day; one destination per origin per run. Each destination has a ${SOURCE_WATCH_POLICY.minCadenceHours}-hour minimum interval.`,
      '- robots.txt is checked first. Disallowed pages, crawl delays requiring review, redirects, authentication and unavailable robots policies stop the page check. No bypass, fan login, JavaScript rendering or recursive crawl.',
      `- Conditional ETag/Last-Modified downloads, ${SOURCE_WATCH_POLICY.maxBytes / 1024 / 1024} MB response limit, ${SOURCE_WATCH_POLICY.timeoutMs / 1000}-second timeouts, failure backoff and Retry-After. Retained state is required; missing state fails closed.`,
      '- Reports retain hashes and HTTP metadata, not copied pages. A changed page may reflect navigation/advertising; it is not proof of a fixture change.',
      '- Daily budgets depend on retained runner state. A run killed before its cache upload can lose the latest counters; reconcile interrupted runs before manually retrying. This is a low-volume page monitor, not a durable billing or publishing ledger.',
      '- New destinations are added through reviewed Git changes. robots permission and public calendar subscription do not establish commercial redistribution rights.',
      '- Promote only after rights, timezone/DST, stable IDs, cancellation semantics, sample completeness and canonical duplicate checks pass. Existing approved ingestion jobs retain their own faster cadences.',
      '- One-time season releases and framework calendars are evidence, not necessarily the current match schedule. Review links and season rollover before using them as backups.', '',
      '## Destination index', '',
      `Registered destinations: ${registry.sources.length}. Monitoring candidates: ${registry.sources.filter(s => s.monitor.enabled).length}.`, '']
    for (const sport of registry.supportedOrPlannedSports) {
      const sources = registry.sources.filter(s => s.sports.includes(sport) || s.sports.includes('all_supported'))
      lines.push(`### ${sport}`, '', '| Destination | Scope | State | Periodic check |', '| --- | --- | --- | --- |')
      for (const source of sources) lines.push(`| [${source.name}](${source.url}) | ${source.scope} | ${source.ingestionStatus} | ${source.monitor.enabled ? source.monitor.cadenceHours + ' hours minimum' : 'Reference only'} |`)
      if (!sources.some(s => ['calendar_landing', 'schedule_page'].includes(s.format))) lines.push('', '**Gap: no reviewed schedule-page/feed candidate recorded for this sport yet.**')
      lines.push('')
    }
    writeFileSync('docs/data/SCHEDULE_SOURCES.md', lines.join('\n'))
  } else {
  const dir = '.cache/source-watch', statePath = `${dir}/state.json`
  mkdirSync(dir, { recursive: true })
  const state = existsSync(statePath) ? JSON.parse(readFileSync(statePath, 'utf8')) : process.argv.includes('--initialize') ? { version: 1, sources: {}, hosts: {} } : {}
  const report = await watchSources(registry, state)
  writeFileSync(`${statePath}.tmp`, JSON.stringify(state, null, 2)); renameSync(`${statePath}.tmp`, statePath)
  writeFileSync(`${dir}/latest.json`, JSON.stringify(report, null, 2))
  const summary = `# Schedule source watch\n\n${report.checks.length} destinations checked; ${report.requests} requests this run, ${report.dailyRequests}/${SOURCE_WATCH_POLICY.maxDailyRequests} daily request budget used. ${report.changed.length} page changes; ${report.checks.filter(c => c.status === 'review_required').length} checks need review. No fixtures imported.\n\n| Destination | Result | Next check |\n| --- | --- | --- |\n${report.checks.map(c => `| [${c.name}](${c.url}) | ${c.status}${c.error ? ': ' + c.error.replace(/\|/g, '/') : ''} | ${c.nextCheckAt} |`).join('\n')}\n\nSport-level schedule-source gaps: ${report.gaps.join(', ') || 'none (this does not prove league/team completeness)'}.\n`
  writeFileSync(`${dir}/latest.md`, summary)
  if (process.env.GITHUB_STEP_SUMMARY) writeFileSync(process.env.GITHUB_STEP_SUMMARY, summary)
  console.log(`Source watch: ${report.checks.length} destinations, ${report.requests} requests, ${report.changed.length} page changes; ${report.pending} ingestion reviews pending. No fixtures imported.`)
  }
}
