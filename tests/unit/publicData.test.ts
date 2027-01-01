import { afterEach, expect, it, vi } from 'vitest'
import worker from '../../worker/index'
import { stableQuery } from '../../worker/public-data'
import { edgeCachedPath } from '../../src/lib/publicData'
import { ACTIVITY_SNAPSHOT_MS } from '../../src/lib/publicActivity'

const env = { ASSETS: { fetch: async () => { throw new Error('no asset read expected') } }, SUPABASE_URL: 'https://db.test', SUPABASE_PUBLISHABLE_KEY: 'public' }
const base = 'https://db.test/rest/v1/'
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers() })

it('sends only anonymous public reads through the edge cache', () => {
  expect(edgeCachedPath('https://db.test', 'public', `${base}events?select=id`, { headers: { Authorization: 'Bearer public' } })).toBe('/api/data/events?select=id')
  // A visitor session, a write or a private table must always go straight to the database.
  expect(edgeCachedPath('https://db.test', 'public', `${base}events?select=id`, { headers: { Authorization: 'Bearer user-session' } })).toBeNull()
  expect(edgeCachedPath('https://db.test', 'public', `${base}events`, { method: 'POST' })).toBeNull()
  expect(edgeCachedPath('https://db.test', 'public', `${base}user_follows?select=id`)).toBeNull()
})

it('rounds "now" so visitors share one cached copy, and leaves other text alone', () => {
  const at = (s: string) => stableQuery(`?name=eq.Brighton+%26+Hove&starts_at=gte.2026-12-24T09%3A0${s}.123Z`)
  expect(at('1:07')).toBe(at('4%3A59'))
  expect(at('1:07')).toBe('?name=eq.Brighton+%26+Hove&starts_at=gte.2026-12-24T09:00:00.000Z')
  expect(stableQuery('?starts_at=eq.2026-12-24T09:01:07.123Z')).toContain('09:01:07.123Z')
})

it('serves allowed tables with the public key only and refuses the rest', async () => {
  const upstream = vi.fn<(url: URL, init: RequestInit) => Promise<Response>>(async () => Response.json([{ id: 1 }]))
  vi.stubGlobal('fetch', upstream)
  const ok = await worker.fetch(new Request('https://silbosports.com/api/data/events?select=id', { headers: { authorization: 'Bearer stolen' } }), env)
  expect(await ok.json()).toEqual([{ id: 1 }])
  expect(new Headers(upstream.mock.calls[0][1].headers).get('authorization')).toBe('Bearer public')
  for (const table of ['user_follows', 'constructor', 'rpc/anything']) {
    expect((await worker.fetch(new Request(`https://silbosports.com/api/data/${table}`), env)).status).not.toBe(200)
  }
  expect(upstream).toHaveBeenCalledTimes(1)
})

it('reuses an anonymous response, with independent keys for row and array formats', async () => {
  const entries = new Map<string, Response>()
  vi.stubGlobal('caches', { default: {
    match: async (key: Request) => entries.get(key.url)?.clone(),
    put: async (key: Request, response: Response) => { entries.set(key.url, response) },
  } })
  const upstream = vi.fn(async (_url: URL, init: RequestInit) => (
    new Headers(init.headers).get('accept') === 'application/vnd.pgrst.object+json'
      ? Response.json({ id: 1 }) : Response.json([{ id: 1 }])
  ))
  vi.stubGlobal('fetch', upstream)
  const url = 'https://silbosports.com/api/data/events?select=id'
  const first = await worker.fetch(new Request(url), env)
  const second = await worker.fetch(new Request(url), env)
  const single = await worker.fetch(new Request(url, { headers: { accept: 'application/vnd.pgrst.object+json' } }), env)
  expect(first.headers.get('X-Silbo-Data-Cache')).toBe('MISS')
  expect(second.headers.get('X-Silbo-Data-Cache')).toBe('HIT')
  expect(await second.json()).toEqual([{ id: 1 }])
  expect(await single.json()).toEqual({ id: 1 })
  expect(upstream).toHaveBeenCalledTimes(2)
})

it('falls through to a public origin when the edge cache lookup fails', async () => {
  const put = vi.fn()
  vi.stubGlobal('caches', { default: {
    match: async () => { throw new Error('cache unavailable') },
    put,
  } })
  vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 503 })))
  const response = await worker.fetch(new Request('https://silbosports.com/api/data/watch_links'), env)
  expect(response.status).toBe(503)
  expect(response.headers.get('Cache-Control')).toBe('no-store')
  expect(put).not.toHaveBeenCalled()
})

it('reuses a public activity page across cold edge locations and rejects arbitrary cache keys', async () => {
  vi.useFakeTimers().setSystemTime(new Date('2027-01-01T23:08:00Z'))
  vi.stubGlobal('caches', undefined)
  const slot = Math.floor(Date.now() / ACTIVITY_SNAPSHOT_MS)
  const root = 'https://silbosports.com/api/data/sport-activity?'
  let stored: { bytes: ArrayBuffer; customMetadata: Record<string, string> } | undefined
  const bucket = {
    get: vi.fn(async () => stored ? { body: new Response(stored.bytes).body!, customMetadata: stored.customMetadata } : null),
    put: vi.fn(async (_: string, bytes: ArrayBuffer, options: { customMetadata: Record<string, string> }) => {
      stored = { bytes, customMetadata: options.customMetadata }
    }),
  }
  const upstream = vi.fn<(url: URL, init: RequestInit) => Promise<Response>>(async () => Response.json([{ id: 'fixture' }]))
  vi.stubGlobal('fetch', upstream)
  const bindings = { ...env, PUBLIC_SCHEDULE_CACHE: bucket }
  const read = (offset: number, version = slot, rest = '') => worker.fetch(
    new Request(root + 'offset=' + offset + '&slot=' + version + rest, { headers: { Authorization: 'Bearer personal-session' } }),
    bindings,
  )
  const first = await read(1000)
  expect(first.headers.get('X-Silbo-Data-Cache')).toBe('MISS')
  const reused = await read(1000)
  expect(reused.headers.get('X-Silbo-Data-Cache')).toBe('R2-HIT')
  expect(await reused.json()).toEqual([{ id: 'fixture' }])
  expect((await read(2001)).status).toBe(400)
  expect((await read(1000, slot - 2)).status).toBe(400)
  expect((await read(1000, slot, '&limit=90000')).status).toBe(400)
  expect(upstream).toHaveBeenCalledTimes(1)
  const [query, init] = upstream.mock.calls[0]
  expect(query.pathname).toBe('/rest/v1/events')
  expect(query.searchParams.get('visibility')).toBe('eq.public')
  expect(query.searchParams.get('limit')).toBe('1000')
  expect(query.searchParams.get('offset')).toBe('1000')
  expect(new Headers(init.headers).get('authorization')).toBe('Bearer public')

  vi.setSystemTime(new Date(Date.now() + 4 * ACTIVITY_SNAPSHOT_MS))
  const rotated = await read(1000, slot + 4)
  expect(rotated.headers.get('X-Silbo-Data-Cache')).toBe('MISS')
  expect(upstream).toHaveBeenCalledTimes(2)
})

it('serves the public activity page from the database if R2 is unavailable', async () => {
  vi.stubGlobal('caches', undefined)
  const bucket = {
    get: vi.fn(async () => { throw new Error('R2 unavailable') }),
    put: vi.fn(async () => { throw new Error('R2 unavailable') }),
  }
  const upstream = vi.fn(async () => Response.json([{ id: 'fixture' }]))
  vi.stubGlobal('fetch', upstream)
  const slot = Math.floor(Date.now() / ACTIVITY_SNAPSHOT_MS)
  const response = await worker.fetch(
    new Request('https://silbosports.com/api/data/sport-activity?offset=0&slot=' + slot),
    { ...env, PUBLIC_SCHEDULE_CACHE: bucket },
  )
  expect(response.headers.get('X-Silbo-Data-Cache')).toBe('MISS')
  expect(await response.json()).toEqual([{ id: 'fixture' }])
  expect(upstream).toHaveBeenCalledTimes(1)
})
