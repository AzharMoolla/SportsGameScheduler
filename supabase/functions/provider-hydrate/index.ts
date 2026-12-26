import { authorizeMaintenance } from '../_shared/maintenance-auth.ts'
import { preserveFinalResult } from '../_shared/result-state.ts'
import { mergeCombatEnrichment } from '../_shared/combat-enrichment.ts'
import { theSportsDbStartsAt } from '../_shared/thesportsdb-time.ts'
import { exactTeamFixture, identicalProviderOpponents, type TeamFixtureIdentity } from '../_shared/team-fixture-identity.ts'
import { expandLeagueIds } from '../_shared/league-identity.ts'
import { prioritizeObservations } from '../_shared/refresh-priority.ts'
import { followingSeason, futureSeasonRefreshMs, refreshIntervalMs } from '../_shared/refresh-policy.ts'
// Paced TheSportsDB hydrator (MP3 data-source work; plan Objective 4).
//
// Cron-driven, checkpointed, rate-limit-safe. Each invocation:
//   1. Loads active provider_targets that are due, most overdue first (see refresh-policy.ts).
//   2. For each, performs the next needed step (verify -> teams -> season events ->
//      next-events delta), spending a bounded API-call budget with fixed spacing.
//   3. Advances that target's cursor columns, sets its next_due_at from how soon its next event
//      is, and records a provider_sync_runs row.
//   4. On HTTP 429 it stops cleanly and resumes on the next tick — never hammers.
//
// Security: the key is read from the THESPORTSDB_API_KEY secret. It never reaches the client.
// Idempotency: every write upserts on provider IDs, so re-runs update, never duplicate.

import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2'

const API_KEY = Deno.env.get('THESPORTSDB_API_KEY') ?? ''
const safeError = (error: unknown) => API_KEY ? String(error).replaceAll(API_KEY, '[redacted]') : String(error)
const BASE = `https://www.thesportsdb.com/api/v1/json/${API_KEY}`

// Free-tier pacing: at most about 29 calls/minute, with a bounded call budget.
const CALL_BUDGET = Math.min(20, Math.max(1, Number(Deno.env.get('HYDRATE_CALL_BUDGET') ?? 20) || 20))
const CALL_SPACING_MS = Math.max(2100, Number(Deno.env.get('HYDRATE_SPACING_MS') ?? 2100) || 2100)

const TEAMS_TTL_MS = 7 * 24 * 3600_000
const EVENTS_TTL_MS = 24 * 3600_000
const NEXT_TTL_MS = Math.max(1, Number(Deno.env.get('HYDRATE_NEXT_TTL_HOURS') ?? 6)) * 3600_000
const VERIFY_TTL_MS = 30 * 24 * 3600_000

const SPORT_FROM_TSDB: Record<string, string> = {
  Soccer: 'soccer',
  Basketball: 'basketball',
  'Ice Hockey': 'hockey',
  'American Football': 'american_football',
  Motorsport: 'motorsport',
  Fighting: 'combat_sports',
  Tennis: 'tennis',
  Golf: 'golf',
  Athletics: 'athletics',
  Baseball: 'baseball',
  Cricket: 'cricket',
  Rugby: 'rugby',
  Volleyball: 'volleyball',
  Handball: 'handball',
  Cycling: 'cycling',
  Snooker: 'snooker',
  Darts: 'darts',
}

function kindForSport(sportKey: string): string {
  if (sportKey === 'motorsport') return 'race'
  if (sportKey === 'cycling') return 'race'
  if (sportKey === 'combat_sports') return 'fight_card'
  return 'match'
}

const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

class RateLimited extends Error {}
class BudgetSpent extends Error {}
// A target whose season pass hit the per-run row cap; its cursor rotates so it cannot pin the queue.
class PartialTarget extends BudgetSpent {}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

type Counters = { calls: number; leaguesVerified: number; teams: number; events: number; changed: number; linked: number; ambiguous: number }

function makeApi(counters: Counters) {
  return async function api(path: string): Promise<Record<string, unknown>> {
    if (counters.calls >= CALL_BUDGET) throw new BudgetSpent()
    await sleep(CALL_SPACING_MS)
    counters.calls += 1
    const res = await fetch(`${BASE}/${path}`, { signal: AbortSignal.timeout(15_000) })
    if (res.status === 429) throw new RateLimited()
    if (!res.ok) throw new Error(`TheSportsDB ${path} -> ${res.status}`)
    return (await res.json()) as Record<string, unknown>
  }
}

// ---- normalization -------------------------------------------------------

type RawEvent = Record<string, string | null>

type CompetitorSeed = { id: string; name: string; badge?: string | null; country?: string | null; kind?: 'team' | 'person' }

function normalizeStatus(raw: string | null | undefined): string {
  const s = (raw ?? '').toLowerCase()
  if (/finish|full time|\bft\b|\baet\b|ended|final/.test(s)) return 'finished'
  if (/postpon/.test(s)) return 'postponed'
  if (/cancel|abandon/.test(s)) return 'cancelled'
  if (/live|in play|1st|2nd|half|quarter|\bq[1-4]\b|\bht\b|\bin[1-9]\b|\bs[1-5]\b/.test(s)) return 'live'
  return 'scheduled'
}

function startsAtFor(ev: RawEvent, sportKey?: string): { iso: string | null; tbd: boolean } {
  return theSportsDbStartsAt(ev, sportKey)
}

async function payloadHash(value: unknown): Promise<string> {
  const data = new TextEncoder().encode(JSON.stringify(value))
  const hash = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(hash))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

// ---- per-step hydration --------------------------------------------------

type Ctx = { sportId: string; sportKey: string; leagueId: string; leagueName: string; targetId: string }

async function ensureSportId(sportKey: string): Promise<string> {
  const { data } = await supabase.from('sports').select('id').eq('key', sportKey).single()
  if (!data) throw new Error(`Unknown sport key ${sportKey}`)
  return data.id
}

async function verifyAndUpsertLeague(
  api: ReturnType<typeof makeApi>,
  target: Target,
  counters: Counters,
): Promise<Ctx | null> {
  const json = await api(`lookupleague.php?id=${target.provider_league_id}`)
  const league = (json.leagues as RawEvent[] | null)?.[0]
  if (!league) {
    await supabase
      .from('provider_targets')
      .update({ last_status: 'verify_failed', last_error: 'lookupleague returned no league', is_active: false })
      .eq('id', target.id)
    return null
  }
  const mappedSport = SPORT_FROM_TSDB[String(league.strSport)]
  if (mappedSport !== target.sport_key) {
    await supabase
      .from('provider_targets')
      .update({
        last_status: 'verify_failed',
        last_error: `sport mismatch: api='${league.strSport}' expected='${target.sport_key}'`,
        is_active: false,
      })
      .eq('id', target.id)
    return null
  }

  const sportId = await ensureSportId(target.sport_key)
  const leagueName = String(league.strLeague ?? target.expected_name)
  const { data: upserted, error } = await supabase
    .from('leagues')
    .upsert(
      {
        sport_id: sportId,
        provider_key: 'thesportsdb',
        provider_league_id: target.provider_league_id,
        name: leagueName,
        short_name: (league.strLeagueAlternate as string) ?? null,
        country: (league.strCountry as string) ?? null,
        logo_url: (league.strBadge as string) ?? (league.strLogo as string) ?? null,
        is_public: true,
      },
      { onConflict: 'provider_key,provider_league_id' },
    )
    .select('id')
    .single()
  if (error) throw error

  counters.leaguesVerified += 1
  await supabase
    .from('provider_targets')
    .update({ verified_at: new Date().toISOString(), last_status: 'verified', last_error: null })
    .eq('id', target.id)
  return { sportId, sportKey: target.sport_key, leagueId: upserted.id, leagueName, targetId: target.id }
}

async function loadCtx(target: Target): Promise<Ctx | null> {
  const { data: league } = await supabase
    .from('leagues')
    .select('id, sport_id, name')
    .eq('provider_key', 'thesportsdb')
    .eq('provider_league_id', target.provider_league_id)
    .maybeSingle()
  if (!league) return null
  return { sportId: league.sport_id, sportKey: target.sport_key, leagueId: league.id, leagueName: league.name, targetId: target.id }
}

async function ensureCompetitors(ctx: Ctx, rows: CompetitorSeed[]) {
  if (!rows.length) return new Map<string, string>()
  const enrichedNames = new Map<string, string>()
  if (ctx.sportKey === 'combat_sports') {
    const ids = rows.map(row => row.id)
    for (let i = 0; i < ids.length; i += 200) {
      const { data, error } = await supabase.from('competitors').select('provider_competitor_id,name,theme')
        .eq('provider_key','thesportsdb').in('provider_competitor_id',ids.slice(i,i+200))
      if (error) throw error
      for (const competitor of data ?? []) if (competitor.theme?.cito_fighter_id) enrichedNames.set(competitor.provider_competitor_id,competitor.name)
    }
  }
  const payload = rows.map((r) => ({
    sport_id: ctx.sportId,
    league_id: ctx.leagueId,
    kind: r.kind ?? (ctx.sportKey === 'combat_sports' ? 'person' : 'team'),
    name: enrichedNames.get(r.id) ?? r.name,
    logo_url: r.badge ?? null,
    country: r.country ?? null,
    provider_key: 'thesportsdb',
    provider_competitor_id: r.id,
  }))
  await supabase.from('competitors').upsert(payload, { onConflict: 'provider_key,provider_competitor_id' })
  const ids = rows.map((r) => r.id)
  const map = new Map<string, string>()
  for (let i = 0; i < ids.length; i += 200) {
    const { data } = await supabase
      .from('competitors')
      .select('id, provider_competitor_id')
      .eq('provider_key', 'thesportsdb')
      .in('provider_competitor_id', ids.slice(i, i + 200))
    for (const c of data ?? []) map.set(c.provider_competitor_id, c.id)
  }
  return map
}

function slug(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function cleanCombatName(value: string) {
  return value
    .replace(/^(?:ufc|pfl|oktagon|bellator|zuffa boxing|mvpw|boxing)\s*(?:fight night)?\s*\d*\s*/i, '')
    .replace(/\s+\d+$/g, '')
    .trim()
}

function inferCombatSeeds(ev: RawEvent): Array<CompetitorSeed & { corner: 'red' | 'blue' }> {
  const title = ev.strEvent ?? ''
  const match = title.match(/\b(.+?)\s+vs\.?\s+(.+)$/i)
  if (!match) return []
  const red = cleanCombatName(match[1])
  const blue = cleanCombatName(match[2])
  if (!red || !blue || red.length > 80 || blue.length > 80) return []
  return [
    { id: `title:${slug(red)}`, name: red, kind: 'person', corner: 'red' },
    { id: `title:${slug(blue)}`, name: blue, kind: 'person', corner: 'blue' },
  ]
}

async function ensureVenues(names: string[]): Promise<Map<string, string>> {
  const unique = [...new Set(names.filter(Boolean))]
  const map = new Map<string, string>()
  for (let i = 0; i < unique.length; i += 200) {
    const batch = unique.slice(i, i + 200)
    const { data, error } = await supabase.from('venues').select('id, name').in('name', batch)
    if (error) throw error
    for (const v of data ?? []) map.set(v.name, v.id)
    const missing = batch.filter(name => !map.has(name))
    if (!missing.length) continue
    const inserted = await supabase.from('venues').upsert(missing.map(name => ({ name })), {
      onConflict: 'name', ignoreDuplicates: true,
    }).select('id, name')
    if (inserted.error) throw inserted.error
    for (const v of inserted.data ?? []) map.set(v.name, v.id)
    const conflicts = missing.filter(name => !map.has(name))
    if (conflicts.length) {
      const raced = await supabase.from('venues').select('id, name').in('name', conflicts)
      if (raced.error) throw raced.error
      for (const v of raced.data ?? []) map.set(v.name, v.id)
    }
  }
  return map
}

async function upsertEvents(ctx: Ctx, raw: RawEvent[], counters: Counters, deadline = Infinity) {
  const teamSport = ['soccer','basketball','hockey','american_football'].includes(ctx.sportKey)
  if (teamSport) raw = raw.filter(event => !identicalProviderOpponents(event.idHomeTeam, event.idAwayTeam))
  if (!raw.length) return

  const teamRows = new Map<string, CompetitorSeed>()
  const inferredCombatByEvent = new Map<string, Array<CompetitorSeed & { corner: 'red' | 'blue' }>>()
  for (const ev of raw) {
    if (Date.now() > deadline) throw new BudgetSpent()
    if (ev.idHomeTeam && ev.strHomeTeam) teamRows.set(ev.idHomeTeam, { id: ev.idHomeTeam, name: ev.strHomeTeam })
    if (ev.idAwayTeam && ev.strAwayTeam) teamRows.set(ev.idAwayTeam, { id: ev.idAwayTeam, name: ev.strAwayTeam })
    if (ctx.sportKey === 'combat_sports' && ev.idEvent) {
      const seeds = inferCombatSeeds(ev)
      if (seeds.length === 2) {
        inferredCombatByEvent.set(ev.idEvent, seeds)
        for (const seed of seeds) teamRows.set(seed.id, seed)
      }
    }
  }
  const competitorMap = await ensureCompetitors(ctx, [...teamRows.values()])
  const venueMap = await ensureVenues(raw.map((ev) => ev.strVenue ?? '').filter(Boolean) as string[])

  const pids = raw.map((ev) => ev.idEvent!).filter(Boolean)
  const existing = new Map<
    string,
    { id: string; title: string; status: string; starts_at: string | null; last_checked_at: string | null; version: number; payload_hash: string | null; metadata: Record<string, unknown>; canonical_event_id: string | null; home_competitor_id: string | null; away_competitor_id: string | null }
  >()
  for (let i = 0; i < pids.length; i += 200) {
    const { data, error } = await supabase
      .from('events')
      .select('id, provider_event_id, title, status, starts_at, last_checked_at, version, payload_hash, metadata, canonical_event_id, home_competitor_id, away_competitor_id')
      .eq('provider_key', 'thesportsdb')
      .in('provider_event_id', pids.slice(i, i + 200))
    if (error) throw error
    for (const e of data ?? []) existing.set(e.provider_event_id, e)
  }

  const linkedIds = new Map<string, string>()
  for (let i = 0; i < pids.length; i += 200) {
    const { data, error } = await supabase.from('event_external_ids').select('external_id,event_id')
      .eq('provider_key', 'thesportsdb').in('external_id', pids.slice(i, i + 200))
    if (error) throw error
    for (const row of data ?? []) linkedIds.set(row.external_id, row.event_id)
  }
  const starts = teamSport ? [...new Set(raw.filter(ev => ev.idEvent && !existing.has(ev.idEvent) && !linkedIds.has(ev.idEvent))
    .map(ev => startsAtFor(ev, ctx.sportKey)).filter(time => time.iso && !time.tbd).map(time => time.iso!))] : []
  const candidates: TeamFixtureIdentity[] = []
  const relationName = (value: unknown): string => {
    const row = (Array.isArray(value) ? value[0] : value) as { name?: string } | null
    return row?.name ?? ''
  }
  for (let i = 0; i < starts.length; i += 100) {
    const { data, error } = await supabase.from('events')
      .select('id,title,starts_at,home:competitors!home_competitor_id(name),away:competitors!away_competitor_id(name)')
      .eq('sport_id', ctx.sportId).in('league_id', expandLeagueIds([ctx.leagueId]))
      .is('canonical_event_id', null).is('custom_league_id', null).eq('visibility', 'public')
      .in('starts_at', starts.slice(i, i + 100)).limit(1000)
    if (error) throw error
    if (data?.length === 1000) throw new Error('Exact fixture candidate window exceeded its row budget')
    for (const row of data ?? []) candidates.push({ ...row, home_name: relationName(row.home), away_name: relationName(row.away) })
  }
  const sourceLinks: Array<Record<string, unknown>> = []
  const sourceRows: Array<Record<string, unknown>> = []
  function recordLink(ev: RawEvent, eventId: string, title: string, startsAt: string | null) {
    const observedAt = new Date().toISOString()
    sourceLinks.push({ provider_key: 'thesportsdb', external_id: ev.idEvent, event_id: eventId,
      source_confidence: 'provider', match_confidence: 100, last_seen_at: observedAt, metadata: { identity: 'exact-known-team-fixture' } })
    sourceRows.push({ provider_key: 'thesportsdb', external_id: ev.idEvent, event_id: eventId, sport_key: ctx.sportKey,
      provider_league_id: ev.idLeague ?? null, normalized_title: title, starts_at: startsAt,
      raw_payload: ev, last_seen_at: observedAt, metadata: { identity: 'exact-known-team-fixture' } })
    counters.linked++
  }

  const kind = kindForSport(ctx.sportKey)
  const toInsert: Array<Record<string, unknown>> = []
  const inserts: Array<{ pid: string; home?: string; away?: string }> = []
  const unchangedIds: string[] = []

  async function replaceParticipants(eventId: string, home?: string, away?: string) {
    await supabase.from('event_competitors').delete().eq('event_id', eventId)
    const links: Array<Record<string, unknown>> = []
    if (home) links.push({ event_id: eventId, competitor_id: home, role: ctx.sportKey === 'combat_sports' ? 'participant' : 'home', position: 1 })
    if (away) links.push({ event_id: eventId, competitor_id: away, role: ctx.sportKey === 'combat_sports' ? 'participant' : 'away', position: 2 })
    if (links.length) await supabase.from('event_competitors').insert(links)
  }

  async function replaceTitleInferredBout(eventId: string, red?: string, blue?: string) {
    if (ctx.sportKey !== 'combat_sports' || !red || !blue) return
    await supabase
      .from('event_bouts')
      .delete()
      .eq('event_id', eventId)
      .contains('metadata', { source: 'title_inference' })
    await supabase.from('event_bouts').insert({
      event_id: eventId,
      red_corner_competitor_id: red,
      blue_corner_competitor_id: blue,
      bout_order: 1,
      status: 'scheduled',
      metadata: { source: 'title_inference', completeness: 'main_event_only' },
    })
  }

  let incomplete = false
  for (const ev of prioritizeObservations(raw, ev => startsAtFor(ev, ctx.sportKey).iso, ev => existing.get(ev.idEvent ?? '')?.last_checked_at ?? null)) {
    // Leave time to flush actual observations and source links before the hosted wall limit.
    // A partial target keeps its cursor so the next run replays it idempotently.
    if (Date.now() > deadline - 20_000 || counters.changed >= 80) { incomplete = true; break }
    if (!ev.idEvent) continue
    const { iso, tbd } = startsAtFor(ev, ctx.sportKey)
    const incomingStatus = normalizeStatus(ev.strStatus ?? ev.strPostponed)
    const title = ev.strEvent ?? `${ev.strHomeTeam ?? ''} vs ${ev.strAwayTeam ?? ''}`.trim()
    const prior = existing.get(ev.idEvent)
    // A reviewed alias observation must not reopen or rewrite the canonical event.
    const knownLink = prior?.canonical_event_id || (!prior ? linkedIds.get(ev.idEvent) : null)
    if (knownLink) { recordLink(ev, knownLink, title, iso); continue }
    // Settled archive: a result recorded more than 7 days ago is not rewritten on every season pass.
    // Hash-input changes made these rows consume the whole 80-row budget on 2026-12-15, starving
    // upcoming fixtures in leagues further down the queue.
    if (prior?.status === 'finished' && iso && Date.parse(iso) < Date.now() - 7 * 86400_000) continue
    if (!prior && teamSport && iso && !tbd) {
      const matches = exactTeamFixture(candidates, { title, startsAt: iso, home: ev.strHomeTeam ?? '', away: ev.strAwayTeam ?? '' })
      if (matches.length > 1) { counters.ambiguous++; continue }
      if (matches.length === 1) { recordLink(ev, matches[0].id, title, iso); continue }
    }
    const inferred = inferredCombatByEvent.get(ev.idEvent)
    const homeId = ev.idHomeTeam ? competitorMap.get(ev.idHomeTeam) : inferred?.[0] ? competitorMap.get(inferred[0].id) : undefined
    const awayId = ev.idAwayTeam ? competitorMap.get(ev.idAwayTeam) : inferred?.[1] ? competitorMap.get(inferred[1].id) : undefined
    const participantChanged = teamSport && prior && ((prior.home_competitor_id ?? null) !== (homeId ?? null) || (prior.away_competitor_id ?? null) !== (awayId ?? null))
    const validScore = (value: string | null | undefined) => value != null && /^\d+(?:\.\d+)?$/.test(String(value)) ? Number(value) : null
    const homeScore = validScore(ev.intHomeScore)
    const awayScore = validScore(ev.intAwayScore)
    const incomingMetadata = { round: ev.intRound ?? null, season: ev.strSeason ?? null, source: 'thesportsdb', starts_at_precision: tbd ? 'date' : 'exact',
      ...(incomingStatus === 'finished' || homeScore !== null || awayScore !== null ? { result: {
        home_score: homeScore, away_score: awayScore, home_team: ev.strHomeTeam ?? null, away_team: ev.strAwayTeam ?? null,
      } } : {}) }
    const { status, metadata } = preserveFinalResult(prior, incomingStatus, incomingMetadata)
    const checkedAt = new Date().toISOString()
    const hash = await payloadHash({
      title,
      status,
      starts_at: iso,
      starts_at_tbd: tbd,
      venue: ev.strVenue ?? null,
      home_provider_id: ev.idHomeTeam ?? null,
      away_provider_id: ev.idAwayTeam ?? null,
      metadata,
    })

    if (!prior) {
      // Never create brand-new rows for long-past events: cleanup_past_events prunes at 90 days,
      // and season feeds keep serving old fixtures — re-inserting them (with fresh ids) broke
      // permalinks and churned ~3.6k deletes+inserts every night.
      if (iso && new Date(iso).getTime() < Date.now() - 30 * 24 * 3600_000) continue
      const eventId = crypto.randomUUID()
      toInsert.push({
        id: eventId,
        sport_id: ctx.sportId,
        league_id: ctx.leagueId,
        venue_id: ev.strVenue ? venueMap.get(ev.strVenue) ?? null : null,
        provider_key: 'thesportsdb',
        provider_event_id: ev.idEvent,
        kind,
        status,
        title,
        short_title: (ev.strEventAlternate as string) ?? null,
        starts_at: iso,
        starts_at_tbd: tbd,
        visibility: 'public',
        home_competitor_id: homeId ?? null,
        away_competitor_id: awayId ?? null,
        metadata,
        payload_hash: hash,
        last_checked_at: checkedAt,
        source_confidence: 'provider',
      })
      inserts.push({ pid: ev.idEvent, home: homeId, away: awayId })
      if (teamSport && iso && !tbd) candidates.push({ id: eventId, title, starts_at: iso, home_name: ev.strHomeTeam ?? '', away_name: ev.strAwayTeam ?? '' })
      counters.events += 1
    } else {
      const clearOpponentHold = prior.metadata?.provider_hold === 'identical_opponents' && homeId && awayId && homeId !== awayId
      if (prior.payload_hash === hash && !participantChanged && !clearOpponentHold) {
        // Preserve unchanged participation/bouts and update freshness in bulk.
        // Full-season refreshes must fit the hosted function's wall-clock limit.
        unchangedIds.push(prior.id)
        continue
      }
      // An event-title feed must not erase the reviewed bout roster from a second provider.
      const enrichment = mergeCombatEnrichment(ctx.sportKey === 'combat_sports', prior.metadata ?? {}, metadata, prior.starts_at, iso)
      const enrichedCard = enrichment.enriched
      const effectiveStart = enrichment.startsAt
      const mergedMetadata = enrichment.metadata
      const visibleChange = prior.title !== title || prior.status !== status || prior.starts_at !== iso || prior.payload_hash !== hash || participantChanged || clearOpponentHold
      if (!visibleChange) {
        await supabase
          .from('events')
          .update({
            payload_hash: hash,
            last_checked_at: checkedAt,
            metadata: mergedMetadata,
            ...(teamSport && !enrichedCard ? { home_competitor_id: homeId ?? null, away_competitor_id: awayId ?? null } : {}),
            venue_id: ev.strVenue ? venueMap.get(ev.strVenue) ?? null : null,
          })
          .eq('id', prior.id)
        if (!enrichedCard) {
          await replaceParticipants(prior.id, homeId, awayId)
          await replaceTitleInferredBout(prior.id, homeId, awayId)
        }
        continue
      }
      const timingChange = prior.starts_at !== effectiveStart || prior.status !== status
      await supabase
        .from('events')
        .update({
          title,
          status,
          starts_at: effectiveStart,
          starts_at_tbd: enrichedCard ? false : tbd,
          venue_id: ev.strVenue ? venueMap.get(ev.strVenue) ?? null : null,
          version: prior.version + 1,
          updated_at: checkedAt,
          last_checked_at: checkedAt,
          payload_hash: hash,
          source_confidence: 'provider',
          metadata: mergedMetadata,
          ...(clearOpponentHold ? { visibility: 'public' } : {}),
          ...(teamSport && !enrichedCard ? { home_competitor_id: homeId ?? null, away_competitor_id: awayId ?? null } : {}),
        })
        .eq('id', prior.id)
      if (timingChange) {
        await supabase.from('event_status_history').insert({
          event_id: prior.id,
          old_status: prior.status,
          new_status: status,
          old_starts_at: prior.starts_at,
          new_starts_at: effectiveStart,
          source: 'thesportsdb',
        })
      }
      if (!enrichedCard) {
        await replaceParticipants(prior.id, homeId, awayId)
        await replaceTitleInferredBout(prior.id, homeId, awayId)
      }
      counters.changed += 1
    }
  }

  for (let i = 0; i < unchangedIds.length; i += 200) {
    const { error } = await supabase.from('events').update({ last_checked_at: new Date().toISOString() }).in('id', unchangedIds.slice(i, i + 200))
    if (error) throw error
  }

  // Batch-insert new events, then their participation rows.
  for (let i = 0; i < toInsert.length; i += 250) {
    const chunk = toInsert.slice(i, i + 250)
    const { data, error } = await supabase.from('events').insert(chunk).select('id, provider_event_id')
    if (error) throw error
    const idByPid = new Map((data ?? []).map((e) => [e.provider_event_id, e.id]))
    const links: Array<Record<string, unknown>> = []
    for (const ins of inserts) {
      const eventId = idByPid.get(ins.pid)
      if (!eventId) continue
      const role = ctx.sportKey === 'combat_sports' ? 'participant' : null
      if (ins.home) links.push({ event_id: eventId, competitor_id: ins.home, role: role ?? 'home', position: 1 })
      if (ins.away) links.push({ event_id: eventId, competitor_id: ins.away, role: role ?? 'away', position: 2 })
    }
    for (let j = 0; j < links.length; j += 500) {
      await supabase.from('event_competitors').insert(links.slice(j, j + 500))
    }
    for (const ins of inserts) {
      const eventId = idByPid.get(ins.pid)
      if (eventId) await replaceTitleInferredBout(eventId, ins.home, ins.away)
    }
  }
  // Linked pending inserts now exist; source mappings can be committed without dangling IDs.
  for (let i = 0; i < sourceLinks.length; i += 200) {
    const { error } = await supabase.from('event_external_ids').upsert(sourceLinks.slice(i, i + 200), { onConflict: 'provider_key,external_id' })
    if (error) throw error
    const { error: sourceError } = await supabase.from('provider_event_sources').upsert(sourceRows.slice(i, i + 200), { onConflict: 'provider_key,external_id' })
    if (sourceError) throw sourceError
  }
  if (incomplete) throw new PartialTarget()
}

// ---- target / run types --------------------------------------------------

type Target = {
  id: string
  provider_league_id: string
  sport_key: string
  expected_name: string
  current_season: string | null
  verified_at: string | null
  teams_synced_at: string | null
  events_synced_at: string | null
  next_synced_at: string | null
  next_season: string | null
  priority: number
  failure_count: number
}

async function scheduleNext(target: Target, failures: number, extra: Record<string, unknown> = {}) {
  let nextEventAt: string | null = null
  if (!failures) {
    const { data, error } = await supabase.from('events').select('starts_at, leagues!inner(provider_key, provider_league_id)')
      .eq('leagues.provider_key', 'thesportsdb').eq('leagues.provider_league_id', target.provider_league_id)
      .eq('visibility', 'public').is('canonical_event_id', null).eq('status', 'scheduled').gt('starts_at', new Date().toISOString())
      .order('starts_at', { ascending: true }).limit(1)
    if (error) throw error
    nextEventAt = data?.[0]?.starts_at ?? null
  }
  const wait = refreshIntervalMs({ nextEventAt, priority: target.priority, failures })
  const { error } = await supabase.from('provider_targets')
    .update({ ...extra, failure_count: failures, next_due_at: new Date(Date.now() + wait).toISOString() }).eq('id', target.id)
  if (error) throw error
}

function stale(ts: string | null, ttl: number, now: number) {
  return !ts || now - new Date(ts).getTime() > ttl
}

Deno.serve(async (req) => {
  const rejected = await authorizeMaintenance(req, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'))
  if (rejected) return rejected

  if (!API_KEY) {
    return Response.json({ ok: false, error: 'THESPORTSDB_API_KEY not configured' }, { status: 500 })
  }

  const counters: Counters = { calls: 0, leaguesVerified: 0, teams: 0, events: 0, changed: 0, linked: 0, ambiguous: 0 }
  const api = makeApi(counters)
  const now = Date.now()
  const body = await req.json().catch(() => ({})) as { sportKey?: string; providerLeagueId?: string; future?: boolean }

  const { data: run } = await supabase
    .from('provider_sync_runs')
    .insert({ provider_key: 'thesportsdb', sport_key: 'multi', status: 'running' })
    .select('id')
    .single()

  let targetQuery = supabase
    .from('provider_targets')
    .select('id, provider_league_id, sport_key, expected_name, current_season, verified_at, teams_synced_at, events_synced_at, next_synced_at, next_season, priority, failure_count')
    .eq('provider_key', 'thesportsdb')
    .eq('is_active', true)
    .order(body.future ? 'next_season_due_at' : 'next_due_at', { ascending: true, nullsFirst: true })
    .order('priority', { ascending: true })
  if (body.sportKey) targetQuery = targetQuery.eq('sport_key', body.sportKey)
  if (body.providerLeagueId) targetQuery = targetQuery.eq('provider_league_id', body.providerLeagueId)
  if (body.future) targetQuery = targetQuery.not('next_season', 'is', null)
    .or(`next_season_due_at.is.null,next_season_due_at.lte.${new Date(now).toISOString()}`)
  // A named league or sport is a manual request and runs now; the schedule only takes what is due.
  if (!body.future && !body.sportKey && !body.providerLeagueId) targetQuery = targetQuery.or(`next_due_at.is.null,next_due_at.lte.${new Date(now).toISOString()}`)
  let stopped: 'budget' | 'rate_limited' | 'done' = 'done'

  try {
    const { data: targets, error: targetQueryError } = await targetQuery
    if (targetQueryError) throw targetQueryError
    for (const target of (targets ?? []) as Target[]) {
     try {
      if (Date.now() - now > 100_000) throw new BudgetSpent()
      // 1. Verify + upsert league.
      let ctx: Ctx | null
      if (stale(target.verified_at, VERIFY_TTL_MS, now)) {
        ctx = await verifyAndUpsertLeague(api, target, counters)
        if (!ctx) continue // verify failed; deactivated, move on
      } else {
        ctx = await loadCtx(target)
        if (!ctx) {
          ctx = await verifyAndUpsertLeague(api, target, counters)
          if (!ctx) continue
        }
      }

      // Published next-year calendars are independent of the current season cursor.
      if (body.future) {
        const json = await api(`eventsseason.php?id=${target.provider_league_id}&s=${encodeURIComponent(target.next_season!)}`)
        const events = (json.events as RawEvent[] | null) ?? []
        await upsertEvents(ctx, events, counters, now + 100_000)
        const checkedAt = new Date().toISOString()
        const nextEventAt = events.map(event => startsAtFor(event, ctx.sportKey).iso)
          .filter((start): start is string => Boolean(start && start > checkedAt)).sort()[0] ?? null
        const { error } = await supabase.from('provider_targets').update({
          next_season_synced_at: checkedAt,
          next_season_due_at: new Date(Date.parse(checkedAt) + futureSeasonRefreshMs(nextEventAt, target.priority, Date.parse(checkedAt))).toISOString(),
          last_status: `future_season:${target.next_season}:${events.length}`, last_error: null,
        }).eq('id', target.id)
        if (error) throw error
        continue
      }

      // 2. Teams + badges + stadiums. Current API uses search_all_teams.php?l={leagueName}
      // (the id-based lookup_all_teams.php 404s); we have the verified name from step 1.
      if (stale(target.teams_synced_at, TEAMS_TTL_MS, now)) {
        const json = await api(`search_all_teams.php?l=${encodeURIComponent(ctx.leagueName)}`)
        const teams = (json.teams as RawEvent[] | null) ?? []
        await ensureCompetitors(
          ctx,
          teams.filter((t) => t.idTeam && t.strTeam).map((t) => ({
            id: t.idTeam!,
            name: t.strTeam!,
            badge: t.strBadge,
            country: t.strCountry,
          })),
        )
        await ensureVenues(teams.map((t) => t.strStadium ?? '').filter(Boolean) as string[])
        counters.teams += teams.length
        await supabase
          .from('provider_targets')
          .update({ teams_synced_at: new Date().toISOString(), last_status: 'teams_synced' })
          .eq('id', target.id)
      }

      // 3. Full season events (the bulk; one API call per league-season).
      if (stale(target.events_synced_at, EVENTS_TTL_MS, now)) {
        const season = target.current_season ?? ''
        const json = await api(`eventsseason.php?id=${target.provider_league_id}&s=${encodeURIComponent(season)}`)
        const events = (json.events as RawEvent[] | null) ?? []
        if (events.length) {
          await upsertEvents(ctx, events, counters, now + 100_000)
          // Advance next_synced_at too. The queue is ordered by next_synced_at, and a full
          // season sync already includes every upcoming fixture, so it satisfies the "next"
          // refresh. Leaving it untouched (as this branch did, unlike the empty-season branch
          // below) kept a just-synced league pinned at the front of the queue: every run
          // re-synced the same heavy leagues, spent its budget, and never reached the targets
          // behind them, which then aged past the 48h data-health error.
          const syncedAt = new Date().toISOString()
          await supabase
            .from('provider_targets')
            .update({ events_synced_at: syncedAt, next_synced_at: syncedAt, last_status: `season_synced:${events.length}` })
            .eq('id', target.id)
          // Around a season change the next fixtures belong to the following season, which this call
          // did not return. Fetch them too, and roll the target over once the old season is finished.
          const today = new Date(now).toISOString().slice(0, 10)
          const upcoming = events.filter(e => (e.dateEvent ?? '') >= today).length
          if (upcoming < 15) {
            const nextJson = await api(`eventsnextleague.php?id=${target.provider_league_id}`)
            const nextEvents = (nextJson.events as RawEvent[] | null) ?? []
            await upsertEvents(ctx, nextEvents, counters, now + 100_000)
            if (!upcoming && target.next_season && nextEvents.some(e => e.strSeason === target.next_season)) {
              await supabase.from('provider_targets').update({
                current_season: target.next_season, next_season: followingSeason(target.next_season),
                next_season_synced_at: null, next_season_due_at: null, events_synced_at: null, last_status: `season_rolled:${target.next_season}`,
              }).eq('id', target.id)
            }
          }
        } else {
          // Season string empty/wrong — fall back to upcoming-events delta so the league
          // still gets data, and mark it so we don't loop on the empty season.
          const nextJson = await api(`eventsnextleague.php?id=${target.provider_league_id}`)
          const nextEvents = (nextJson.events as RawEvent[] | null) ?? []
          await upsertEvents(ctx, nextEvents, counters, now + 100_000)
          await supabase
            .from('provider_targets')
            .update({
              events_synced_at: new Date().toISOString(),
              next_synced_at: new Date().toISOString(),
              last_status: `season_empty_used_next:${nextEvents.length}`,
            })
            .eq('id', target.id)
        }
      } else if (stale(target.next_synced_at, NEXT_TTL_MS, now)) {
        // 4. Warm delta: just the next upcoming fixtures (cheap, catches time/status changes).
        const json = await api(`eventsnextleague.php?id=${target.provider_league_id}`)
        const events = (json.events as RawEvent[] | null) ?? []
        await upsertEvents(ctx, events, counters, now + 100_000)
        await supabase
          .from('provider_targets')
          .update({ next_synced_at: new Date().toISOString(), last_status: `next_synced:${events.length}` })
          .eq('id', target.id)
      }
      await scheduleNext(target, 0, { last_error: null })
     } catch (targetError) {
       // One league's bad endpoint/data must not abort the whole batch — record and move on.
       // A partial or failing target moves to the back of the queue (events_synced_at stays
       // stale, so it resumes next rotation). Without this, UEFA Europa League re-synced the same
       // 80 rows every run from 2026-12-13 to 12-15 and starved the other 68 targets.
       if (body.future && (targetError instanceof PartialTarget || !(targetError instanceof BudgetSpent || targetError instanceof RateLimited))) {
         const retryHours = targetError instanceof PartialTarget ? 8 : 24
         const { error } = await supabase.from('provider_targets').update({
           next_season_due_at: new Date(Date.now() + retryHours * 3600_000).toISOString(),
           last_status: 'future_season_retry', last_error: safeError(targetError),
         }).eq('id', target.id)
         if (error) throw error
         if (targetError instanceof PartialTarget) throw targetError
         continue
       }
       if (targetError instanceof PartialTarget) {
         await supabase.from('provider_targets')
           .update({ next_synced_at: new Date().toISOString(), next_due_at: new Date(Date.now() + 3600_000).toISOString(), last_status: 'partial_season' })
           .eq('id', target.id)
         throw targetError
       }
       if (targetError instanceof RateLimited || targetError instanceof BudgetSpent) throw targetError
       await scheduleNext(target, target.failure_count + 1, { last_status: 'error', last_error: safeError(targetError) })
     }
    }
  } catch (error) {
    if (error instanceof RateLimited) stopped = 'rate_limited'
    else if (error instanceof BudgetSpent) stopped = 'budget'
    else {
      await supabase
        .from('provider_sync_runs')
        .update({ status: 'failed', error: safeError(error), fetched_count: counters.events, changed_count: counters.changed, finished_at: new Date().toISOString() })
        .eq('id', run!.id)
      return Response.json({ ok: false, error: safeError(error), counters }, { status: 500 })
    }
  }

  await supabase
    .from('provider_sync_runs')
    .update({
      status: 'success',
      fetched_count: counters.events,
      changed_count: counters.changed,
      error: stopped === 'done' ? null : `stopped: ${stopped}`,
      finished_at: new Date().toISOString(),
    })
    .eq('id', run!.id)

  return Response.json({ ok: true, stopped, counters })
})
