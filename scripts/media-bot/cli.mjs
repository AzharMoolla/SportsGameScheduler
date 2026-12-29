import { createClient } from '@supabase/supabase-js'
import { existsSync, readFileSync, writeFileSync, mkdirSync, openSync, closeSync, unlinkSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { buildAnnouncementCaptions, buildRoundupCaptions } from './captions.mjs'
import { BotLedger, evaluateCandidates } from './detector.mjs'
import { renderAnnouncementCard, renderRoundupCard } from './graphics.mjs'
import { PostizClient, PostizError } from './postiz-client.mjs'
import { BufferClient, BufferError, SILBO_BUFFER_LIMITS, bufferLedgerFile } from './buffer-client.mjs'
import { formatRoundupWindowLabel, selectRoundupEvents, roundupFingerprint } from './roundups.mjs'
import { createRoundupAudit, shouldCaptureRoundupAudit } from './roundup-audit.mjs'
import { isUnconfirmedMidnightPlaceholder } from '../../supabase/functions/_shared/thesportsdb-time.ts'

// Standalone CLI for Silbo Sports Automated Media Bot.
// Operates completely deterministically with zero LLM inference tokens and runs via OS cron,
// Task Scheduler, or GitHub Actions independent of Antigravity.

const root = process.cwd()
const dailyInputFile = path.join(root, '.cache/operations/daily-roundup-input.json')

function loadPublicSupabaseConfig() {
  const wranglerFile = path.join(root, 'wrangler.jsonc')
  if (existsSync(wranglerFile)) {
    const text = readFileSync(wranglerFile, 'utf8')
    for (const key of ['VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY']) {
      if (process.env[key]) continue
      const m = text.match(new RegExp(`"${key}"\\s*:\\s*"([^"]+)"`))
      if (m?.[1]) process.env[key] = m[1]
    }
  }
  return {
    url: process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL ?? '',
    // Use publishable read-only key for public schedule reads; never print keys.
    key: process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '',
  }
}

function parseArgs(argv) {
  const opts = {
    mode: 'events', // 'events' | 'daily' | 'weekly' | 'monthly'
    format: 'landscape', // 'landscape' | 'portrait' | 'story'
    publishMode: process.env.SILBO_BOT_PUBLISH_MODE ?? 'dry-run',
    limit: 3,
    lookbackHours: 24,
    outDir: path.join(root, '.cache', 'media-bot', 'out'),
    auditSnapshot: false,
    stateFile: path.resolve(root, process.env.SILBO_BOT_LEDGER_PATH ?? (process.env.SILBO_BOT_PROVIDER === 'buffer'
      ? bufferLedgerFile() : '.cache/media-bot/ledger.json')),
  }
  for (const arg of argv) {
    if (arg === '--dry-run') opts.publishMode = 'dry-run'
    else if (arg === '--audit-snapshot') opts.auditSnapshot = true
    else if (arg.startsWith('--mode=')) opts.mode = arg.split('=')[1]
    else if (arg.startsWith('--format=')) opts.format = arg.split('=')[1]
    else if (arg.startsWith('--publish=')) opts.publishMode = arg.split('=')[1]
    else if (arg.startsWith('--limit=')) opts.limit = Math.max(1, Number(arg.split('=')[1]) || 3)
    else if (arg.startsWith('--lookback-hours=')) opts.lookbackHours = Math.max(1, Number(arg.split('=')[1]) || 24)
    else if (arg.startsWith('--out-dir=')) opts.outDir = path.resolve(root, arg.split('=')[1])
  }
  if (!['events', 'daily', 'weekly', 'monthly'].includes(opts.mode)) throw new Error('Invalid bot mode.')
  if (!['landscape', 'portrait', 'story'].includes(opts.format)) throw new Error('Invalid graphic format.')
  if (!['dry-run', 'draft', 'schedule', 'now'].includes(opts.publishMode)) throw new Error('Invalid publishing mode.')
  if (opts.auditSnapshot && (opts.mode !== 'daily' || opts.format !== 'portrait')) {
    throw new Error('The snapshot audit requires a daily portrait roundup.')
  }
  return opts
}

function resolvePublishingTargets(captions, publisher) {
  if (publisher instanceof BufferClient) return publisher.resolveTargets(captions)
  const targets = []
  if (process.env.POSTIZ_X_INTEGRATION_ID) {
    targets.push({ platform: 'x', integrationId: process.env.POSTIZ_X_INTEGRATION_ID, content: captions.x })
  }
  if (process.env.POSTIZ_BLUESKY_INTEGRATION_ID) {
    targets.push({ platform: 'bluesky', integrationId: process.env.POSTIZ_BLUESKY_INTEGRATION_ID, content: captions.bluesky })
  }
  if (process.env.POSTIZ_THREADS_INTEGRATION_ID) {
    targets.push({ platform: 'threads', integrationId: process.env.POSTIZ_THREADS_INTEGRATION_ID, content: captions.threads })
  }
  if (process.env.POSTIZ_INSTAGRAM_INTEGRATION_ID) {
    targets.push({ platform: 'instagram', integrationId: process.env.POSTIZ_INSTAGRAM_INTEGRATION_ID, content: captions.instagram })
  }
  return targets
}

async function hydrateParticipants(supabase, events) {
  const ids = events.map((e) => e.id).filter(Boolean)
  const map = new Map()
  for (let i = 0; i < ids.length; i += 150) {
    const slice = ids.slice(i, i + 150)
    const { data, error } = await supabase
      .from('event_competitors')
      .select('event_id, role, competitors(id, name, country, kind, logo_url)')
      .in('event_id', slice)
    if (error) throw new Error(`participants select failed: ${error.message}`)
    for (const row of data ?? []) {
      if (!row.competitors?.name) continue
      const list = map.get(row.event_id) ?? []
      list.push({
        id: row.competitors.id,
        name: row.competitors.name,
        country: row.competitors.country,
        kind: row.competitors.kind,
        role: row.role,
        logoUrl: row.competitors.logo_url,
      })
      map.set(row.event_id, list)
    }
  }
  return events.map((e) => ({ ...e, participants: map.get(e.id) ?? [] }))
}

function mapDbEvent(row, spotlightByEventId = new Map()) {
  const spot = spotlightByEventId.get(row.id)
  const meta = row.metadata ?? {}
  const tbd = isUnconfirmedMidnightPlaceholder({ startsAt: row.starts_at, startsAtTbd: row.starts_at_tbd, providerKey: row.provider_key, sportKey: row.sports?.key, precision: meta.starts_at_precision, hasMatchupTeams: Boolean(row.home_competitor_id && row.away_competitor_id) })
  return {
    id: row.id,
    kind: row.kind,
    title: row.title,
    startsAt: row.starts_at,
    startsAtTbd: tbd,
    startsAtPrecision: tbd ? 'date' : meta.starts_at_precision ?? 'exact',
    certainty: meta.certainty ?? 'confirmed',
    status: row.status ?? 'scheduled',
    providerKey: row.provider_key ?? null,
    leagueId: row.league_id ?? null,
    leagueName: row.leagues?.name ?? '',
    sportKey: row.sports?.key ?? null,
    sportName: row.sports?.name ?? null,
    gameName: row.sports?.key === 'esports' && typeof meta.videogame_name === 'string'
      ? meta.videogame_name.trim().replace(/\s+/g, ' ') : '',
    venue: row.venues?.name ?? null,
    globalImportance: spot?.global_importance ?? null,
    spotlightConfidence: spot?.source_confidence === 'official' ? 95 : null,
  }
}

export async function fetchRecentAnnouncementItems(supabase, lookbackHours) {
  const sinceIso = new Date(Date.now() - lookbackHours * 3600_000).toISOString()
  const nowIso = new Date().toISOString()

  const [{ data: changes, error: changesError }, { data: spotlights, error: spotlightError }] = await Promise.all([
    supabase
      .from('event_change_log')
      .select('id, event_id, change_type, significance, old_value, new_value, source, created_at')
      .eq('significance', 'notify')
      .gte('created_at', sinceIso)
      .order('created_at', { ascending: false })
      .limit(400),
    supabase
      .from('spotlight_events')
      .select('event_id, global_importance, source_confidence')
      .eq('is_active', true)
      .gte('starts_at', nowIso)
      .limit(200),
  ])
  if (changesError) throw new Error(`change log select failed: ${changesError.message}`)
  if (spotlightError) throw new Error(`spotlight select failed: ${spotlightError.message}`)
  // No changes means no announcements. Never relabel old fixtures as newly confirmed.
  if (!changes?.length) return []

  const spotlightByEventId = new Map()
  for (const s of spotlights ?? []) {
    if (s.event_id) spotlightByEventId.set(s.event_id, s)
  }

  const changeRows = changes ?? []
  const eventIds = [...new Set(changeRows.map((c) => c.event_id).filter(Boolean))]

  // Fallback when change log has no recent rows in window: scan newly updated upcoming marquee events
  // Never promote a fixture the pipeline has not re-checked within the 48 h freshness SLO.
  const freshSinceIso = new Date(Date.now() - 48 * 3600_000).toISOString()
  const EVENT_SELECT =
    'id, title, starts_at, starts_at_tbd, home_competitor_id, away_competitor_id, status, kind, metadata, provider_key, league_id, updated_at, leagues(name), sports(key,name), venues(name)'
  let eventsData = []
  if (eventIds.length > 0) {
    for (let i = 0; i < eventIds.length; i += 150) {
      const { data, error } = await supabase
        .from('events')
        .select(EVENT_SELECT)
        .in('id', eventIds.slice(i, i + 150))
        .eq('visibility', 'public').is('canonical_event_id', null)
        .gte('starts_at', nowIso)
        .gte('last_checked_at', freshSinceIso)
      if (error) throw new Error(`events select failed: ${error.message}`)
      eventsData.push(...(data ?? []))
    }
  } else {
    const { data, error } = await supabase
      .from('events')
      .select(EVENT_SELECT)
      .eq('visibility', 'public').is('canonical_event_id', null)
      .neq('status', 'finished')
      .gte('starts_at', nowIso)
      .gte('last_checked_at', freshSinceIso)
      .order('updated_at', { ascending: false })
      .limit(150)
    if (error) throw new Error(`events fallback select failed: ${error.message}`)
    eventsData = data ?? []
  }

  const mappedEvents = await hydrateParticipants(
    supabase,
    eventsData.map((r) => mapDbEvent(r, spotlightByEventId)),
  )
  const eventById = new Map(mappedEvents.map((e) => [e.id, e]))

  if (changeRows.length > 0) {
    const latestChangePerEvent = new Map()
    for (const c of changeRows) {
      if (!eventById.has(c.event_id)) continue
      if (!latestChangePerEvent.has(c.event_id)) latestChangePerEvent.set(c.event_id, c)
    }
    return [...latestChangePerEvent.values()].map((c) => ({
      event: eventById.get(c.event_id),
      change: {
        id: c.id,
        changeType: c.change_type,
        oldTitle: c.old_value?.title ?? null,
        oldStartsAt: typeof c.old_value === 'string' ? c.old_value : c.old_value?.starts_at ?? null,
        newStartsAt: typeof c.new_value === 'string' ? c.new_value : c.new_value?.starts_at ?? null,
        createdAt: c.created_at,
      },
    }))
  }

  return mappedEvents.map((event) => ({
    event,
    change: { changeType: 'new_event', createdAt: new Date().toISOString() },
  }))
}

// Fixtures the health check flagged (duplicates, wrong precision, stuck status) are never posted.
// The rest of the day still goes out, so one bad record cannot silence the account.
export function heldBackEventIds(report) {
  return new Set([
    ...(report.findings ?? []).filter(f => f.severity !== 'warning').map(f => f.eventId),
    ...(report.duplicateGroups ?? []).flatMap(group => group.eventIds.slice(1)),
  ])
}

function readHeldBack(publishMode, now) {
  const file = path.join(root, '.cache/operations/data-health.json')
  const requireSocialHealth = process.env.SILBO_BOT_REQUIRE_SOCIAL_HEALTH === 'true'
  if (existsSync(file)) {
    const report = JSON.parse(readFileSync(file, 'utf8'))
    if (requireSocialHealth && !coversDailyRoundup(report, now)) throw new Error('The fixture health report does not cover the daily roundup window.')
    return heldBackEventIds(report)
  }
  if (!requireSocialHealth && publishMode === 'dry-run') return new Set()
  throw new Error('Run npm run data:health first; publishing needs its list of held-back fixtures.')
}

export function coversDailyRoundup(report, now) {
  const from = Date.parse(report.socialWindow?.from)
  const through = Date.parse(report.socialWindow?.through)
  return Array.isArray(report.findings) && Array.isArray(report.duplicateGroups) &&
    from <= now.getTime() && through >= now.getTime() + 86_400_000
}

export async function fetchWindowEvents(supabase, horizonDays, now = new Date()) {
  const end = new Date(now.getTime() + horizonDays * 86_400_000)
  const EVENT_SELECT =
    'id, title, starts_at, starts_at_tbd, home_competitor_id, away_competitor_id, status, kind, metadata, provider_key, league_id, updated_at, leagues(name), sports!inner(key,name), venues(name)'
  const prioritySports = [
    'soccer',
    'american_football',
    'basketball',
    'hockey',
    'combat_sports',
    'motorsport',
    'golf',
    'darts',
    'baseball',
    'rugby',
    'cricket',
    'esports',
  ]

  const [perSportResponses, { data: spotlights, error: spotlightError }] = await Promise.all([
    Promise.all(
      prioritySports.map((sportKey) =>
        supabase
          .from('events')
          .select(EVENT_SELECT)
          .eq('sports.key', sportKey)
          .eq('visibility', 'public').is('canonical_event_id', null)
          .eq('status', 'scheduled')
          .gte('starts_at', now.toISOString())
          .lte('starts_at', end.toISOString())
          // Never post a fixture the pipeline has not re-checked within 48 h.
          .gte('last_checked_at', new Date(now.getTime() - 48 * 3600_000).toISOString())
          .order('starts_at', { ascending: true })
          .limit(120),
      ),
    ),
    supabase
      .from('spotlight_events')
      .select('event_id, global_importance, source_confidence')
      .eq('is_active', true)
      .gte('starts_at', now.toISOString())
      .limit(200),
  ])
  if (spotlightError) throw new Error(`spotlight select failed: ${spotlightError.message}`)

  const rows = []
  for (const res of perSportResponses) {
    if (res.error) throw new Error(`roundup events select failed: ${res.error.message}`)
    rows.push(...(res.data ?? []))
  }

  const spotlightByEventId = new Map()
  for (const s of spotlights ?? []) {
    if (s.event_id) spotlightByEventId.set(s.event_id, s)
  }

  return hydrateParticipants(
    supabase,
    (rows ?? []).map((r) => mapDbEvent(r, spotlightByEventId)),
  )
}

export function freshDailyRoundupInput(snapshot, now) {
  const capturedAt = new Date(snapshot?.capturedAt ?? NaN)
  const age = now.getTime() - capturedAt.getTime()
  if (!(age >= 0 && age <= 5 * 60_000) || !Array.isArray(snapshot.events)) return null
  if (roundupFingerprint('daily', capturedAt) !== roundupFingerprint('daily', now)) return null
  // A game can start between preparation and either delivery job.
  return snapshot.events.filter(event => Date.parse(event.startsAt) >= now.getTime())
}

function readDailyRoundupInput(now) {
  if (process.env.SILBO_SHARE_DAILY_ROUNDUP_INPUT !== 'true') return null
  try {
    return freshDailyRoundupInput(JSON.parse(readFileSync(dailyInputFile, 'utf8')), now)
  } catch {
    // Use the ordinary freshness-gated fetch if the transient handoff is unavailable.
    return null
  }
}

async function prepareDailyRoundupInput() {
  const { url, key } = loadPublicSupabaseConfig()
  if (!url || !key) throw new Error('Missing SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY.')
  const capturedAt = new Date()
  const heldBack = readHeldBack('dry-run', capturedAt)
  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  const events = (await fetchWindowEvents(supabase, 1, capturedAt)).filter(event => !heldBack.has(event.id))
  writeFileSync(dailyInputFile, JSON.stringify({ capturedAt: capturedAt.toISOString(), events }), { flag: 'wx' })
  console.log(`Prepared ${events.length} public fixtures for the daily roundup.`)
}

async function runUnlocked(argv) {
  const opts = parseArgs(argv)
  const { url, key } = loadPublicSupabaseConfig()
  if (!url || !key) {
    throw new Error('Missing SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY.')
  }

  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const provider = process.env.SILBO_BOT_PROVIDER ?? 'postiz'
  if (!['postiz', 'buffer'].includes(provider)) throw new Error('Unknown publishing provider')
  const ledger = new BotLedger(opts.stateFile, provider === 'buffer' ? SILBO_BUFFER_LIMITS : {})
  const publisher = provider === 'buffer' ? new BufferClient({ publishMode: opts.publishMode }) : new PostizClient({ publishMode: opts.publishMode })
  const durableDelivery = Boolean(publisher.deliveryStore)
  publisher.effectivePostType() // Validate approval before reads, rendering, or uploads.
  mkdirSync(opts.outDir, { recursive: true })

  if (['daily', 'weekly', 'monthly'].includes(opts.mode)) {
    const horizonMap = { daily: 1, weekly: 7, monthly: 31 }
    const roundupAt = new Date()
    const heldBack = readHeldBack(opts.publishMode, roundupAt)
    const sharedEvents = opts.mode === 'daily' ? readDailyRoundupInput(roundupAt) : null
    if (sharedEvents !== null) console.log('Using the shared daily fixture input.')
    const events = sharedEvents ?? await fetchWindowEvents(supabase, horizonMap[opts.mode], roundupAt)
    const rawEvents = events.filter(event => !heldBack.has(event.id))
    const cardFormat = opts.format
    const selected = selectRoundupEvents(rawEvents, opts.mode)
    if (!selected.length) {
      // The operations run owns outage alerts; a day with nothing safe to post is a skip, not a failure.
      console.log(`::warning title=No ${opts.mode} roundup::No recently verified fixtures; nothing was posted.`)
      return { mode: opts.mode, skipped: 'no_verified_fixtures' }
    }
    const windowLabel = formatRoundupWindowLabel(opts.mode, roundupAt)
    const captions = buildRoundupCaptions(opts.mode, selected, windowLabel)
    const pngPath = path.join(opts.outDir, `roundup-${opts.mode}-${cardFormat}.png`)
    const rendered = await renderRoundupCard(
      { period: opts.mode, windowLabel, events: selected },
      { format: cardFormat, rootDir: root, outputPath: pngPath },
    )
    if (rendered.pages.length > 1 && provider !== 'buffer' && opts.publishMode !== 'dry-run') throw new Error('This publisher cannot deliver the complete image set; hold for review')
    const targets = resolvePublishingTargets(captions, publisher)
    const candidate = {
      fingerprint: roundupFingerprint(opts.mode, roundupAt),
      kind: `roundup_${opts.mode}`,
      event: { id: `roundup-${opts.mode}`, title: windowLabel, sportKey: 'multi' },
    }
    if (opts.publishMode !== 'dry-run' && !durableDelivery) {
      if (ledger.hasFingerprint(candidate.fingerprint)) return { mode: opts.mode, skipped: 'duplicate_roundup' }
      for (const target of targets) {
        const gate = ledger.canPublish('multi', { platform: target.platform })
        if (!gate.allowed) return { mode: opts.mode, skipped: gate.reason }
      }
    }
    let publishResult
    try {
      publishResult = await publisher.publishMultiPlatform({
        targets, pngBuffer: rendered.buffer, images: rendered.pages, filename: path.basename(pngPath), altText: captions.altText, deliveryKey: candidate.fingerprint,
      })
    } catch (error) {
      if (opts.publishMode !== 'dry-run') {
        ledger.state.fingerprints[candidate.fingerprint] = { status: 'needs_review', recordedAt: new Date().toISOString() }
        ledger.save()
      }
      throw error
    }
    if (!publishResult.dryRun) {
      ledger.recordPublished(candidate, publishResult)
      ledger.save()
    }
    if (opts.mode === 'daily' && cardFormat === 'portrait' && shouldCaptureRoundupAudit(roundupAt, {
      requested: opts.auditSnapshot,
      through: process.env.SILBO_ROUNDUP_AUDIT_THROUGH,
    })) {
      try {
        const snapshot = createRoundupAudit({
          capturedAt: roundupAt, revision: process.env.GITHUB_SHA, candidates: rawEvents, selected, delivery: publishResult,
        })
        const stamp = snapshot.capturedAt.replaceAll(':', '-')
        const platforms = targets.map(target => target.platform).sort().join('-') || 'preview'
        writeFileSync(path.join(opts.outDir, `roundup-daily-input-${stamp}-${platforms}.json`),
          JSON.stringify(snapshot, null, 2) + '\n', { flag: 'wx' })
      } catch {
        console.warn('[silbo-media-bot] Selection audit snapshot was not saved')
      }
    }
    const manifestOut = path.join(opts.outDir, `roundup-${opts.mode}.json`)
    writeFileSync(
      manifestOut,
      JSON.stringify({ mode: opts.mode, windowLabel, count: selected.length, pngPath, publishResult, captions }, null, 2),
    )
    console.log(
      `[silbo-media-bot] ${opts.mode} roundup ready: ${selected.length} fixtures -> ${pngPath} (${publishResult.postType})`,
    )
    return { mode: opts.mode, count: selected.length, pngPath, captions, publishResult }
  }

  // Event-driven announcements + due retries
  const rawItems = await fetchRecentAnnouncementItems(supabase, opts.lookbackHours)
  const { accepted, rejected } = evaluateCandidates(rawItems, ledger)
  const dueRetries = ledger.dueRetries().map((r) => r.candidate)
  const pending = new Set(ledger.state.retryQueue.map(r => r.fingerprint))
  const queue = [...new Map([...dueRetries, ...accepted.filter(c => !pending.has(c.fingerprint))].map(c => [c.fingerprint, c])).values()].slice(0, opts.limit)

  const outputs = []
  for (const candidate of queue) {
    const captions = buildAnnouncementCaptions(candidate)
    const targets = resolvePublishingTargets(captions, publisher)
    const gate = targets.map(target => ledger.canPublish(candidate.event.sportKey, { platform: target.platform, estimatedCostUsd: 0 })).find(result => !result.allowed) ?? { allowed: true }
    if (ledger.hasFingerprint(candidate.fingerprint) && !durableDelivery) continue
    if (!gate.allowed && opts.publishMode !== 'dry-run' && !durableDelivery) {
      console.log(`[silbo-media-bot] skipped "${candidate.event.title}" (${gate.reason})`)
      continue
    }

    const slug = String(candidate.event.title)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 42)
    const pngPath = path.join(opts.outDir, `announce-${slug}-${opts.format}.png`)
    const rendered = await renderAnnouncementCard(candidate, {
      format: opts.format,
      rootDir: root,
      outputPath: pngPath,
    })

    try {
      const publishResult = await publisher.publishMultiPlatform({
        targets,
        pngBuffer: rendered.buffer,
        images: rendered.pages,
        deliveryKey: candidate.fingerprint,
        filename: path.basename(pngPath),
        altText: captions.altText,
      })
      if (!publishResult.dryRun) {
        ledger.clearRetry(candidate.fingerprint)
        ledger.recordPublished(candidate, publishResult)
        ledger.save() // Persist each success, even if a later post fails.
      }
      outputs.push({
        fingerprint: candidate.fingerprint,
        kind: candidate.kind,
        score: candidate.score,
        confidence: candidate.confidence,
        title: candidate.event.title,
        pngPath,
        captions,
        publishResult,
      })
    } catch (err) {
      if ((err instanceof PostizError || err instanceof BufferError) && err.retryable) {
        ledger.enqueueRetry(candidate, err.message)
        ledger.save()
      } else {
        if (opts.publishMode !== 'dry-run') {
          // A timeout/failed response may follow a successful remote create. Quarantine
          // rather than automatically reposting it during the next lookback scan.
          ledger.state.fingerprints[candidate.fingerprint] = { status: 'needs_review', recordedAt: new Date().toISOString() }
          ledger.save()
        }
        throw err
      }
    }
  }

  ledger.save()
  const summaryFile = path.join(opts.outDir, 'events-summary.json')
  writeFileSync(
    summaryFile,
    JSON.stringify({ evaluated: rawItems.length, accepted: accepted.length, rejected: rejected.length, rendered: outputs }, null, 2),
  )
  console.log(
    `[silbo-media-bot] evaluated ${rawItems.length} changes -> ${accepted.length} newsworthy (${rejected.length} filtered), rendered ${outputs.length} announcements (${opts.publishMode}).`,
  )
  return { evaluated: rawItems.length, accepted: accepted.length, rejected: rejected.length, outputs }
}

export async function runMediaBot(argv = process.argv.slice(2)) {
  const opts = parseArgs(argv)
  const lock = `${opts.stateFile}.lock`
  mkdirSync(path.dirname(lock), { recursive: true })
  let fd
  try {
    fd = openSync(lock, 'wx')
  } catch (error) {
    if (error.code === 'EEXIST') throw new Error('Another media run holds the ledger lock. Check the process before removing a stale lock.')
    throw error
  }
  try {
    return await runUnlocked(argv)
  } finally {
    closeSync(fd)
    unlinkSync(lock)
  }
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isDirectRun) {
  if (process.argv.length === 3 && process.argv[2] === '--prepare-daily-input') await prepareDailyRoundupInput()
  else await runMediaBot()
}
