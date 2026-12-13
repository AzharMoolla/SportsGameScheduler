import { expect, test } from 'vitest'
import worker from '../../../worker/index'

const env = (response: () => Response) => ({
  ASSETS: { fetch: async () => response() }, SUPABASE_URL: '', SUPABASE_PUBLISHABLE_KEY: '',
})

test('missing scripts return an uncached 404 instead of immutable SPA HTML', async () => {
  const response = await worker.fetch(new Request('https://silbosports.com/assets/Explore-old.js'), env(() => new Response('<html>shell</html>', { headers: { 'Content-Type': 'text/html', 'Cache-Control': 'immutable' } })))
  expect(response.status).toBe(404)
  expect(response.headers.get('cache-control')).toBe('no-store')
  expect(response.headers.get('content-type')).toBe('text/plain')
})

test('HTML revalidates while valid hashed scripts retain their immutable policy', async () => {
  const page = await worker.fetch(new Request('https://silbosports.com/explore'), env(() => new Response('shell', { headers: { 'Content-Type': 'text/html' } })))
  expect(page.headers.get('cache-control')).toBe('no-cache')
  const asset = await worker.fetch(new Request('https://silbosports.com/assets/Explore-current.js'), env(() => new Response('export {}', { headers: { 'Content-Type': 'application/javascript', 'Cache-Control': 'public, max-age=31536000, immutable' } })))
  expect(asset.headers.get('cache-control')).toContain('immutable')
  expect(await asset.text()).toBe('export {}')
})
