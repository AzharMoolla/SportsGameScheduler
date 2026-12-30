import { createClient } from 'npm:@supabase/supabase-js@2'
import { authorizeMaintenance } from '../_shared/maintenance-auth.ts'
import { normalizeText, payloadHash } from '../_shared/provider-reconcile.ts'
import { parseWorldAthleticsCalendar } from './calendar.ts'

const PROVIDER_KEY = 'world_athletics_calendar'
const SPORT_KEY = 'athletics'
const PROVIDER_LEAGUE_ID = 'global-calendar'
const BASE_URL = Deno.env.get('WORLD_ATHLETICS_CALENDAR_URL') ?? 'https://www.worldathletics.org/en/competitions/calendar-results'
const DEFAULT_LIMIT = Number(Deno.env.get('WORLD_ATHLETICS_DRY_RUN_LIMIT') ?? 50)
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

Deno.serve(async req => {
  const rejected = await authorizeMaintenance(req, serviceKey)
  if (rejected) return rejected
  const rawBody = await req.text()
  let body
  try {
    body = rawBody.trim() ? JSON.parse(rawBody) : {}
  } catch {
    return Response.json({ ok: false, error: 'invalid_request' }, { status: 400 })
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return Response.json({ ok: false, error: 'invalid_request' }, { status: 400 })
  }
  const requestedLimit = Number(body.limit ?? DEFAULT_LIMIT)
  if (!Number.isSafeInteger(requestedLimit) || requestedLimit < 1) {
    return Response.json({ ok: false, error: 'invalid_limit' }, { status: 400 })
  }
  const limit = Math.min(requestedLimit, 50)
  const preview = body.preview === true
  const db = createClient(Deno.env.get('SUPABASE_URL')!, serviceKey!)
  let runId: string | undefined
  try {
    if (!preview) {
      const { data, error } = await db.from('provider_sync_runs')
        .insert({ provider_key: PROVIDER_KEY, sport_key: SPORT_KEY, status: 'running' })
        .select('id').single()
      if (error) throw error
      runId = data.id
    }
    const response = await fetch(BASE_URL, {
      headers: { 'user-agent': 'SilboSportsBridgeAdapter/0.2 (+https://silbosports.com)' },
      signal: AbortSignal.timeout(15_000),
    })
    if (!response.ok) throw new Error(`World Athletics calendar HTTP ${response.status}`)
    const html = await response.text()
    if (html.length > 2_000_000) throw new Error('World Athletics calendar exceeded the expected page size')
    const { totalAdvertised, competitions } = parseWorldAthleticsCalendar(html)
    const rows = competitions.slice(0, limit)
    if (preview) {
      return Response.json({ ok: true, dryRun: true, preview, fetched: rows.length, changed: 0, totalAdvertised,
        sample: rows.slice(0, 3).map(row => ({ id: row.externalId, date: row.startDate, countryCode: row.countryCode })) })
    }

    const checkedAt = new Date().toISOString()
    const today = checkedAt.slice(0, 10)
    const staged = await Promise.all(rows.map(async row => {
      const status = row.endDate < today ? (row.hasResults ? 'finished' : 'unconfirmed') : 'scheduled'
      return {
        provider_key: PROVIDER_KEY,
        provider_league_id: PROVIDER_LEAGUE_ID,
        external_id: row.externalId,
        sport_key: SPORT_KEY,
        normalized_title: normalizeText(row.title),
        starts_at: `${row.startDate}T12:00:00.000Z`,
        status,
        source_confidence: 'official',
        match_confidence: 0,
        payload_hash: await payloadHash({ row, status }),
        raw_payload: row,
        metadata: {
          source: PROVIDER_KEY,
          dry_run: true,
          starts_at_precision: 'date',
          start_date: row.startDate,
          end_date: row.endDate,
          country_code: row.countryCode,
          source_url: `https://www.worldathletics.org/en/competitions/calendar-results/${row.externalId}`,
        },
        last_seen_at: checkedAt,
      }
    }))
    let changed = 0
    if (staged.length) {
      const { data, error } = await db.from('provider_event_sources').select('external_id,payload_hash')
        .eq('provider_key', PROVIDER_KEY).in('external_id', staged.map(row => row.external_id))
      if (error) throw error
      const hashes = new Map(data.map(row => [row.external_id, row.payload_hash]))
      const changedRows = staged.filter(row => hashes.get(row.external_id) !== row.payload_hash)
      if (changedRows.length) {
        const { error: stageError } = await db.from('provider_event_sources')
          .upsert(changedRows, { onConflict: 'provider_key,external_id' })
        if (stageError) throw stageError
        changed = changedRows.length
      }
    }
    const { error: targetError } = await db.from('provider_targets').update({
      events_synced_at: checkedAt,
      last_status: `dry_run_sources:${changed}:advertised:${totalAdvertised}`,
      last_error: null,
    }).eq('provider_key', PROVIDER_KEY).eq('provider_league_id', PROVIDER_LEAGUE_ID)
    if (targetError) throw targetError
    const { error: runError } = await db.from('provider_sync_runs').update({
      status: 'success', fetched_count: rows.length, changed_count: changed, finished_at: checkedAt,
    }).eq('id', runId!)
    if (runError) throw runError
    return Response.json({ ok: true, dryRun: true, fetched: rows.length, changed, totalAdvertised })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'World Athletics calendar refresh failed'
    if (runId) {
      await db.from('provider_sync_runs')
        .update({ status: 'failed', error: message, finished_at: new Date().toISOString() }).eq('id', runId)
    }
    return Response.json({ ok: false, error: message }, { status: 502 })
  }
})
