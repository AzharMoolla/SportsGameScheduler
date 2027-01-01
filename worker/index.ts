// Edge Worker for Silbo Sports.
//
// The site is a client-rendered SPA served from Cloudflare static assets. Modern crawlers run JS
// and pick up the per-route <head> set in src/lib/seo.ts, but social/link scrapers (Facebook, X,
// iMessage, WhatsApp, Slack) and most AI/answer crawlers do NOT run JS — they only see the static
// index.html, so every shared link historically unfurled as the generic homepage card and gave
// AI engines no citable facts. That kills the most viral surface during a tournament (links
// dropped in group chats) and starves answer engines of schedule data.
//
// This Worker runs first for every request so HTTP and www variants can be redirected to the one
// canonical HTTPS host. For entity routes it fetches the static shell, looks the
// entity up in Supabase, rewrites title/description/canonical/OG/Twitter, and injects a plain-text
// fixture list (matches, local-time note, where-to-watch, add-to-calendar) plus sport→league→team
// →event internal links into the body. React replaces #root on hydration, so real users never see
// duplicated content (progressive enhancement, not cloaking). Finished/past events are marked
// noindex so dead fixtures don't rot in the index. Every other path is served as a fast static
// asset, untouched. Any error falls through to the unmodified asset response, so the SPA can never
// be taken down by this code.

import { previewRoot, previewFor } from '../scripts/preview-policy'
import type { PosterData } from './preview-layout'
import { canonicalLeagueId, expandLeagueIds } from '../supabase/functions/_shared/league-identity'
import { sportsEventSchema } from '../supabase/functions/_shared/sports-event'
import { officialCalendarResponse } from './official-calendars'
import { PUBLIC_DATA_PREFIX, publicData } from './public-data'
import { PUBLIC_STATIC_PATHS, PRIVATE_PATH, ENTITY_PATH, sitemapXml, readableSummary, articleHtml, sportEditorialHtml } from '../scripts/seo-policy'

// Crawlers that run the whole app on every page. Our HTML already carries the facts, links and
// JSON-LD they index, so they get it without the app's scripts and make no database reads.
// ExaSearchBot alone made 61,645 of about 93,000 database requests on 23-24 December 2026.
const NO_SCRIPT_CRAWLER = /ExaSearchBot/i

interface Env {
  ASSETS: { fetch: (request: Request | string) => Promise<Response> }
  CF_VERSION_METADATA?: { id: string }
  SUPABASE_URL: string
  SUPABASE_PUBLISHABLE_KEY: string
}

// Minimal ambient declaration so this file is self-contained without @cloudflare/workers-types.
// HTMLRewriter is a global provided by the Workers runtime.
interface HTMLRewriterInstance {
  on(selector: string, handlers: unknown): HTMLRewriterInstance
  transform(response: Response): Response
}
declare const HTMLRewriter: { new (): HTMLRewriterInstance }

const ORIGIN = 'https://silbosports.com'

// Silbo converts every time to the visitor's zone client-side; the crawlable copy is rendered in
// UTC (formatWhen appends "UTC") so the fact is unambiguous for engines reading the static shell.
const LOCAL_TIME_NOTE =
  'Silbo Sports shows each start time converted to your local timezone, shows regional viewing options when available, and lets you add fixtures to your calendar or get a reminder before kickoff.'

type Meta = {
  title: string
  description: string
  canonical: string
  /** First-paint body summary for no-JS crawlers; React replaces #root on hydration. */
  heading: string
  summaryHtml: string
  jsonLd?: Record<string, unknown>
  jsonLdId?: string
  previewVersion?: string
  redirect?: string
  /** Past/finished entities set this so the URL drops out of the index without breaking humans. */
  noindex?: boolean
}

// Route sport key → backend canonical key + display copy. Mirrors src/domain/sports.ts but kept
// inline so the Worker stays dependency-free (it can't import the React bundle). Keys here are the
// URL segments used in /sports/:key; `canonical` is what public.sports.key stores.
const SPORTS: Record<string, { canonical: string; label: string; flagship: string }> = {
  soccer: { canonical: 'soccer', label: 'Soccer', flagship: 'World Cup, UEFA, EPL, La Liga' },
  basketball: { canonical: 'basketball', label: 'Basketball', flagship: 'NBA, WNBA, FIBA, NCAA' },
  football: { canonical: 'american_football', label: 'American Football', flagship: 'NFL, CFL, NCAA' },
  hockey: { canonical: 'hockey', label: 'Hockey', flagship: 'NHL, PWHL, IIHF' },
  tennis: { canonical: 'tennis', label: 'Tennis', flagship: 'ATP, WTA, Grand Slams' },
  golf: { canonical: 'golf', label: 'Golf', flagship: 'Majors, PGA, LPGA, Ryder Cup' },
  motorsport: { canonical: 'motorsport', label: 'Motorsport', flagship: 'F1, NASCAR, IndyCar' },
  combat: { canonical: 'combat_sports', label: 'Combat Sports', flagship: 'UFC, PFL, Boxing' },
  track: { canonical: 'athletics', label: 'Track & Field', flagship: 'World Athletics, Diamond League' },
  olympic: { canonical: 'olympic_sports', label: 'Olympic Sports', flagship: 'Olympics, Swimming, Gymnastics' },
  baseball: { canonical: 'baseball', label: 'Baseball', flagship: 'MLB, NPB, KBO, NCAA' },
  cricket: { canonical: 'cricket', label: 'Cricket', flagship: 'IPL, Big Bash, World Cups' },
  rugby: { canonical: 'rugby', label: 'Rugby', flagship: 'Six Nations, Rugby World Cup' },
  volleyball: { canonical: 'volleyball', label: 'Volleyball', flagship: 'FIVB, CEV' },
  handball: { canonical: 'handball', label: 'Handball', flagship: 'Bundesliga, EHF, Worlds' },
  cycling: { canonical: 'cycling', label: 'Cycling', flagship: 'UCI World Tour' },
  snooker: { canonical: 'snooker', label: 'Snooker', flagship: 'World Snooker Tour' },
  darts: { canonical: 'darts', label: 'Darts', flagship: 'PDC, World Championship' },
  esports: { canonical: 'esports', label: 'Esports', flagship: 'LoL, Dota 2, CS, COD, R6' },
}

// Common league-shorthand aliases that resolve to a main sport hub.
const SPORT_ALIASES: Record<string, string> = {
  nba: 'basketball', wnba: 'basketball', fiba: 'basketball', ncaa: 'basketball',
  nfl: 'football', cfl: 'football', ncaaf: 'football',
  nhl: 'hockey', f1: 'motorsport', ufc: 'combat', pfl: 'combat', mma: 'combat', mlb: 'baseball',
}

// canonical sport key → route segment, for linking an event/league/team back up to its sport hub.
const CANON_TO_ROUTE: Record<string, string> = Object.fromEntries(
  Object.entries(SPORTS).map(([route, info]) => [info.canonical, route]),
)

export default {
  async fetch(request: Request, env: Env, ctx?: { waitUntil: (promise: Promise<unknown>) => void }): Promise<Response> {
    const response = await site.fetch(request, env, ctx)
    if (!NO_SCRIPT_CRAWLER.test(request.headers.get('user-agent') ?? '') || !response.headers.get('content-type')?.includes('text/html')) return response
    return new HTMLRewriter()
      .on('script[type="module"]', { element: (el: { remove: () => void }) => { el.remove() } })
      .on('link[rel="modulepreload"]', { element: (el: { remove: () => void }) => { el.remove() } })
      .transform(response)
  },
}

const site = {
  async fetch(request: Request, env: Env, ctx?: { waitUntil: (promise: Promise<unknown>) => void }): Promise<Response> {
    const requestUrl = new URL(request.url)
    if (requestUrl.protocol !== 'https:' || requestUrl.hostname === 'www.silbosports.com') {
      requestUrl.protocol = 'https:'
      requestUrl.hostname = 'silbosports.com'
      return Response.redirect(requestUrl.toString(), 308)
    }

    if (request.method === 'GET' || request.method === 'HEAD') {
      const { pathname } = requestUrl
      if (pathname.startsWith(PUBLIC_DATA_PREFIX)) return publicData(request, env, requestUrl, ctx)
      if (pathname.startsWith('/calendars/')) {
        const calendar = await officialCalendarResponse(pathname,request,ctx)
        if (calendar) return calendar
      }
      if (pathname.length > 1 && pathname.endsWith('/')) {
        requestUrl.pathname = pathname.replace(/\/+$/, '')
        return Response.redirect(requestUrl.toString(), 308)
      }
      if (pathname === '/store') return Response.redirect(`${ORIGIN}/pricing`, 308)
      const sportRoute = pathname.match(/^\/sports\/([^/]+)(?:\/[^/]+)?$/)
      if (sportRoute) {
        const route = SPORT_ALIASES[sportRoute[1]] ?? CANON_TO_ROUTE[sportRoute[1]] ?? sportRoute[1]
        if (SPORTS[route] && pathname !== `/sports/${route}`) return Response.redirect(`${ORIGIN}/sports/${route}`, 308)
      }
      if (pathname.startsWith(previewRoot + '/') && pathname.endsWith('.png')) {
        const path = pathname.slice(previewRoot.length, -4)
        if (!ENTITY_PATH.test(path)) return new Response(null, { status: 404 })
        return entityPoster(request, env, path, ctx)
      }
      if (PRIVATE_PATH.test(pathname)) return privateShell(request, env)
      const cacheable = pathname === '/sitemap.xml' || /^\/(events|leagues|teams|sports|blog)\/[^/]+$/.test(pathname)
      const release = env.CF_VERSION_METADATA?.id
      const cache = cacheable && release && typeof caches !== 'undefined'
        ? (caches as CacheStorage & { default?: Cache }).default : undefined
      // A rendered shell must use the hashed assets from the same Worker release.
      const cacheKey = new Request(`${ORIGIN}${pathname}?seo-version=${encodeURIComponent(release ?? '')}`)
      if (cache) {
        const hit = await cache.match(cacheKey)
        if (hit) { const headers = new Headers(hit.headers); headers.set('X-Silbo-SEO-Cache', 'HIT'); return new Response(request.method === 'HEAD' ? null : hit.body, { status: hit.status, headers }) }
      }
      const remember = (response: Response) => {
        const headers = new Headers(response.headers)
        headers.set('X-Silbo-SEO-Cache', 'MISS')
        response = new Response(response.body, { status: response.status, headers })
        if (cache && [200, 308].includes(response.status)) {
          const job = cache.put(cacheKey, response.clone()).catch(() => {})
          if (ctx) ctx.waitUntil(job)
        }
        return response
      }
      if (pathname === '/sitemap.xml') {
        try {
          const inventory = await supabaseSelect<{ path: string; lastModified?: string }>(env, 'rpc/public_seo_inventory')
          const routes = (inventory ?? []).filter(route => !route.path.startsWith('/leagues/') || canonicalLeagueId(route.path.split('/')[2]) === route.path.split('/')[2])
          const xml = sitemapXml([...PUBLIC_STATIC_PATHS.map(path => ({ path })), ...Object.keys(SPORTS).map(key => ({ path: `/sports/${key}` })), ...routes])
          return remember(new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=0, s-maxage=900', 'X-Content-Type-Options': 'nosniff' } }))
        } catch {
          // The build contains the same full inventory as a bounded outage fallback.
          const fallback = await env.ASSETS.fetch(new Request(`${ORIGIN}/sitemap.xml`))
          if (fallback.ok && fallback.headers.get('content-type')?.includes('xml')) return fallback
          return unavailable()
        }
      }
      if (/^\/blog\/[^/]+$/.test(pathname)) {
        try {
          const meta = await blogMeta(env, pathname.slice(6))
          return meta ? remember(await rewriteMeta(request, env, meta)) : renderNoindexShell(request, env)
        } catch { return unavailable() }
      }
      if (pathname === '/api/display-country') {
        // Coarse edge country only; no GPS permission or IP is returned/stored.
        const country = (request as Request & { cf?: { country?: unknown } }).cf?.country
        return Response.json({ country: typeof country === 'string' && /^[A-Z]{2}$/.test(country) ? country : null }, {
          headers: { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' },
        })
      }
      const entity =
        idFrom(pathname, 'events', 'event') ??
        idFrom(pathname, 'leagues', 'league') ??
        idFrom(pathname, 'teams', 'team') ??
        idFrom(pathname, 'sports', 'sport')
      if (entity) {
        if (entity.kind !== 'sport' && !ENTITY_PATH.test(pathname)) return renderNoindexShell(request, env)
        if (entity.kind === 'league' && canonicalLeagueId(entity.id) !== entity.id) {
          requestUrl.pathname = `/leagues/${canonicalLeagueId(entity.id)}`
          return Response.redirect(requestUrl.toString(), 308)
        }
        try {
          const rewritten = await renderMeta(request, env, entity)
          if (rewritten) return remember(rewritten)
          // Entity route but no matching public record (deleted id, private league, bad slug). The
          // SPA still renders a "not found" shell — keep that URL out of the index so unknown ids
          // don't accrue thin pages, while staying a 200 so humans who deep-link aren't broken.
          const noindexed = await renderNoindexShell(request, env)
          if (noindexed) return noindexed
        } catch { return unavailable() }
      }
    }
    const response = await env.ASSETS.fetch(request)
    // SPA fallback HTML is never a valid module. Do not cache it under an immutable asset URL.
    if (requestUrl.pathname.startsWith('/assets/') && /\.(js|css)$/.test(requestUrl.pathname) && response.headers.get('content-type')?.includes('text/html')) {
      return new Response('Asset not found', { status: 404, headers: { 'Cache-Control': 'no-store', 'Content-Type': 'text/plain' } })
    }
    if (response.headers.get('content-type')?.includes('text/html')) {
      if (!PUBLIC_STATIC_PATHS.includes(requestUrl.pathname)) return renderNoindexShell(request, env)
      const headers = new Headers(response.headers)
      headers.set('Cache-Control', 'no-cache')
      return new Response(response.body, { status: response.status, statusText: response.statusText, headers })
    }
    return response
  },
}

type Entity = { kind: 'event' | 'league' | 'team' | 'sport'; id: string }

function idFrom(pathname: string, segment: string, kind: Entity['kind']): Entity | null {
  const m = pathname.match(new RegExp(`^/${segment}/([^/]+)/?$`))
  if (!m) return null
  try { return { kind, id: decodeURIComponent(m[1]) } } catch { return { kind, id: '' } }
}

async function renderMeta(request: Request, env: Env, entity: Entity): Promise<Response | null> {
  const meta =
    entity.kind === 'event'
      ? await eventMeta(env, entity.id)
      : entity.kind === 'league'
        ? await leagueMeta(env, entity.id)
        : entity.kind === 'team'
          ? await teamMeta(env, entity.id)
          : await sportMeta(env, entity.id)
  if (!meta) return null
  if (meta.redirect) return new Response(null, { status: 308, headers: { Location: meta.redirect, 'Cache-Control': 'public, max-age=0, s-maxage=120' } })
  return rewriteMeta(request, env, meta)
}

async function rewriteMeta(request: Request, env: Env, meta: Meta): Promise<Response> {

  const assetResponse = await env.ASSETS.fetch(new Request(`${ORIGIN}/`, { headers: request.headers }))
  const contentType = assetResponse.headers.get('content-type') ?? ''
  if (!contentType.includes('text/html')) return unavailable()

  const headers = new Headers(assetResponse.headers)
  // Edge-cache the rewritten shell briefly so scraper/AI bursts don't hammer Supabase, while
  // staying fresh enough during a live tournament where times and statuses move.
  headers.set('cache-control', 'public, max-age=0, must-revalidate, s-maxage=1800')
  headers.delete('etag')
  headers.delete('content-length')
  if (meta.noindex) headers.set('X-Robots-Tag', 'noindex, follow')

  const preview = previewFor(new URL(meta.canonical).pathname)
  if (meta.previewVersion) preview.image += '?v=' + meta.previewVersion
  let rewriter = new HTMLRewriter()
    .on('title', new TextSetter(meta.title))
    .on('meta[name="description"]', new AttrSetter('content', meta.description))
    .on('meta[property="og:title"]', new AttrSetter('content', meta.title))
    .on('meta[property="og:description"]', new AttrSetter('content', meta.description))
    .on('meta[property="og:url"]', new AttrSetter('content', meta.canonical))
    .on('meta[property="og:image"]', new AttrSetter('content', ORIGIN + preview.image))
    .on('meta[property="og:image:alt"]', new AttrSetter('content', preview.alt || meta.heading))
    .on('meta[name="twitter:image:alt"]', new AttrSetter('content', preview.alt || meta.heading))
    .on('meta[name="twitter:title"]', new AttrSetter('content', meta.title))
    .on('meta[name="twitter:description"]', new AttrSetter('content', meta.description))
    .on('meta[name="twitter:image"]', new AttrSetter('content', ORIGIN + preview.image))
    .on('link[rel="canonical"]', new AttrSetter('href', meta.canonical))
    .on('head', new JsonLdInjector(meta))
    .on('#root', new RootInjector(meta))

  // Perishable: a finished/past fixture is rewritten to noindex,follow so it leaves the index
  // without breaking humans who still deep-link in from a calendar entry. Flip this to a 410 here
  // if hard removal is ever wanted instead.
  if (meta.noindex) {
    rewriter = rewriter.on('meta[name="robots"]', new AttrSetter('content', 'noindex, follow'))
  }

  return rewriter.transform(new Response(assetResponse.body, { status: 200, headers }))
}

// Fetch the static shell and force robots=noindex,follow without touching anything else. Used for
// entity routes whose id resolves to no public record, so the SPA's "not found" view never earns
// an index entry. A short edge cache keeps scraper bursts off Supabase.
async function renderNoindexShell(request: Request, env: Env): Promise<Response> {
  const assetResponse = await env.ASSETS.fetch(new Request(`${ORIGIN}/`, { headers: request.headers }))
  const contentType = assetResponse.headers.get('content-type') ?? ''
  if (!contentType.includes('text/html')) return unavailable()
  const headers = new Headers(assetResponse.headers)
  headers.set('cache-control', 'no-store')
  headers.set('X-Robots-Tag', 'noindex, follow')
  headers.delete('etag')
  headers.delete('content-length')
  return new HTMLRewriter()
    .on('title', new TextSetter('Page not found | Silbo Sports'))
    .on('meta[name="robots"]', new AttrSetter('content', 'noindex, follow'))
    .on('#root', new RootInjector({ title: '', description: '', canonical: '', heading: 'Page not found', summaryHtml: '<p>This schedule is unavailable. <a href="/explore">Explore current sports schedules</a>.</p>' }))
    .transform(new Response(assetResponse.body, { status: 404, headers }))
}

function unavailable() { return new Response('Schedule temporarily unavailable. Please try again shortly.', { status: 503, headers: { 'Retry-After': '60', 'Cache-Control': 'no-store', 'Content-Type': 'text/plain; charset=utf-8' } }) }

async function privateShell(request: Request, env: Env) {
  const response = await env.ASSETS.fetch(request)
  const headers = new Headers(response.headers)
  headers.set('X-Robots-Tag', 'noindex, nofollow')
  headers.set('Cache-Control', 'private, no-store')
  const preview = previewFor(new URL(request.url).pathname)
  return new HTMLRewriter()
    .on('meta[property="og:image"]', new AttrSetter('content', ORIGIN + preview.image))
    .on('meta[name="twitter:image"]', new AttrSetter('content', ORIGIN + preview.image))
    .on('meta[property="og:image:alt"]', new AttrSetter('content', preview.alt))
    .on('meta[name="twitter:image:alt"]', new AttrSetter('content', preview.alt))
    .on('meta[name="robots"]', new AttrSetter('content', 'noindex, nofollow')).transform(new Response(response.body, { status: response.status, headers }))
}

class TextSetter {
  private value: string
  constructor(value: string) { this.value = value }
  element(el: { setInnerContent: (v: string) => void }) {
    el.setInnerContent(this.value)
  }
}

class AttrSetter {
  private attr: string
  private value: string
  constructor(attr: string, value: string) { this.attr = attr; this.value = value }
  element(el: { setAttribute: (name: string, value: string) => void }) {
    el.setAttribute(this.attr, this.value)
  }
}

// Inject a crawler-visible summary as the first child of #root. React's createRoot().render()
// replaces #root's children on mount, so JS users never see duplicated content.
class RootInjector {
  private meta: Meta
  constructor(meta: Meta) { this.meta = meta }
  element(el: { setInnerContent: (content: string, opts: { html: boolean }) => void }) {
    const block =
      readableSummary(this.meta.heading, this.meta.summaryHtml)
    el.setInnerContent(block, { html: true })
  }
}

class JsonLdInjector {
  private meta: Meta
  constructor(meta: Meta) { this.meta = meta }
  element(el: { append: (content: string, opts: { html: boolean }) => void }) {
    if (!this.meta.jsonLd) return
    el.append(
      `<script type="application/ld+json" id="${this.meta.jsonLdId ?? 'jsonld-event'}">${escapeJsonScript(this.meta.jsonLd)}</script>`,
      { html: true },
    )
  }
}

// --- entity metadata --------------------------------------------------------

type ListEventRow = {
  id: string
  title: string
  starts_at: string | null
  starts_at_tbd: boolean | null
  league_id: string | null
  leagues: { name: string | null } | null
  venues: { name: string | null } | null
}

const LIST_SELECT = 'id,title,starts_at,starts_at_tbd,league_id,leagues(name),venues(name)'

// Upcoming public fixtures for an events filter (e.g. league_id=eq.X or sports.key=eq.Y). Mirrors
// the app's now−3h / status≠finished window so finished games never reach the crawlable copy.
async function upcomingEvents(env: Env, filter: string, extraSelect = ''): Promise<ListEventRow[]> {
  const nowIso = new Date(Date.now() - 3 * 3600_000).toISOString()
  const path =
    `events?select=${LIST_SELECT}${extraSelect}&${filter}` +
    `&visibility=eq.public&canonical_event_id=is.null&status=neq.finished&starts_at=gte.${nowIso}&order=starts_at.asc&limit=24`
  return (await supabaseSelect<ListEventRow>(env, path)) ?? []
}

function fixtureListHtml(events: ListEventRow[]): string {
  if (!events.length) {
    return `<p>No upcoming fixtures are scheduled right now — new dates sync in automatically as they are published.</p>`
  }
  const items = events
    .map((e) => {
      const when = formatWhen(e.starts_at, e.starts_at_tbd)
      const timePart = when
        ? ` — <time datetime="${escapeHtml(e.starts_at ?? '')}">${escapeHtml(when)}</time>`
        : ' — start time to be confirmed'
      const venue = e.venues?.name ? ` · ${escapeHtml(e.venues.name)}` : ''
      return `<li><a href="/events/${escapeHtml(e.id)}">${escapeHtml(e.title)}</a>${timePart}${venue}</li>`
    })
    .join('')
  return `<ul>${items}</ul>`
}

// Distinct leagues seen across a sport's upcoming events → crawlable "browse by competition" links.
function leagueLinksHtml(events: ListEventRow[]): string {
  const seen = new Map<string, string>()
  for (const e of events) {
    if (e.league_id && e.leagues?.name && !seen.has(e.league_id)) seen.set(e.league_id, e.leagues.name)
  }
  if (!seen.size) return ''
  const links = [...seen.entries()]
    .map(([id, name]) => `<li><a href="/leagues/${escapeHtml(id)}">${escapeHtml(name)} schedule</a></li>`)
    .join('')
  return `<p>Browse competitions:</p><ul>${links}</ul>`
}

function sportHubLink(canonicalKey: string | null | undefined): string {
  const route = canonicalKey ? CANON_TO_ROUTE[canonicalKey] : undefined
  return route ? `<p><a href="/sports/${route}">All ${escapeHtml(SPORTS[route].label)} schedules</a></p>` : ''
}

type EventRow = {
  game_name?: string | null
  id: string
  canonical_event_id: string | null
  custom_league_id: string | null
  title: string
  starts_at: string | null
  starts_at_tbd: boolean | null
  status: string | null
  kind: string | null
  league_id: string | null
  leagues: { name: string | null } | null
  sports: { key: string | null } | null
  venues: { name: string | null; city: string | null; country: string | null } | null
}

type EventPerformerRow = {
  competitors: { name: string | null; kind: string | null } | null
}

function eventStructuredData(row: EventRow, performers: Array<{ name: string; kind: string | null }>): Record<string, unknown> | undefined {
  if(!row.starts_at)return undefined
  return sportsEventSchema({id:row.id,title:row.title,startsAt:row.starts_at,startsAtTbd:row.starts_at_tbd,status:row.status,leagueId:row.league_id,leagueName:row.leagues?.name,venue:row.venues?.name,venueCity:row.venues?.city,venueCountry:row.venues?.country,competitors:performers}) ?? undefined
}
function eventGame(row: EventRow) {
  return row.sports?.key === 'esports' && typeof row.game_name === 'string'
    ? row.game_name.trim().replace(/\s+/g, ' ') : ''
}

async function eventRevision(row: EventRow) {
  const source = JSON.stringify([row.title, row.leagues?.name, row.sports?.key, eventGame(row), row.starts_at, row.starts_at_tbd, row.status, row.venues?.name])
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(source))
  return Array.from(new Uint8Array(hash).slice(0, 8), n => n.toString(16).padStart(2, '0')).join('')
}

async function eventMeta(env: Env, id: string): Promise<Meta | null> {
  const rows = await supabaseSelect<EventRow & { event_competitors: EventPerformerRow[] }>(
    env,
    `events?id=eq.${encodeURIComponent(id)}&visibility=eq.public&select=id,canonical_event_id,custom_league_id,title,game_name:metadata->>videogame_name,starts_at,starts_at_tbd,status,kind,league_id,leagues(name),sports(key),venues(name,city,country),event_competitors(competitors(name,kind))&event_competitors.limit=20&limit=1`,
  )
  const row = rows?.[0]
  if (!row?.title) return null
  if (row.canonical_event_id) return { title: '', description: '', canonical: '', heading: '', summaryHtml: '', redirect: `${ORIGIN}/events/${row.canonical_event_id}` }
  if (row.league_id) row.league_id = canonicalLeagueId(row.league_id)
  const performers = row.event_competitors.flatMap((entry) =>
    entry.competitors?.name ? [{ name: entry.competitors.name, kind: entry.competitors.kind }] : [],
  )

  const league = row.leagues?.name ?? null
  const venue = row.venues?.name ?? null
  const status = ({ cancelled: 'Cancelled', canceled: 'Cancelled', postponed: 'Postponed', finished: 'Finished' } as Record<string,string>)[row.status ?? '']
  const when = status ? null : formatWhen(row.starts_at, row.starts_at_tbd)
  const context = [eventGame(row), league].filter(Boolean).join(' · ')
  const leaguePart = context ? ` (${context})` : ''
  const wherePart = venue ? ` at ${venue}` : ''

  const description = when
    ? `${row.title}${leaguePart} starts ${when}${wherePart}. See the start time in your local timezone and add it to your calendar with Silbo Sports.`
    : `${row.title}${leaguePart}${wherePart}. See the schedule and check for a confirmed start time with Silbo Sports.`

  const summaryHtml =
    // Lead with the literal question + answer ("What time is X? X starts …") so the crawlable copy
    // matches "what time is {event}" searches; the React page renders the same Q&A visibly.
    `<p>${escapeHtml(
      when
        ? `What time is ${row.title}? ${row.title} starts ${when}${wherePart}.`
        : `When is ${row.title}? The start time is still to be confirmed${wherePart}.`,
    )}</p>` +
    (league && row.league_id
      ? `<p>Competition: <a href="/leagues/${escapeHtml(row.league_id)}">${escapeHtml(league)}</a></p>`
      : league
        ? `<p>Competition: ${escapeHtml(league)}</p>`
        : '') +
    sportHubLink(row.sports?.key) +
    `<p>${escapeHtml(LOCAL_TIME_NOTE)}</p>`

  return {
    previewVersion: await eventRevision(row),
    title: `${row.title} — ${status || (when ? 'start time' : 'schedule')} | Silbo Sports`,
    description: status ? clamp(`${row.title}${leaguePart} — ${status}.`, 300) : clamp(description, 300),
    canonical: `${ORIGIN}/events/${id}`,
    heading: status ? row.title + " — " + status : when ? `${row.title} — ${when}` : row.title,
    summaryHtml: status ? `<p>${status}</p>` + sportHubLink(row.sports?.key) : summaryHtml,
    jsonLd: eventStructuredData(row, performers),
    noindex: !!row.custom_league_id || isPerishable(row.status, row.starts_at),
  }
}

type LeagueRow = { name: string | null; country: string | null; sports: { key: string | null } | null }

async function leagueMeta(env: Env, id: string): Promise<Meta | null> {
  const rows = await supabaseSelect<LeagueRow>(
    env,
    `leagues?id=eq.${encodeURIComponent(id)}&is_public=eq.true&select=name,country,sports(key)&limit=1`,
  )
  const row = rows?.[0]
  if (!row?.name) return null

  const events = await upcomingEvents(env, `league_id=in.(${expandLeagueIds([id]).map(encodeURIComponent).join(',')})`)
  const description = `${row.name} upcoming fixtures in your local timezone — ${
    events.length ? `next up: ${events[0].title}. ` : ''
  }Follow ${row.name}, see where to watch, and sync the schedule to your calendar with Silbo Sports.`

  const summaryHtml =
    `<p>${escapeHtml(`${row.name} fixtures and start times${row.country ? ` (${row.country})` : ''}.`)}</p>` +
    fixtureListHtml(events) +
    `<p>${escapeHtml(LOCAL_TIME_NOTE)}</p>` +
    sportHubLink(row.sports?.key)

  return {
    title: `${row.name} schedule & fixtures | Silbo Sports`,
    description: clamp(description, 300),
    canonical: `${ORIGIN}/leagues/${id}`,
    heading: `${row.name} schedule & fixtures`,
    summaryHtml,
    // A league with no upcoming fixtures (off-season, between rounds) is thin — keep it out of the
    // index but follow internal links so it re-enters naturally once fixtures land.
    noindex: events.length === 0,
  }
}

type CompetitorRow = {
  name: string | null
  kind: string | null
  country: string | null
  league_id: string | null
  leagues: { name: string | null } | null
  sports: { key: string | null } | null
  slots: { fixture: ListEventRow }[]
}

async function teamMeta(env: Env, id: string): Promise<Meta | null> {
  const nowIso = new Date(Date.now() - 3 * 3600_000).toISOString()
  // A competitor can have only one participation row per fixture. Filter before limiting the join.
  const rows = await supabaseSelect<CompetitorRow>(
    env,
    `competitors?id=eq.${encodeURIComponent(id)}&kind=neq.custom_team` +
      `&select=name,kind,country,league_id,leagues(name),sports(key),slots:event_competitors(fixture:events!inner(${LIST_SELECT}))` +
      `&slots.fixture.visibility=eq.public&slots.fixture.canonical_event_id=is.null&slots.fixture.status=neq.finished` +
      `&slots.fixture.starts_at=gte.${nowIso}&slots.order=fixture(starts_at).asc,event_id.asc&slots.limit=24&limit=1`,
  )
  const row = rows?.[0]
  if (!row?.name) return null

  const noun = row.kind === 'person' ? 'player' : 'team'
  const events = row.slots.map(({ fixture }) => fixture)
  const description = `${row.name} upcoming schedule in your local timezone${
    events.length ? ` — next up: ${events[0].title}.` : '.'
  } Follow ${row.name}, see where to watch, and sync every fixture to your calendar with Silbo Sports.`

  const leagueLink =
    row.league_id && row.leagues?.name
      ? `<p>Competes in <a href="/leagues/${escapeHtml(row.league_id)}">${escapeHtml(row.leagues.name)}</a>.</p>`
      : ''

  const summaryHtml =
    `<p>${escapeHtml(`${row.name} ${noun} schedule${row.country ? ` (${row.country})` : ''}.`)}</p>` +
    fixtureListHtml(events) +
    leagueLink +
    sportHubLink(row.sports?.key) +
    `<p>${escapeHtml(LOCAL_TIME_NOTE)}</p>`

  return {
    title: `${row.name} schedule & fixtures | Silbo Sports`,
    description: clamp(description, 300),
    canonical: `${ORIGIN}/teams/${id}`,
    heading: `${row.name} schedule`,
    summaryHtml,
    // No upcoming fixtures for this team/player → thin between seasons. Noindex,follow until the
    // next fixture syncs in (mirrors leagueMeta).
    noindex: events.length === 0,
  }
}

async function sportMeta(env: Env, key: string): Promise<Meta | null> {
  const info = SPORTS[key] ?? (SPORT_ALIASES[key] ? SPORTS[SPORT_ALIASES[key]] : undefined)
  if (!info) return null

  const events = await upcomingEvents(env, `sports.key=eq.${encodeURIComponent(info.canonical)}`, ',sports!inner(key)')
  const description = `${info.label} schedule and live times — ${info.flagship} and more in your local timezone.${
    events.length ? ` Next up: ${events[0].title}.` : ''
  } Follow teams and players, see where to watch, and sync to your calendar with Silbo Sports.`

  const summaryHtml =
    `<p>${escapeHtml(`${info.label} fixtures across ${info.flagship}, every start time in your local timezone.`)}</p>` +
    leagueLinksHtml(events) +
    `<p>Upcoming ${escapeHtml(info.label.toLowerCase())} fixtures:</p>` +
    fixtureListHtml(events) +
    sportEditorialHtml(info.canonical) +
    `<p>${escapeHtml(LOCAL_TIME_NOTE)}</p>`

  return {
    title: `${info.label} schedule & live times | Silbo Sports`,
    description: clamp(description, 300),
    canonical: `${ORIGIN}/sports/${key}`,
    heading: `${info.label} schedule & live times`,
    summaryHtml,
  }
}

// --- helpers ----------------------------------------------------------------

async function supabaseSelect<T>(env: Env, path: string): Promise<T[] | null> {
  if (!env.SUPABASE_URL || !env.SUPABASE_PUBLISHABLE_KEY) throw new Error('Public schedule service unavailable')
  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/${path}`, {
    signal: AbortSignal.timeout(5000),
    headers: {
      apikey: env.SUPABASE_PUBLISHABLE_KEY,
      authorization: `Bearer ${env.SUPABASE_PUBLISHABLE_KEY}`,
      accept: 'application/json',
    },
  })
  if (!res.ok) throw new Error('Public schedule read failed')
  return (await res.json()) as T[]
}

async function blogMeta(env: Env, slug: string): Promise<Meta | null> {
  if (!/^[a-z0-9-]+$/.test(slug)) return null
  const rows = await supabaseSelect<{ title: string; dek: string | null; seo_description: string | null; body_markdown: string; author: string | null; published_at: string; updated_at: string }>(env, `blog_posts?slug=eq.${encodeURIComponent(slug)}&status=eq.published&published_at=lte.${new Date().toISOString()}&select=title,dek,seo_description,body_markdown,author,published_at,updated_at&limit=1`)
  const post = rows?.[0]
  if (!post) return null
  const description = post.seo_description || post.dek || post.title
  return { title: `${post.title} | Silbo Sports`, description, canonical: `${ORIGIN}/blog/${slug}`, heading: post.title, jsonLdId: 'jsonld-blog-article',
    summaryHtml: (post.dek ? `<p>${escapeHtml(post.dek)}</p>` : '') + articleHtml(post.body_markdown),
    jsonLd: { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: post.title, description, datePublished: post.published_at, dateModified: post.updated_at, ...(post.author ? { author: { '@type': post.author === 'Silbo Sports' ? 'Organization' : 'Person', name: post.author } } : {}), publisher: { '@type': 'Organization', name: 'Silbo Sports', url: ORIGIN }, mainEntityOfPage: `${ORIGIN}/blog/${slug}` },
  }
}

// A fixture is perishable once it has finished, or once its start time is comfortably in the past
// (covers events whose status never flips). The grace window matches the app's 3h "still live" lane
// with headroom for long formats.
function isPerishable(status: string | null, startsAt: string | null): boolean {
  if (status === 'finished') return true
  if (!startsAt) return false
  const t = new Date(startsAt).getTime()
  return Number.isFinite(t) && t < Date.now() - 6 * 3600_000
}

function formatWhen(iso: string | null, tbd: boolean | null): string | null {
  if (!iso || tbd) return null
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'UTC',
    timeZoneName: 'short',
  }).format(date)
}

function clamp(value: string, max: number): string {
  return value.length <= max ? value : `${value.slice(0, max - 1).trimEnd()}…`
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function escapeJsonScript(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c')
}

// The image endpoint accepts only canonical public IDs. No visitor credentials, text,
// URLs or private sharing tokens are ever used to build a poster.
async function entityPoster(request: Request, env: Env, path: string, ctx?: { waitUntil: (p: Promise<unknown>) => void }) {
  const [kind, id] = path.slice(1).split('/') as [PosterData['kind'], string]
  const cache = typeof caches === 'undefined' ? undefined : (caches as CacheStorage & { default?: Cache }).default
  const result = (res: Response) => request.method === 'HEAD' ? new Response(null, res) : res
  const asset = (file: string) => env.ASSETS.fetch(new Request(ORIGIN + file))
  let sport = 'home'
  try {
    let data: PosterData | undefined
    let revision = ''
    if (kind === 'events') {
      const [row] = await supabaseSelect<EventRow>(env,
        `events?id=eq.${id}&visibility=eq.public&canonical_event_id=is.null&select=title,game_name:metadata->>videogame_name,starts_at,starts_at_tbd,status,custom_league_id,leagues(name),sports(key),venues(name)&limit=1`) ?? []
      if (row?.custom_league_id) return result(await asset(previewRoot + '/community.jpg'))
      if (row?.title) revision = await eventRevision(row)
      if (row?.title) data = {
        kind, sport: CANON_TO_ROUTE[row.sports?.key ?? ''] ?? 'home', title: row.title,
        competition: row.leagues?.name, game: eventGame(row), start: row.starts_at, tbd: row.starts_at_tbd, status: row.status,
      }
    } else {
      const query = kind === 'teams'
        ? `competitors?id=eq.${id}&kind=neq.custom_team&select=name,sports(key),leagues(name)&limit=1`
        : `leagues?id=eq.${id}&is_public=eq.true&select=name,sports(key)&limit=1`
      const [row] = await supabaseSelect<CompetitorRow>(env, query) ?? []
      if (row?.name) data = { kind, title: row.name, competition: row.leagues?.name, sport: CANON_TO_ROUTE[row.sports?.key ?? ''] ?? 'home' }
    }
    if (!data) return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } })
    // Recheck public visibility before serving cached art. Never key on arbitrary query strings.
    const cacheKey = new Request(ORIGIN + previewRoot + path + '.png?v=' + revision)
    const hit = await cache?.match(cacheKey)
    if (hit) return result(hit)
    sport = data.sport
    const { renderPreview } = await import('./preview-render')
    const png = await renderPreview(data, asset)
    const response = new Response(new Uint8Array(png), { headers: {
      'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=300, s-maxage=3600',
      'X-Content-Type-Options': 'nosniff',
    } })
    if (cache && ctx) ctx.waitUntil(cache.put(cacheKey, response.clone()))
    return result(response)
  } catch {
    console.warn('Serving fallback programme poster', kind)
    return result(await asset(previewRoot + '/' + sport + '.jpg'))
  }
}
