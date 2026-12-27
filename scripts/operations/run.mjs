import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync, openSync, closeSync, unlinkSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'
import { runMediaBot } from '../media-bot/cli.mjs'
import { generateWeeklyReport } from '../marketing/growth-engine.mjs'
import { dataHealthScope, runDataHealth } from './data-health.mjs'
import { auditPublicSeo } from './seo-health.mjs'

// Deterministic unattended maintenance. No LLMs, personal-data exports, or public posting.
// Set POSTIZ_* server-side to create drafts; publishing remains a separate release action.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
process.chdir(root)
const outDir = path.join(root, '.cache', 'operations')
mkdirSync(outDir, { recursive: true })
const lockPath = path.join(outDir, 'run.lock')
let lock
try { lock = openSync(lockPath, 'wx') } catch { throw new Error('Operations already running; inspect the process before removing a stale lock.') }
const startedAt = new Date().toISOString()
const checks = []
try {
  const config = readFileSync(path.join(root, 'wrangler.jsonc'), 'utf8')
  const url = config.match(/"SUPABASE_URL"\s*:\s*"([^"]+)"/)?.[1]
  const key = config.match(/"SUPABASE_PUBLISHABLE_KEY"\s*:\s*"([^"]+)"/)?.[1]
  if (url !== 'https://bgbkqxdsjnbsizwkslsr.supabase.co' || !key) throw new Error('Unexpected public database configuration.')
  const mode = process.env.SILBO_BOT_PUBLISH_MODE ?? 'dry-run'
  if (!['dry-run', 'draft'].includes(mode)) throw new Error('Operations only supports dry-run or draft; public publishing needs a separate release.')
  const statePath = path.join(outDir, 'state.json')
  const state = existsSync(statePath) ? JSON.parse(readFileSync(statePath, 'utf8')) : {}
  const saveState = () => {
    writeFileSync(`${statePath}.tmp`, JSON.stringify(state, null, 2))
    renameSync(`${statePath}.tmp`, statePath)
  }
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  const socialWindow = process.argv.includes('--social-window')
  const healthOnly = process.argv.includes('--health-only')
  if (socialWindow && !healthOnly) throw new Error('A social window only supports health checks.')
  // The scheduled operations run owns the full crawl and fixture audit.
  const seo = socialWindow ? null : await auditPublicSeo()
  if (seo) {
    writeFileSync(path.join(outDir, 'seo-health.json'), JSON.stringify(seo, null, 2))
    checks.push({ name: 'crawl-and-indexing-health', ok: seo.ok, sitemapUrls: seo.sitemapUrls, checks: seo.checks })
  }
  const scope = dataHealthScope({
    socialWindow, scheduled: process.env.SILBO_OPERATIONS_SCHEDULED === 'true', lastFullAuditAt: state.lastFullAuditAt,
  })
  const health = await runDataHealth(db, outDir, { scope })
  checks.push({ name: 'fixture-data-health', ok: health.ok, scan: health.scan, eventsChecked: health.eventsChecked, counts: health.counts, quarantinedLeagues: health.quarantinedLeagues })
  // GitHub annotation: one owner-visible warning per run, without failing the job.
  if (health.quarantinedLeagues.length) console.log(`::warning title=Stale leagues quarantined::${health.quarantinedLeagues.map(l => `${l.sport}/${l.provider} league ${l.leagueId}: ${l.stale} overdue fixtures`).join('; ')}`)
  if (health.quarantinedRecords) console.log(`::warning title=Fixture records quarantined::${health.quarantinedRecords} record(s) need repair (run fails above ${health.recordLimit}): ${JSON.stringify(health.counts)}. See data-health.json.`)
  if (health.counts['provider-result-unconfirmed']) console.log(`::warning title=Provider results unconfirmed::${health.counts['provider-result-unconfirmed']} older live flags are explicitly unconfirmed and under bounded automatic reconciliation; no final results were invented.`)
  if (!healthOnly && scope === 'full' && health.ok) {
    state.lastFullAuditAt = health.checkedAt
    saveState()
  }
  if (seo && !seo.ok) throw new Error('Public crawl health failed; inspect seo-health.json before creating promotional drafts.')
  if (!socialWindow && !health.ok) throw new Error('Fixture data health failed; inspect data-health.json before creating promotional drafts.')
  if (healthOnly) {
    writeFileSync(path.join(outDir, 'latest.json'), JSON.stringify({ ok: health.ok, startedAt, checks }, null, 2))
    console.log(`${scope} data health report completed: ${health.eventsChecked} public fixtures, ${health.ok ? 'healthy' : 'findings held back'}.`)
  } else {
  for (const [name, endpoint] of [['website', 'https://silbosports.com/'], ['sitemap', 'https://silbosports.com/sitemap.xml'], ['billing', `${url}/functions/v1/billing`], ['notifications', `${url}/functions/v1/notifications`]]) {
    const response = await fetch(endpoint, { signal: AbortSignal.timeout(15_000) })
    if (!response.ok) throw new Error(`${name} returned HTTP ${response.status}`)
    const body = await response.text()
    if (name === 'sitemap' && !body.includes('<urlset')) throw new Error('Sitemap response is not XML.')
    if (name === 'billing') checks.push({ name, ok: true, checkoutEnabled: JSON.parse(body).checkoutEnabled === true })
    else if (name === 'notifications') {
      const status = JSON.parse(body)
      if (!status.enabled || !status.email) throw new Error('Requested email notification service is unavailable.')
      checks.push({ name, ok: true, email: Boolean(status.email), push: Boolean(status.push) })
    } else checks.push({ name, ok: true })
  }
  const { data, error } = await db.from('events').select('last_checked_at').eq('visibility', 'public').order('last_checked_at', { ascending: false, nullsFirst: false }).limit(1)
  if (error) throw new Error('Could not read provider freshness.')
  const lastCheckedAt = data?.[0]?.last_checked_at
  if (!lastCheckedAt || Date.now() - Date.parse(lastCheckedAt) > 12 * 3600_000) throw new Error('Provider freshness exceeds 12 hours.')
  checks.push({ name: 'provider-freshness', ok: true, lastCheckedAt })
  await runMediaBot(['--mode=events', '--limit=2', `--publish=${mode}`])
  const localDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto' }).format(new Date())
  const weekday = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Toronto', weekday: 'short' }).format(new Date())
  for (const period of [
    ...(localDate.endsWith('-01') ? ['monthly'] : []),
    ...(weekday === 'Mon' ? ['weekly'] : []),
  ]) {
    if (state[`${period}Date`] !== localDate) {
      const result = await runMediaBot([`--mode=${period}`, '--format=portrait', `--publish=${mode}`])
      if (!result.skipped) state[`${period}Date`] = localDate
    }
  }
  if (state.roundupDate !== localDate) {
    const result = await runMediaBot(['--mode=daily', `--publish=${mode}`])
    if (!result.skipped) state.roundupDate = localDate
  }
  const week = Math.floor((Date.now() - Date.UTC(1970, 0, 5)) / (7 * 86400_000))
  if (state.reportWeek !== week) {
    await generateWeeklyReport()
    state.reportWeek = week
  }
  state.lastCompletedAt = new Date().toISOString()
  saveState()
  writeFileSync(path.join(outDir, 'latest.json'), JSON.stringify({ ok: true, startedAt, completedAt: state.lastCompletedAt, mode, checks }, null, 2))
  console.log(`Silbo operations passed: ${checks.length} health checks; ${mode} graphics and reports refreshed.`)
  }
} catch (error) {
  writeFileSync(path.join(outDir, 'latest.json'), JSON.stringify({ ok: false, startedAt, failedAt: new Date().toISOString(), checks, error: error.message }, null, 2))
  console.error(`Silbo operations failed: ${error.message}`)
  process.exitCode = 1
} finally {
  closeSync(lock)
  unlinkSync(lockPath)
}
