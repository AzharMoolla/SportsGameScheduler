import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { expect, it, vi } from 'vitest'

function worker(response: Response | null, cached: Response | undefined) {
  const listeners: Record<string, (event: unknown) => void> = {}
  const put = vi.fn()
  const match = vi.fn(async () => cached)
  vm.runInNewContext(readFileSync('public/sw.js', 'utf8'), {
    self: { addEventListener: (name: string, callback: (event: unknown) => void) => { listeners[name] = callback }, location: { origin: 'https://silbosports.com' } },
    caches: { match, open: async () => ({ put }) },
    fetch: async () => { if (!response) throw new Error('offline'); return response }, URL, Response,
  })
  return { put, navigate: async (path: string) => {
    let result: Promise<Response> | undefined
    const pending: Promise<unknown>[] = []
    listeners.fetch({ request: { method: 'GET', mode: 'navigate', url: `https://silbosports.com${path}` }, respondWith: (value: Promise<Response>) => { result = value }, waitUntil: (value: Promise<unknown>) => { pending.push(value) } })
    const resolved = await result
    await Promise.all(pending)
    return resolved!
  } }
}
it('returns a useful response when offline with no shell cached', async () => {
  const response = await worker(null, undefined).navigate('/my-schedule')
  expect(response.status).toBe(503)
  expect(await response.text()).toContain('Reconnect')
  expect(response.headers.get('Cache-Control')).toBe('no-store')
})
it('uses the home shell offline and never replaces it with private, error or event pages', async () => {
  const cached = new Response('home shell')
  expect(await (await worker(null, cached).navigate('/events/one')).text()).toBe('home shell')
  for (const [path, response] of [['/events/one', new Response('event')], ['/', new Response('error', { status: 500 })], ['/', new Response('private', { headers: { 'Cache-Control': 'private, no-store' } })]] as const) {
    const harness = worker(response, undefined)
    await harness.navigate(path)
    expect(harness.put).not.toHaveBeenCalled()
  }
  const home = worker(new Response('new home'), undefined)
  await home.navigate('/')
  expect(home.put).toHaveBeenCalledOnce()
})
