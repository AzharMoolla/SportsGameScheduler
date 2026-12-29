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

it('renders team fixture metadata with one scoped database request', async () => {
  const teamId = 'cfffcd27-a729-4bbf-9fbe-66ae20ddd37f'
  const fixture = {
    id: 'e37a165e-a0e4-4c88-842d-289bc1168431', title: 'Arsenal vs Example City',
    starts_at: '2027-01-02T15:00:00Z', starts_at_tbd: false,
    league_id: null, leagues: null, venues: { name: 'Example Stadium' },
  }
  let summary = ''
  vi.stubGlobal('HTMLRewriter', class {
    on(selector: string, handler: { element: (el: { setInnerContent: (html: string) => void }) => void }) {
      if (selector === '#root') handler.element({ setInnerContent: html => { summary = html } })
      return this
    }
    transform(response: Response) { return response }
  })
  const backend = vi.fn(async (url: string) => {
    const { pathname, searchParams } = new URL(url)
    expect(pathname).toBe('/rest/v1/competitors')
    expect(searchParams.get('id')).toBe(`eq.${teamId}`)
    expect(searchParams.get('kind')).toBe('neq.custom_team')
    expect(searchParams.get('slots.fixture.visibility')).toBe('eq.public')
    expect(searchParams.get('slots.fixture.canonical_event_id')).toBe('is.null')
    expect(searchParams.get('slots.fixture.status')).toBe('neq.finished')
    expect(searchParams.get('slots.fixture.starts_at')).toMatch(/^gte\./)
    expect(searchParams.get('slots.order')).toBe('fixture(starts_at).asc,event_id.asc')
    expect(searchParams.get('slots.limit')).toBe('24')
    return Response.json([{
      name: 'Arsenal', kind: 'team', country: 'GB', league_id: null,
      leagues: null, sports: { key: 'soccer' }, slots: [{ fixture }],
    }])
  })
  vi.stubGlobal('fetch', backend)
  const response = await worker.fetch(new Request(`https://silbosports.com/teams/${teamId}`), {
    SUPABASE_URL: 'https://supabase.example.test',
    SUPABASE_PUBLISHABLE_KEY: 'publishable-test',
    ASSETS: { fetch: async () => new Response('<div id="root"></div>', { headers: { 'content-type': 'text/html' } }) },
  })
  expect(response.status).toBe(200)
  expect(summary).toContain(fixture.title)
  expect(summary).toContain(fixture.venues.name)
  expect(summary).toContain(`/events/${fixture.id}`)
  expect(backend).toHaveBeenCalledTimes(1)
})
