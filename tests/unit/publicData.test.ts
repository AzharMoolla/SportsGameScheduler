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
