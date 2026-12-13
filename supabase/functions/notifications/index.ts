// Notification worker. Run on a cron schedule:
// 1. Materialize reminder and schedule-change rows.
// 2. Atomically claim due rows.
// 3. Dispatch each row through its selected channel.

import { createClient } from 'npm:@supabase/supabase-js@2'
import { alertCopyFor } from '../_shared/alert-copy.ts'
import { formatAlertStart, renderSilboAlertEmail, type WatchOption } from '../_shared/email-template.ts'
import { allowedPushEndpoint, encryptWebPushPayload } from '../_shared/web-push.ts'
import { authorizeMaintenance } from '../_shared/maintenance-auth.ts'
import { safeEmailUrl } from '../_shared/email-shell.ts'
import { isStaleForKind } from '../_shared/notification-state.ts'
import { isUnconfirmedMidnightPlaceholder } from '../_shared/thesportsdb-time.ts'

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
)

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY') ?? Deno.env.get('RESENDAPI') ?? ''
const EMAIL_FROM = Deno.env.get('EMAIL_FROM') ?? ''
const APP_URL = normalizeAppUrl(Deno.env.get('APP_URL') ?? 'https://silbosports.com')
const VAPID_PUBLIC_KEY = Deno.env.get('VAPID_PUBLIC_KEY') ?? ''
const VAPID_PRIVATE_KEY = Deno.env.get('VAPID_PRIVATE_KEY') ?? ''
const VAPID_SUBJECT = Deno.env.get('VAPID_SUBJECT') ?? `mailto:alerts@${new URL(APP_URL).hostname}`
const RESEND_ENDPOINT = 'https://api.resend.com/emails'

type Delivery = {
  id: string
  user_id: string | null
  event_id: string | null
  channel: 'email' | 'push'
  kind: string
  attempts: number
}

type EventForAlert = {
  provider_key?: string | null
  starts_at_tbd: boolean
  title: string
  status: string | null
  starts_at: string | null
  timezone: string | null
  league_id: string | null
  custom_league_id: string | null
  venues: { name: string | null } | null
  leagues: { name: string | null } | null
  sports: { key: string | null } | null
  metadata: Record<string, unknown> | null
}

function withTimePrecision(row: EventForAlert): EventForAlert {
  return { ...row, starts_at_tbd: isUnconfirmedMidnightPlaceholder({ startsAt: row.starts_at,
    startsAtTbd: row.starts_at_tbd, providerKey: row.provider_key, sportKey: row.sports?.key,
    precision: typeof row.metadata?.starts_at_precision === 'string' ? row.metadata.starts_at_precision : null }) }
}

function alertVenue(row: EventForAlert) {
  return row.venues?.name || (typeof row.metadata?.customVenue === 'string' ? row.metadata.customVenue : null)
}
function alertLeague(row: EventForAlert) {
  return row.leagues?.name || (typeof row.metadata?.customLeagueName === 'string' ? row.metadata.customLeagueName : null)
}
function alertEventUrl(row: EventForAlert, eventId: string) {
  return row.custom_league_id ? `${APP_URL}/custom-leagues/${row.custom_league_id}/admin` : `${APP_URL}/events/${eventId}`
}

// Last line of defense against alerting on concluded events (the DB trigger, materializer, and
// claim RPC all guard this too): a change alert for an event that has started or finished is
// noise, and a reminder is only worth sending within a short grace window after kickoff.
class SkipDelivery extends Error {}
class RetryDelivery extends Error {}

// Some feeds (e.g. the openfootball World Cup dataset) carry knockout fixtures as slot-code
// placeholders that never resolve to real teams — "1E vs 3A/B/C/D/F", "1C vs 2F", "W49 vs W50".
// An alert built from one of these is the "scrambled matchup" users complained about, so we skip
// sending rather than mail a placeholder. Conservative: BOTH sides of "vs" must be pure slot codes
// (group rank like 1E/3A with optional alternates "/B/C", or Winner/Loser match refs Wn/Ln), so a
// real name that happens to contain a digit or letter — "Bayer 04", "Real Madrid" — never trips it.
const SLOT_CODE = /^(?:[1-4][A-L](?:\/[A-L])*|[WL]\d{1,3})$/i
function isUnresolvedPlaceholderTitle(title: string | null | undefined): boolean {
  if (!title) return false
  const sides = title.split(/\s+vs\.?\s+/i)
  if (sides.length !== 2) return false
  return sides.every((side) => SLOT_CODE.test(side.trim()))
}

function normalizeAppUrl(value: string) {
  return safeEmailUrl(value).replace(/\/$/, '')
}

function isEmail(value: string | null | undefined): value is string {
  return Boolean(value && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
}

function errorMessage(error: unknown, maxLength = 900) {
  const message = error instanceof Error ? error.message : String(error)
  return message.length > maxLength ? `${message.slice(0, maxLength)}...` : message
}

function resendTagValue(value: string | null | undefined) {
  return String(value ?? 'unknown').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80) || 'unknown'
}

async function resendError(response: Response) {
  const body = await response.text().catch(() => '')
  return `Email send failed: ${response.status} ${body.slice(0, 500)}`
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

// ISO → Google Calendar template format (YYYYMMDDTHHMMSSZ).
function toCalendarStamp(date: Date) {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
}

// One-tap "add to calendar" via the Google Calendar template URL (works inline in email, no hosting).
function buildCalendarUrl(title: string, startsAt: string | null, venue: string | null, eventUrl: string) {
  if (!startsAt) return null
  const start = new Date(startsAt)
  if (Number.isNaN(start.getTime())) return null
  const end = new Date(start.getTime() + 2 * 60 * 60 * 1000)
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${toCalendarStamp(start)}/${toCalendarStamp(end)}`,
    details: `View on Silbo Sports: ${eventUrl}`,
  })
  if (venue) params.set('location', venue)
  return `https://calendar.google.com/calendar/render?${params.toString()}`
}

// Region for watch and ticket links. Prefer a recognized timezone because browser language can be
// en-US outside the US; then use the locale region and finally the existing US default.
const TIMEZONE_REGIONS: Record<string, string> = {
  'America/Edmonton': 'CA',
  'America/Halifax': 'CA',
  'America/Regina': 'CA',
  'America/St_Johns': 'CA',
  'America/Toronto': 'CA',
  'America/Vancouver': 'CA',
  'America/Winnipeg': 'CA',
  'Europe/Dublin': 'IE',
  'Europe/London': 'GB',
  'Pacific/Auckland': 'NZ',
}

function regionFromProfile(locale: string | null | undefined, timezone: string | null | undefined, explicit?: string | null) {
  if (explicit && /^[A-Z]{2}$/i.test(explicit)) return explicit.toUpperCase()
  const timezoneRegion = timezone ? TIMEZONE_REGIONS[timezone] : undefined
  if (timezoneRegion) return timezoneRegion
  if (timezone?.startsWith('Australia/')) return 'AU'
  const part = locale?.split(/[-_]/)[1]
  return part && /^[A-Z]{2}$/i.test(part) ? part.toUpperCase() : ''
}

// Official where-to-watch destinations from the DB (watch_links + watch_providers), scoped to the
// event/league/sport and filtered to the recipient's region. Mirrors the app's `db` tier; returns
// nothing (graceful) when a competition has no seeded rows.
async function fetchWatchOptions(
  eventId: string | null,
  leagueId: string | null,
  sportKey: string | null,
  region: string,
): Promise<WatchOption[]> {
  if (!region) return []
  const sportAliases = sportKey === 'soccer' ? ['soccer', 'world_cup'] : sportKey ? [sportKey] : []
  const scopes = [
    eventId ? `event_id.eq.${eventId}` : '',
    leagueId ? `and(event_id.is.null,league_id.eq.${leagueId})` : '',
    sportAliases.length ? `and(event_id.is.null,league_id.is.null,sport_keys.ov.{${sportAliases.join(',')}})` : '',
  ].filter(Boolean)
  if (!scopes.length) return []
  const { data } = await supabase
    .from('watch_links')
    .select('provider_key, label, country_codes, sport_keys, event_id, league_id, starts_at, ends_at, link_kind, url, priority, watch_providers(name, direct_url)')
    .eq('is_active', true)
    .or(scopes.join(','))
    .order('priority', { ascending: true })
    .limit(200)
  if (!data) return []

  const seen = new Set<string>()
  const out: WatchOption[] = []
  for (const row of data as unknown as Array<{
    label: string | null
    country_codes: string[] | null
    sport_keys: string[] | null
    event_id: string | null
    league_id: string | null
    starts_at: string | null
    ends_at: string | null
    url: string | null
    link_kind: string
    watch_providers: { name: string | null; direct_url: string | null } | null
    provider_key: string | null
  }>) {
    const inScope =
      (row.event_id && row.event_id === eventId) ||
      (!row.event_id && row.league_id && row.league_id === leagueId) ||
      (!row.event_id && !row.league_id && (row.sport_keys ?? []).some((s) => sportAliases.includes(s)))
    if (!inScope) continue
    if (row.starts_at && new Date(row.starts_at).getTime() > Date.now()) continue
    if (row.ends_at && new Date(row.ends_at).getTime() < Date.now()) continue
    const countries = row.country_codes ?? []
    if (countries.length && !countries.includes(region)) continue
    const name = row.label ?? row.watch_providers?.name
    const url = row.link_kind === 'affiliate' || row.link_kind === 'sponsored'
      ? row.watch_providers?.direct_url
      : row.url ?? row.watch_providers?.direct_url
    if (!name || !url) continue
    const dedupe = `${name}:${url}`
    if (seen.has(dedupe)) continue
    seen.add(dedupe)
    out.push({ name, url, providerKey: row.provider_key })
    if (out.length >= 3) break
  }
  return out
}

async function sendReminderEmail(delivery: Delivery) {
  if (!EMAIL_FROM || !RESEND_API_KEY) throw new RetryDelivery('Email delivery is awaiting sender configuration')
  if (!delivery.user_id || !delivery.event_id) throw new Error('Delivery missing user or event')

  const [{ data: user }, { data: event }, { data: profile }] = await Promise.all([
    supabase.auth.admin.getUserById(delivery.user_id),
    supabase
      .from('events')
      .select('title, status, starts_at, starts_at_tbd, provider_key, timezone, league_id, custom_league_id, metadata, venues(name), leagues(name), sports(key)')
      .eq('id', delivery.event_id)
      .single(),
    supabase
      .from('profiles')
      .select('default_timezone, locale, hour12, broadcast_region, region_code')
      .eq('user_id', delivery.user_id)
      .maybeSingle(),
  ])
  const email = user?.user?.email
  if (!isEmail(email)) throw new SkipDelivery('Missing or invalid recipient email')
  if (!event) throw new SkipDelivery('Missing event for delivery')

  const row = withTimePrecision(event as unknown as EventForAlert)
  // Never mail an unresolved slot-code placeholder (e.g. "1E vs 3A/B/C/D/F"). The event is read
  // fresh here, so a resolved fixture always renders correctly; this only guards the never-resolving
  // skeleton rows. Skipped (not failed) so it doesn't churn retries.
  if (isUnresolvedPlaceholderTitle(row.title)) {
    throw new SkipDelivery(`Unresolved placeholder fixture title: ${row.title}`)
  }
  if (isStaleForKind(delivery.kind, row)) {
    throw new SkipDelivery(`Event already started or finished (${row.status}, ${row.starts_at})`)
  }
  const prefs = (profile ?? {}) as { default_timezone: string | null; locale: string | null; hour12: boolean | null; broadcast_region: string | null; region_code: string | null }
  const region = regionFromProfile(prefs.locale, prefs.default_timezone, prefs.broadcast_region || prefs.region_code)
  const manageUrl = `${APP_URL}/settings/alerts`
  const eventUrl = alertEventUrl(row, delivery.event_id)
  const watch = row.custom_league_id ? [] : await fetchWatchOptions(delivery.event_id, row.league_id, row.sports?.key ?? null, region)
  const calendarUrl = buildCalendarUrl(row.title, row.starts_at, alertVenue(row), eventUrl)
  const copy = alertCopyFor(
    delivery.kind,
    {
      title: row.title,
      starts_at: row.starts_at,
      starts_at_tbd: row.starts_at_tbd,
      timezone: row.timezone,
      venue_name: alertVenue(row),
      league_name: alertLeague(row),
    },
    manageUrl,
  )
  const emailBody = renderSilboAlertEmail({
    appUrl: APP_URL,
    brandName: 'Silbo Sports',
    copy,
    event: {
      title: row.title,
      starts_at: row.starts_at,
      starts_at_tbd: row.starts_at_tbd,
      timezone: row.timezone,
      venue_name: alertVenue(row),
      league_name: alertLeague(row),
    },
    manageUrl,
    eventUrl,
    kind: delivery.kind,
    // Show the start time in the recipient's own timezone — the core promise — falling back to the
    // event's timezone, then UTC, inside the template.
    displayTimezone: prefs.default_timezone,
    hour12: prefs.hour12,
    region,
    watch,
    calendarUrl,
  })

  const request: RequestInit = {
    method: 'POST',
    signal: AbortSignal.timeout(10000),
    headers: { authorization: `Bearer ${RESEND_API_KEY}`, 'content-type': 'application/json', 'Idempotency-Key': `silbo-alert-${delivery.id}` },
    body: JSON.stringify({
      from: EMAIL_FROM,
      to: [email],
      subject: emailBody.subject,
      text: emailBody.text,
      html: emailBody.html,
      tags: [
        { name: 'delivery_id', value: resendTagValue(delivery.id) },
        { name: 'kind', value: resendTagValue(delivery.kind) },
        { name: 'channel', value: 'email' },
      ],
    }),
  }
  let response: Response
  try { response = await fetch(RESEND_ENDPOINT, request) } catch { throw new RetryDelivery('Email provider unavailable') }
  // Resend caps at 5 req/s; on a burst (many fixtures due at once) back off once and retry so an
  // alert is never silently dropped. The per-send throttle in the dispatch loop makes this rare.
  if (response.status === 429) {
    await sleep(1200)
    response = await fetch(RESEND_ENDPOINT, request)
  }
  if (!response.ok) {
    const message = await resendError(response)
    if (response.status === 429 || response.status >= 500) throw new RetryDelivery(message)
    throw new Error(message)
  }
}

async function sendPushNotification(delivery: Delivery) {
  if (!delivery.user_id) throw new Error('Delivery missing user')
  const { data: subscriptions } = await supabase
    .from('push_subscriptions')
    .select('id, endpoint, p256dh, auth')
    .eq('user_id', delivery.user_id)
  if (!subscriptions?.length) throw new SkipDelivery('No push subscriptions for user')

  // Real payload so the service worker can show the event, not the generic fallback. The same
  // placeholder/staleness guards as email apply — a stale push is as bad as a stale email.
  let payload: string | null = null
  if (delivery.event_id) {
    const [{ data: event }, { data: profile }] = await Promise.all([
      supabase.from('events').select('title, status, starts_at, starts_at_tbd, provider_key, timezone, custom_league_id, metadata, venues(name), leagues(name), sports(key)').eq('id', delivery.event_id).maybeSingle(),
      supabase.from('profiles').select('default_timezone, hour12').eq('user_id', delivery.user_id).maybeSingle(),
    ])
    if (event) {
      const row = withTimePrecision(event as unknown as EventForAlert)
      if (isUnresolvedPlaceholderTitle(row.title)) {
        throw new SkipDelivery(`Unresolved placeholder fixture title: ${row.title}`)
      }
      if (isStaleForKind(delivery.kind, row)) {
        throw new SkipDelivery(`Event already started or finished (${row.status}, ${row.starts_at})`)
      }
      const copy = alertCopyFor(
        delivery.kind,
        {
          title: row.title,
          starts_at: row.starts_at,
          timezone: row.timezone,
          venue_name: alertVenue(row),
          league_name: alertLeague(row),
        },
        `${APP_URL}/settings/alerts`,
      )
      payload = JSON.stringify({
        title: copy.subject,
        body: [formatAlertStart(row.starts_at, profile?.default_timezone || row.timezone || 'UTC', profile?.hour12, row.starts_at_tbd)?.full, copy.lead].filter(Boolean).join(' · '),
        url: alertEventUrl(row, delivery.event_id),
        tag: `silbo-${delivery.event_id}-${delivery.kind}`,
        expiresAt: row.starts_at,
      })
    } else throw new SkipDelivery('Missing event for delivery')
  }

  let accepted = 0
  let failed = 0
  for (const subscription of subscriptions) {
    try {
      const result = await deliverWebPush(subscription, delivery, payload)
      if (result === 'gone') await supabase.from('push_subscriptions').delete().eq('id', subscription.id)
      else accepted++
    } catch { failed++ }
  }
  if (!accepted && failed) throw new RetryDelivery('No push service accepted the notification')
  if (!accepted) throw new SkipDelivery('All device subscriptions expired')
}

async function deliverWebPush(
  subscription: { endpoint: string; p256dh: string; auth: string },
  delivery: Delivery,
  payload: string | null,
): Promise<'ok' | 'gone'> {
  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) throw new RetryDelivery('Push delivery is awaiting configuration')
  const endpoint = allowedPushEndpoint(subscription.endpoint)
  const aud = endpoint.origin
  const jwt = await createVapidJwt(aud)

  // Encrypt per RFC 8291. Corrupt receiver keys invalidate this device subscription.
  let body: Uint8Array | null = null
  if (payload) {
    try {
      body = await encryptWebPushPayload({ p256dh: subscription.p256dh, auth: subscription.auth }, payload)
    } catch (_) { return 'gone' }
  }

  const headers: Record<string, string> = {
    authorization: `vapid t=${jwt}, k=${VAPID_PUBLIC_KEY}`,
    ttl: String(Math.max(0, Math.min(3600, payload && JSON.parse(payload).expiresAt
      ? Math.floor((new Date(JSON.parse(payload).expiresAt).getTime() - Date.now()) / 1000) : 3600))),
    urgency: delivery.kind === 'reminder' ? 'normal' : 'high',
  }
  if (body) {
    headers['content-encoding'] = 'aes128gcm'
    headers['content-type'] = 'application/octet-stream'
  }

  const response = await fetch(subscription.endpoint, {
    method: 'POST',
    headers,
    body: body ? (body as unknown as BodyInit) : undefined,
    signal: AbortSignal.timeout(10000),
  })
  if (response.status === 404 || response.status === 410) return 'gone'
  if (!response.ok) throw new Error(`Web Push failed: ${response.status}`)
  return 'ok'
}

function base64UrlToBytes(value: string) {
  const padded = `${value}${'='.repeat((4 - (value.length % 4)) % 4)}`
  const base64 = padded.replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(base64)
  const out = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i += 1) out[i] = raw.charCodeAt(i)
  return out
}

function bytesToBase64Url(bytes: Uint8Array) {
  let raw = ''
  for (const byte of bytes) raw += String.fromCharCode(byte)
  return btoa(raw).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

function jsonToBase64Url(value: Record<string, unknown>) {
  return bytesToBase64Url(new TextEncoder().encode(JSON.stringify(value)))
}

async function createVapidJwt(aud: string) {
  const publicBytes = base64UrlToBytes(VAPID_PUBLIC_KEY)
  const privateBytes = base64UrlToBytes(VAPID_PRIVATE_KEY)
  if (publicBytes.length !== 65 || publicBytes[0] !== 4) throw new Error('Invalid VAPID public key')
  if (privateBytes.length !== 32) throw new Error('Invalid VAPID private key')

  const key = await crypto.subtle.importKey(
    'jwk',
    {
      kty: 'EC',
      crv: 'P-256',
      x: bytesToBase64Url(publicBytes.slice(1, 33)),
      y: bytesToBase64Url(publicBytes.slice(33, 65)),
      d: bytesToBase64Url(privateBytes),
      ext: false,
    },
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign'],
  )
  const header = jsonToBase64Url({ typ: 'JWT', alg: 'ES256' })
  const payload = jsonToBase64Url({
    aud,
    exp: Math.floor(Date.now() / 1000) + 12 * 60 * 60,
    sub: VAPID_SUBJECT,
  })
  const input = `${header}.${payload}`
  const signature = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    key,
    new TextEncoder().encode(input),
  )
  return `${input}.${bytesToBase64Url(new Uint8Array(signature))}`
}

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Cache-Control': 'no-store' }

Deno.serve(async (request) => {
  // Public configuration only. Private keys, addresses, recipients and queue contents never leave.
  if (request.method === 'OPTIONS') return new Response(null, { headers: cors })
  if (request.method === 'GET') {
    const enabled = Deno.env.get('NOTIFICATIONS_ENABLED') === 'true'
    return Response.json({ enabled, email: enabled && Boolean(RESEND_API_KEY && EMAIL_FROM),
      push: enabled && Boolean(VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY), vapidPublicKey: VAPID_PUBLIC_KEY }, { headers: cors })
  }
  let ticket: string | null = null
  let diagnostics = false
  let testEmail = false
  const rejected = await authorizeMaintenance(request, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'))
  if (rejected) {
    if (request.method !== 'POST') return rejected
    const body = await request.json().catch(() => null)
    if (!body || typeof body.ticket !== 'string' || !/^[0-9a-f-]{36}$/i.test(body.ticket)) return rejected
    const { data, error } = await supabase.from('maintenance_hydration_requests')
      .update({ claimed_at: new Date().toISOString(), status: 'running' })
      .eq('id', body.ticket).eq('worker', 'notifications').is('claimed_at', null)
      .gt('created_at', new Date(Date.now() - 180000).toISOString()).select('id,payload').maybeSingle()
    if (error || !data) return rejected
    ticket = data.id
    diagnostics = data.payload?.diagnostics === true
    testEmail = diagnostics && data.payload?.testEmail === true
  }
  if (diagnostics) {
    let resend: Record<string, unknown> = { configured: Boolean(RESEND_API_KEY) }
    if (RESEND_API_KEY) {
      const response = await fetch('https://api.resend.com/domains', {
        headers: { Authorization: `Bearer ${RESEND_API_KEY}` }, signal: AbortSignal.timeout(10000),
      })
      const body = await response.json().catch(() => null)
      resend = { configured: true, httpStatus: response.status,
        domains: (body?.data ?? []).map((d: { name: string; status: string }) => ({ name: d.name, status: d.status })) }
    }
    let testResult: Record<string, unknown> | null = null
    if (testEmail && RESEND_API_KEY && EMAIL_FROM) {
      // Fixed provider simulator address: this check cannot target a real fan or arbitrary inbox.
      const event = { title: 'Silbo notification delivery check', starts_at: '2030-01-01T20:00:00Z', timezone: 'America/Toronto' }
      const manageUrl = `${APP_URL}/settings/alerts`
      const email = renderSilboAlertEmail({ appUrl: APP_URL, event, manageUrl, kind: 'reminder',
        copy: alertCopyFor('reminder', event, manageUrl), displayTimezone: 'America/Toronto' })
      const response = await fetch(RESEND_ENDPOINT, { method: 'POST',
        headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': `silbo-diagnostic-${ticket}` },
        body: JSON.stringify({ from: EMAIL_FROM, to: ['delivered@resend.dev'], subject: email.subject, html: email.html, text: email.text }),
        signal: AbortSignal.timeout(10000) })
      const result = await response.json().catch(() => null)
      testResult = { httpStatus: response.status, accepted: response.ok, id: result?.id ?? null }
    }
    let vapidSignatureValid = false
    if (VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY) {
      const jwt = await createVapidJwt('https://web.push.apple.com')
      const parts = jwt.split('.')
      const key = await crypto.subtle.importKey('raw', base64UrlToBytes(VAPID_PUBLIC_KEY), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify'])
      vapidSignatureValid = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key,
        base64UrlToBytes(parts[2]), new TextEncoder().encode(`${parts[0]}.${parts[1]}`))
    }
    return finish({ ok: true, diagnostics: true, enabled: Deno.env.get('NOTIFICATIONS_ENABLED') === 'true',
      emailSenderConfigured: Boolean(EMAIL_FROM), pushConfigured: Boolean(VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY), vapidSignatureValid, resend, testResult })
  }
  async function finish(result: Record<string, unknown>, status = 200) {
    if (ticket) await supabase.from('maintenance_hydration_requests').update({
      finished_at: new Date().toISOString(), status: status >= 400 ? 'failed' : 'success', result,
    }).eq('id', ticket)
    return Response.json(result, { status, headers: cors })
  }
  if (Deno.env.get('NOTIFICATIONS_ENABLED') !== 'true') return finish({ ok: true, paused: true })
  const { data: materialized, error: materializeError } = await supabase.rpc('materialize_reminders')
  if (materializeError) return finish({ ok: false, error: materializeError.message }, 500)
  const { data: materializedChanges, error: changeError } = await supabase.rpc('materialize_change_notifications')
  if (changeError) return finish({ ok: false, error: changeError.message }, 500)
  const { data: claimed, error: claimError } = await supabase.rpc('claim_due_notifications', { batch_size: 50 })
  if (claimError) return finish({ ok: false, error: claimError.message }, 500)
  let sent = 0, failed = 0, skipped = 0, retried = 0, emailsSent = 0
  for (const delivery of (claimed ?? []) as Delivery[]) {
    try {
      const { data: allowed, error } = await supabase.rpc('notification_dispatch_allowed', { delivery_id: delivery.id })
      if (error) throw new RetryDelivery('Could not verify current alert preferences')
      if (!allowed) throw new SkipDelivery('No current alert consent')
      if (delivery.channel === 'push') await sendPushNotification(delivery)
      else {
        // Resend's default account limit is 2 requests/second.
        if (emailsSent++ > 0) await sleep(600)
        await sendReminderEmail(delivery)
      }
      const { error: saveError } = await supabase.from('notification_deliveries')
        .update({ status: 'sent', sent_at: new Date().toISOString(), error: null }).eq('id', delivery.id)
      if (saveError) throw new RetryDelivery('Could not record accepted delivery')
      sent++
    } catch (error) {
      const isSkip = error instanceof SkipDelivery
      const retry = error instanceof RetryDelivery && delivery.attempts < 3
      const { error: saveError } = await supabase.from('notification_deliveries').update({
        status: isSkip ? 'skipped' : retry ? 'pending' : 'failed', error: errorMessage(error),
        ...(retry ? { scheduled_for: new Date(Date.now() + delivery.attempts * 120000).toISOString() } : {}),
      }).eq('id', delivery.id)
      if (saveError) return finish({ ok: false, error: 'Could not record delivery result', sent, failed, skipped, retried }, 500)
      if (isSkip) skipped++
      else if (retry) retried++
      else failed++
    }
  }
  return finish({ ok: failed === 0, materialized, materializedChanges, claimed: claimed?.length ?? 0, sent, failed, skipped, retried })
})
