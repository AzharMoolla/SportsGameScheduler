// Allowlisted public ICS/webcal ingestion (MP4 4.4).
// Fetches source_targets, parses VEVENTs, hashes payloads, and upserts canonical events.

import { createClient } from 'npm:@supabase/supabase-js@2'
import { authorizeMaintenance } from '../_shared/maintenance-auth.ts'
import { refreshIntervalMs } from '../_shared/refresh-policy.ts'
import { currentIcsIds, externalIcsId, hashIcsEvent, hashIcsSchedule, parseIcsFeed, type IcsFeedEvent } from '../_shared/ics-feed.ts'

const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

type SourceTarget = {
  id: string
  target_key: string
  source_type: 'ics' | 'webcal'
  url: string
  sport_key: string
  league_id: string | null
  expected_name: string
  source_confidence: 'official' | 'provider' | 'cached' | 'manual' | 'placeholder'
  dry_run: boolean
  cadence_minutes: number
  payload_hash: string | null
  last_checked_at: string | null
  events_synced_at: string | null
  next_due_at: string | null
  failure_count: number
  priority: number
}

type ExistingEvent = {
  external_id: string
  id: string
  title: string
  status: string
  starts_at: string | null
  starts_at_tbd: boolean
  version: number
  payload_hash: string | null
}

function due(target: SourceTarget, now: number) {
  // The cron runs once a day, so anything due within the hour goes now rather than a day late.
  if (target.next_due_at) return Date.parse(target.next_due_at) <= now + 3600_000
  if (!target.last_checked_at) return true
  // Daily cron starts can differ by seconds; allow a small early window so
  // a due official feed does not lose its slot to dry-run targets.
  const grace = target.cadence_minutes >= 1440 ? 2 * 60_000 : 0
  return now - new Date(target.last_checked_at).getTime() >= target.cadence_minutes * 60_000 - grace
}

function fetchUrl(url: string) {
  return url.replace(/^webcal:\/\//i, 'https://')
}

function kindForSport(sportKey: string) {
  if (sportKey === 'motorsport' || sportKey === 'cycling') return 'race'
  if (sportKey === 'combat_sports') return 'fight_card'
  return 'match'
}

async function ensureVenueId(location: string | null) {
  if (!location) return null
  const name = location.slice(0, 240)
  const { data: existing, error: lookupError } = await supabase.from('venues').select('id').eq('name', name).maybeSingle()
  if (lookupError) throw lookupError
  if (existing) return existing.id
  const { error: insertError } = await supabase.from('venues').upsert({ name }, { onConflict: 'name', ignoreDuplicates: true })
  if (insertError) throw insertError
  const { data, error } = await supabase.from('venues').select('id').eq('name', name).maybeSingle()
  if (error) throw error
  return data?.id ?? null
}

// The events table vocabulary is scheduled/live/finished/cancelled/postponed. ICS TENTATIVE has
// no equivalent — store it as scheduled (the raw status survives in metadata.raw).
function eventStatusFromIcs(status: IcsFeedEvent['status']) {
  return status === 'tentative' ? 'scheduled' : status
}

async function readExistingEvents(externalIds: string[]): Promise<ExistingEvent[]> {
  const { data, error } = await supabase.rpc('lookup_ics_event_observations', { external_ids: externalIds })
  if (error) throw error
  return (data ?? []) as ExistingEvent[]
}

async function upsertIcsEvent(target: SourceTarget, sportId: string, event: IcsFeedEvent, existing: ExistingEvent | undefined) {
  if (!event.startsAt) return { skipped: true, changed: false }

  const providerKey = 'ics_feed'
  const externalId = externalIcsId(target.target_key, event.uid)
  const eventHash = await hashIcsEvent(event)

  const checkedAt = new Date().toISOString()
  const metadata = {
    source: providerKey,
    source_target_id: target.id,
    raw_uid: event.uid,
    sequence: event.sequence,
    all_day: event.allDay,
    starts_at_precision: event.allDay ? 'date' : 'exact',
    ends_at: event.endsAt,
    timezone: event.timezone,
    description: event.description,
    url: event.url,
  }

  if (existing) {
    if (existing.payload_hash === eventHash && existing.starts_at_tbd === event.allDay) {
      const { error } = await supabase.from('events').update({ last_checked_at: checkedAt }).eq('id', existing.id)
      if (error) throw error
      return { skipped: false, changed: false }
    }

    const nextStatus = eventStatusFromIcs(event.status)
    const visibleChange =
      existing.title !== event.summary || existing.status !== nextStatus || existing.starts_at !== event.startsAt || existing.starts_at_tbd !== event.allDay
    const updatePayload: Record<string, unknown> = {
      title: event.summary,
      status: nextStatus,
      starts_at: event.startsAt,
      starts_at_tbd: event.allDay,
      venue_id: await ensureVenueId(event.location),
      metadata,
      payload_hash: eventHash,
      last_checked_at: checkedAt,
      source_confidence: target.source_confidence,
      version: visibleChange ? existing.version + 1 : existing.version,
    }
    if (visibleChange) updatePayload.updated_at = checkedAt

    const update = supabase.from('events').update(updatePayload).eq('id', existing.id).eq('version', existing.version)
    const guarded = existing.payload_hash === null ? update.is('payload_hash', null) : update.eq('payload_hash', existing.payload_hash)
    const { data: updated, error } = await guarded.select('id').maybeSingle()
    if (error) throw error
    if (!updated) throw new Error('Calendar event changed during refresh; retry the source')

    if (existing.starts_at !== event.startsAt || existing.status !== nextStatus) {
      await supabase.from('event_status_history').insert({
        event_id: existing.id,
        old_status: existing.status,
        new_status: nextStatus,
        old_starts_at: existing.starts_at,
        new_starts_at: event.startsAt,
        source: providerKey,
      })
    }

    await supabase.from('event_external_ids').upsert(
      {
        event_id: existing.id,
        source_target_id: target.id,
        provider_key: providerKey,
        external_id: externalId,
        raw_uid: event.uid,
      },
      { onConflict: 'provider_key,external_id' },
    )
    return { skipped: false, changed: visibleChange }
  }

  // Never create brand-new rows for long-past events: cleanup_past_events prunes at 90 days, and
  // re-inserting what it deleted (with a fresh id) breaks permalinks and churns the DB nightly.
  if (new Date(event.startsAt).getTime() < Date.now() - 30 * 24 * 3600_000) {
    return { skipped: true, changed: false }
  }

  const { data: inserted, error } = await supabase
    .from('events')
    .insert({
      sport_id: sportId,
      league_id: target.league_id,
      venue_id: await ensureVenueId(event.location),
      provider_key: providerKey,
      provider_event_id: externalId,
      kind: kindForSport(target.sport_key),
      status: eventStatusFromIcs(event.status),
      title: event.summary,
      starts_at: event.startsAt,
      starts_at_tbd: event.allDay,
      visibility: 'public',
      metadata,
      payload_hash: eventHash,
      last_checked_at: checkedAt,
      source_confidence: target.source_confidence,
    })
    .select('id')
    .single()
  if (error) throw error

  await supabase.from('event_external_ids').insert({
    event_id: inserted.id,
    source_target_id: target.id,
    provider_key: providerKey,
    external_id: externalId,
    raw_uid: event.uid,
  })

  return { skipped: false, changed: true }
}

async function updateTarget(id: string, values: Record<string, unknown>) {
  const { error } = await supabase.from('source_targets').update(values).eq('id', id)
  if (error) throw new Error(error.message)
}

Deno.serve(async (req) => {
  const rejected = await authorizeMaintenance(req, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'))
  if (rejected) return rejected
  const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {}
  const targetId = typeof body.targetId === 'string' ? body.targetId : null
  const dryRunOverride = body.dryRun === true
  const limit = Math.min(Math.max(Number(body.limit ?? 3), 1), 10)
  const now = Date.now()

  // Fetch a wide candidate window and apply the per-target cadence AFTER, then cap at `limit`.
  // Limiting before the due-filter starved lower-priority targets: if the top N by priority
  // weren't due yet, nothing ran even when others were overdue.
  let query = supabase
    .from('source_targets')
    .select('id, target_key, source_type, url, sport_key, league_id, expected_name, source_confidence, dry_run, cadence_minutes, payload_hash, last_checked_at, events_synced_at, next_due_at, failure_count, priority')
    .eq('is_active', true)
    // HTML, PDF and manual sources can be registered but have no reader yet.
    .in('source_type', ['ics', 'webcal'])
    .order('next_due_at', { ascending: true, nullsFirst: true })
    .order('priority', { ascending: true })
    .limit(50)
  if (targetId) query = query.eq('id', targetId)
  // Trial sources are checked separately and never take a slot from published ones.
  else query = query.eq('dry_run', dryRunOverride)

  const { data: rows, error: targetError } = await query
  if (targetError) return Response.json({ ok: false, error: targetError.message }, { status: 500 })

  const targets = ((rows ?? []) as SourceTarget[])
    .filter((target) => targetId || due(target, now))
    .slice(0, limit)
  const results = []

  for (const target of targets) {
    const previewOnly = dryRunOverride && !target.dry_run
    const checkedAt = new Date().toISOString()
    const nextDue = (events: IcsFeedEvent[], failures = 0) => {
      const next = events.map(event => event.startsAt).filter((at): at is string => at !== null && at > checkedAt).sort()[0]
      const wait = refreshIntervalMs({ format: target.source_type, nextEventAt: next, priority: target.priority, failures })
      return { failure_count: failures, next_due_at: new Date(Date.now() + (failures ? wait : Math.max(wait, target.cadence_minutes * 60_000))).toISOString() }
    }
    try {
      const response = await fetch(fetchUrl(target.url), {
        headers: { accept: 'text/calendar, text/plain;q=0.9, */*;q=0.5' },
        signal: AbortSignal.timeout(25000),
      })
      if (!response.ok) throw new Error(`fetch ${response.status}`)
      const parsed = parseIcsFeed(await response.text())
      if (!parsed.events.length) throw new Error('Empty or unrecognized calendar; existing schedule retained')
      if (!target.dry_run && !dryRunOverride) {
        if (parsed.events.some(event => !event.allDay && event.timezone !== 'UTC')) {
          throw new Error('Floating or TZID calendar times require timezone review before activation')
        }
        const ids = new Set(parsed.events.map(event => externalIcsId(target.target_key, event.uid)))
        if (ids.size !== parsed.events.length) throw new Error('Repeated calendar identities require review before publishing')
      }
      const feedHash = await hashIcsSchedule(parsed.events)

      if (target.payload_hash === feedHash && target.events_synced_at && !target.dry_run && !dryRunOverride) {
        const ids = currentIcsIds(target.target_key, parsed.events, checkedAt)
        for (let i = 0; i < ids.length; i += 50) {
          const { error } = await supabase.from('events').update({ last_checked_at: checkedAt })
            .eq('provider_key', 'ics_feed').contains('metadata', { source_target_id: target.id })
            .in('provider_event_id', ids.slice(i, i + 50))
          if (error) throw error
        }
        await updateTarget(target.id, { last_checked_at: checkedAt, last_status: `unchanged:${parsed.events.length}`, last_error: null, ...nextDue(parsed.events) })
        results.push({ targetKey: target.target_key, status: 'unchanged', events: parsed.events.length })
        continue
      }

      if (target.dry_run || dryRunOverride) {
        if (!previewOnly) {
          await updateTarget(target.id, {
            payload_hash: feedHash,
            last_checked_at: checkedAt,
            ...(target.payload_hash === feedHash ? {} : { last_changed_at: checkedAt }),
            last_status: `dry_run:${parsed.events.length}`,
            last_error: null,
            ...nextDue(parsed.events),
          })
        }
        results.push({ targetKey: target.target_key, status: 'dry_run', events: parsed.events.length, title: parsed.title })
        continue
      }

      const { data: sport } = await supabase.from('sports').select('id').eq('key', target.sport_key).single()
      if (!sport) throw new Error(`unknown sport ${target.sport_key}`)

      let changed = 0
      let skipped = 0
      for (let i = 0; i < parsed.events.length; i += 100) {
        const batch = parsed.events.slice(i, i + 100)
        const ids = batch.map(event => externalIcsId(target.target_key, event.uid))
        const existing = new Map((await readExistingEvents(ids)).map(row => [row.external_id, row]))
        const visited = new Set<string>()
        for (const [index, event] of batch.entries()) {
          const externalId = ids[index]
          let prior = existing.get(externalId)
          // Imported aliases can share a fixture. Refresh its observation after the earlier write.
          if (prior && visited.has(prior.id)) [prior] = await readExistingEvents([externalId])
          if (prior) visited.add(prior.id)
          const result = await upsertIcsEvent(target, sport.id, event, prior)
          if (result.skipped) skipped += 1
          if (result.changed) changed += 1
        }
      }

      await updateTarget(target.id, {
        payload_hash: feedHash,
        last_checked_at: checkedAt,
        ...(changed ? { last_changed_at: checkedAt } : {}),
        events_synced_at: checkedAt,
        last_status: `synced:${parsed.events.length}:changed:${changed}:skipped:${skipped}`,
        last_error: null,
        ...nextDue(parsed.events),
      })

      results.push({ targetKey: target.target_key, status: 'synced', events: parsed.events.length, changed, skipped })
    } catch (error) {
      let message = String(error)
      try {
        if (!previewOnly) {
          await updateTarget(target.id, { last_checked_at: checkedAt, last_status: 'error', last_error: message, ...nextDue([], target.failure_count + 1) })
        }
      } catch {
        message += ' (could not save retry state)'
      }
      results.push({ targetKey: target.target_key, status: 'error', error: message })
    }
  }

  const ok = results.every(result => result.status !== 'error')
  return Response.json({ ok, processed: results.length, results }, { status: ok ? 200 : 502 })
})
