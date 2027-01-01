// Shared, short-lived cache in front of anonymous public schedule reads. Without it every page view
// re-downloads the same fixtures from Supabase, whose free plan allows 5 GB of egress a month.
// Uses only the publishable key, so row-level security still decides what can be read; requests
// carrying a visitor's session never come here (see src/lib/publicData.ts).
export const PUBLIC_DATA_PREFIX = '/api/data/'

// Seconds. Fixtures are refreshed every six hours at most, so five minutes adds no visible delay.
const TTL: Record<string, number> = {
  events: 300, event_competitors: 300, event_bouts: 300, broadcasts: 300, spotlight_events: 300,
  'rpc/public_sport_coverage': 900, watch_links: 3600, leagues: 3600, competitors: 3600,
}
const OBJECT = 'application/vnd.pgrst.object+json'

// "Now" differs on every request, which would make every URL unique. Round it to five minutes.
export function stableQuery(search: string): string {
  return search.replace(/\b(gte|gt|lte|lt)\.(\d{4}-\d\d-\d\dT\d\d(?::|%3A)\d\d(?::|%3A)\d\d\.(?!999)\d{3}Z)/gi,
    (_, op: string, iso: string) => `${op}.${new Date(Math.floor(Date.parse(iso.replace(/%3A/gi, ':')) / 300_000) * 300_000).toISOString()}`)
}

export async function publicData(request: Request, env: { SUPABASE_URL: string; SUPABASE_PUBLISHABLE_KEY: string }, url: URL, ctx?: { waitUntil: (p: Promise<unknown>) => void }): Promise<Response> {
  const table = url.pathname.slice(PUBLIC_DATA_PREFIX.length)
  const ttl = Object.hasOwn(TTL, table) ? TTL[table] : 0
  const refuse = (status: number) => new Response(null, { status, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } })
  if (!ttl || request.method !== 'GET' || url.search.length > 12_000) return refuse(404)
  const upstream = new URL(`${env.SUPABASE_URL}/rest/v1/${table}`)
  try { upstream.search = stableQuery(url.search) } catch { return refuse(400) }
  const single = request.headers.get('accept') === OBJECT
  const cache = typeof caches === 'undefined' ? undefined : (caches as CacheStorage & { default?: Cache }).default
  const format = single ? 'object' : 'array'
  const key = new Request(url.origin + '/api/data-cache/v2/' + format + '/' + table + upstream.search)
  const hit = await cache?.match(key).catch(() => undefined)
  if (hit) {
    const response = new Response(hit.body, hit)
    response.headers.set('X-Silbo-Data-Cache', 'HIT')
    return response
  }
  let res: Response
  try {
    res = await fetch(upstream, { signal: AbortSignal.timeout(10_000), headers: {
      apikey: env.SUPABASE_PUBLISHABLE_KEY, authorization: `Bearer ${env.SUPABASE_PUBLISHABLE_KEY}`, accept: single ? OBJECT : 'application/json',
    } })
  } catch { return refuse(502) }
  if (res.status !== 200) return new Response(res.body, { status: res.status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } })
  const response = new Response(res.body, { headers: {
    'Content-Type': res.headers.get('content-type') ?? 'application/json', 'Cache-Control': `public, max-age=60, s-maxage=${ttl}`,
    'X-Robots-Tag': 'noindex', 'X-Content-Type-Options': 'nosniff', 'X-Silbo-Data-Cache': 'MISS',
  } })
  if (cache) {
    const job = cache.put(key, response.clone()).catch(() => {})
    if (ctx) ctx.waitUntil(job); else await job
  }
  return response
}
