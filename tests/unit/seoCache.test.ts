import { afterEach, expect, it, vi } from 'vitest'
import worker from '../../worker/index'

afterEach(() => vi.unstubAllGlobals())

it('keeps public HTML and its asset references within the same Worker release', async () => {
  const cached = new Map<string, Response>()
  vi.stubGlobal('caches', { default: {
    match: (key: Request) => Promise.resolve(cached.get(key.url)?.clone()),
    put: async (key: Request, response: Response) => { cached.set(key.url, response) },
  } })
  vi.stubGlobal('HTMLRewriter', class {
    on() { return this }
    transform(response: Response) { return response }
  })
  const backend = vi.fn(async () => Response.json([{
    title: 'Match guide', dek: null, seo_description: null, body_markdown: 'Fixture notes',
    published_at: '2026-12-27T12:00:00Z', updated_at: '2026-12-27T12:00:00Z', author: null,
  }]))
  vi.stubGlobal('fetch', backend)
  const request = new Request('https://silbosports.com/blog/match-guide')
  const render = async (version: string) => {
    const pending: Promise<unknown>[] = []
    const response = await worker.fetch(request, {
      SUPABASE_URL: 'https://supabase.example.test',
      SUPABASE_PUBLISHABLE_KEY: 'publishable-test',
      CF_VERSION_METADATA: { id: version },
      ASSETS: { fetch: async () => new Response(`<script type="module" src="/assets/index-${version}.js"></script>`, {
        headers: { 'content-type': 'text/html' },
      }) },
    }, { waitUntil: job => pending.push(job) })
    await Promise.all(pending)
    return response
  }

  const original = await render('release1')
  expect(await original.text()).toContain('index-release1.js')
  const reused = await render('release1')
  expect(reused.headers.get('X-Silbo-SEO-Cache')).toBe('HIT')
  expect(await reused.text()).toContain('index-release1.js')
  const current = await render('release2')
  expect(current.headers.get('X-Silbo-SEO-Cache')).toBe('MISS')
  expect(await current.text()).toContain('index-release2.js')
  expect(backend).toHaveBeenCalledTimes(2)
})
