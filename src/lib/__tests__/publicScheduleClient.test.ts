import { afterEach, expect, test, vi } from 'vitest'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

test('public schedule pages use the edge cache and fall back with only the publishable key', async () => {
  const url = 'https://silbo-test.supabase.co'
  const key = 'test-publishable-key'
  vi.stubEnv('VITE_SUPABASE_URL', url)
  vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', key)
  const fetch = vi.fn<typeof globalThis.fetch>()
    .mockResolvedValueOnce(new Response(null, { status: 502 }))
    .mockResolvedValueOnce(Response.json([{ id: 'fixture' }]))
  vi.stubGlobal('window', { location: { hostname: 'silbosports.com' } })
  vi.stubGlobal('fetch', fetch)

  const { getPublicScheduleClient } = await import('../supabase')
  const client = await getPublicScheduleClient()
  if (!client) throw new Error('Expected configured schedule client')
  const { data, error } = await client.from('events').select('id').range(1000, 1999)

  expect(error).toBeNull()
  expect(data).toEqual([{ id: 'fixture' }])
  expect(fetch).toHaveBeenCalledTimes(2)
  expect(fetch.mock.calls[0][0]).toBe('/api/data/events?select=id&offset=1000&limit=1000')
  expect(fetch.mock.calls[0][1]?.credentials).toBe('omit')
  expect(new Headers(fetch.mock.calls[0][1]?.headers).has('authorization')).toBe(false)
  expect(fetch.mock.calls[1][0]).toBe(url + '/rest/v1/events?select=id&offset=1000&limit=1000')
  expect(new Headers(fetch.mock.calls[1][1]?.headers).get('authorization')).toBe('Bearer ' + key)
})
