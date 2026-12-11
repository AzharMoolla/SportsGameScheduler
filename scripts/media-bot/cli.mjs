import { createClient } from '@supabase/supabase-js'
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { buildAnnouncementCaptions, buildRoundupCaptions } from './captions.mjs'
import { BotLedger, evaluateCandidates } from './detector.mjs'
import { renderAnnouncementCard, renderRoundupCard } from './graphics.mjs'
import { PostizClient, PostizError } from './postiz-client.mjs'
import { formatRoundupWindowLabel, selectRoundupEvents } from './roundups.mjs'

// Standalone CLI for Silbo Sports Automated Media Bot.
// Operates completely deterministically with zero LLM inference tokens and runs via OS cron,
// Task Scheduler, or GitHub Actions independent of Antigravity.

const root = process.cwd()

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
    stateFile: path.join(root, '.cache', 'media-bot', 'ledger.json'),
  }
  for (const arg of argv) {
    if (arg === '--dry-run') opts.publishMode = 'dry-run'
    else if (arg.startsWith('--mode=')) opts.mode = arg.split('=')[1]
    else if (arg.startsWith('--format=')) opts.format = arg.split('=')[1]
    else if (arg.startsWith('--publish=')) opts.publishMode = arg.split('=')[1]
    else if (arg.startsWith('--limit=')) opts.limit = Math.max(1, Number(arg.split('=')[1]) || 3)
    else if (arg.startsWith('--lookback-hours=')) opts.lookbackHours = Math.max(1, Number(arg.split('=')[1]) || 24)
    else if (arg.startsWith('--out-dir=')) opts.outDir = path.resolve(root, arg.split('=')[1])
  }
  return opts
}

function resolvePostizTargets(captions) {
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
    const { data } = await supabase
      .from('event_competitors')
      .select('event_id, role, competitors(id, name, country, kind, logo_url)')
      .in('event_id', slice)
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
  return {
    id: row.id,
    title: row.title,
    startsAt: row.starts_at,
    startsAtTbd: Boolean(row.starts_at_tbd),
    startsAtPrecision: meta.starts_at_precision ?? 'exact',
    certainty: meta.certainty ?? 'confirmed',
    status: row.status ?? 'scheduled',
    providerKey: row.provider_key ?? null,
    leagueId: row.league_id ?? null,
    leagueName: row.leagues?.name ?? '',
    sportKey: row.sports?.key ?? null,
    venue: row.venues?.name ?? null,
    globalImportance: spot?.global_importance ?? null,
    spotlightConfidence: spot?.provider_confidence ?? null,
  }
}

async function fetchRecentAnnouncementItems(supabase, lookbackHours) {
  const sinceIso = new Date(Date.now() - lookbackHours * 3600_000).toISOString()
  const nowIso = new Date().toISOString()

  const [{ data: changes }, { data: spotlights }] = await Promise.all([
    supabase
      .from('event_change_log')
      .select('id, event_id, change_type, significance, old_value, new_value, source, created_at')
      .eq('significance', 'notify')
      .gte('created_at', sinceIso)
      .order('created_at', { ascending: false })
      .limit(400),
    supabase
      .from('spotlight_events')
      .select('event_id, global_importance, provider_confidence')
      .eq('is_active', true)
      .gte('starts_at', nowIso)
      .limit(200),
  ])

  const spotlightByEventId = new Map()
  for (const s of spotlights ?? []) {
    if (s.event_id) spotlightByEventId.set(s.event_id, s)
  }

  const changeRows = changes ?? []
  const eventIds = [...new Set(changeRows.map((c) => c.event_id).filter(Boolean))]

  // Fallback when change log has no recent rows in window: scan newly updated upcoming marquee events
  const EVENT_SELECT =
    'id, title, starts_at, starts_at_tbd, status, kind, metadata, provider_key, league_id, updated_at, leagues(name), sports(key), venues(name)'
  let eventsData = []
  if (eventIds.length > 0) {
    for (let i = 0; i < eventIds.length; i += 150) {
      const { data, error } = await supabase
        .from('events')
        .select(EVENT_SELECT)
        .in('id', eventIds.slice(i, i + 150))
        .eq('visibility', 'public')
        .gte('starts_at', nowIso)
      if (error) throw new Error(`events select failed: ${error.message}`)
      eventsData.push(...(data ?? []))
    }
  } else {
    const { data, error } = await supabase
      .from('events')
      .select(EVENT_SELECT)
      .eq('visibility', 'public')
      .neq('status', 'finished')
      .gte('starts_at', nowIso)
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

async function fetchWindowEvents(supabase, horizonDays) {
  const now = new Date()
  const end = new Date(now.getTime() + horizonDays * 86_400_000)
  const EVENT_SELECT =
    'id, title, starts_at, starts_at_tbd, status, kind, metadata, provider_key, league_id, updated_at, leagues(name), sports!inner(key), venues(name)'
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

  const [perSportResponses, { data: spotlights }] = await Promise.all([
    Promise.all(
      prioritySports.map((sportKey) =>
        supabase
          .from('events')
          .select(EVENT_SELECT)
          .eq('sports.key', sportKey)
          .eq('visibility', 'public')
          .eq('status', 'scheduled')
          .gte('starts_at', now.toISOString())
          .lte('starts_at', end.toISOString())
          .order('starts_at', { ascending: true })
          .limit(120),
      ),
    ),
    supabase
      .from('spotlight_events')
      .select('event_id, global_importance, provider_confidence')
      .eq('is_active', true)
      .gte('starts_at', now.toISOString())
      .limit(200),
  ])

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

export async function runMediaBot(argv = process.argv.slice(2)) {
  const opts = parseArgs(argv)
  const { url, key } = loadPublicSupabaseConfig()
  if (!url || !key) {
    throw new Error('Missing SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY.')
  }

  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const ledger = new BotLedger(opts.stateFile)
  const postiz = new PostizClient({ publishMode: opts.publishMode })
  mkdirSync(opts.outDir, { recursive: true })

  if (['daily', 'weekly', 'monthly'].includes(opts.mode)) {
    const horizonMap = { daily: 1, weekly: 7, monthly: 31 }
    const rawEvents = await fetchWindowEvents(supabase, horizonMap[opts.mode])
    const selected = selectRoundupEvents(rawEvents, opts.mode)
    const windowLabel = formatRoundupWindowLabel(opts.mode)
    const captions = buildRoundupCaptions(opts.mode, selected, windowLabel)
    const cardFormat = opts.mode === 'daily' && opts.format === 'landscape' ? 'landscape' : opts.format
    const pngPath = path.join(opts.outDir, `roundup-${opts.mode}-${cardFormat}.png`)
    const rendered = await renderRoundupCard(
      { period: opts.mode, windowLabel, events: selected },
      { format: cardFormat, rootDir: root, outputPath: pngPath },
    )
    const targets = resolvePostizTargets(captions)
    const publishResult = await postiz.publishMultiPlatform({
      targets,
      pngBuffer: rendered.buffer,
      filename: path.basename(pngPath),
      altText: captions.altText,
      tags: ['silbo-roundup', opts.mode],
    })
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
  const queue = [...dueRetries, ...accepted].slice(0, opts.limit)

  const outputs = []
  for (const candidate of queue) {
    const gate = ledger.canPublish(candidate.event.sportKey, { platform: 'x', estimatedCostUsd: 0 })
    if (!gate.allowed && opts.publishMode !== 'dry-run') {
      console.log(`[silbo-media-bot] skipped "${candidate.event.title}" (${gate.reason})`)
      continue
    }

    const captions = buildAnnouncementCaptions(candidate)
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
      const targets = resolvePostizTargets(captions)
      const publishResult = await postiz.publishMultiPlatform({
        targets,
        pngBuffer: rendered.buffer,
        filename: path.basename(pngPath),
        altText: captions.altText,
        tags: ['silbo-announcement', candidate.kind],
      })
      ledger.clearRetry(candidate.fingerprint)
      if (!publishResult.dryRun) {
        ledger.recordPublished(candidate, publishResult)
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
      if (err instanceof PostizError && err.retryable) {
        ledger.enqueueRetry(candidate, err.message)
      } else {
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

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isDirectRun) {
  await runMediaBot()
}
