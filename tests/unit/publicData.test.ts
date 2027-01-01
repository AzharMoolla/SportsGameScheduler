import { afterEach, expect, it, vi } from 'vitest'
import worker from '../../worker/index'
import { stableQuery } from '../../worker/public-data'
import { edgeCachedPath } from '../../src/lib/publicData'

const env = { ASSETS: { fetch: async () => { throw new Error('no asset read expected') } }, SUPABASE_URL: 'https://db.test', SUPABASE_PUBLISHABLE_KEY: 'public' }
const base = 'https://db.test/rest/v1/'
afterEach(() => vi.unstubAllGlobals())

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
