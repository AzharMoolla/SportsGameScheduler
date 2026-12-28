import { describe, expect, it, vi } from 'vitest'
import { previewFor, sportPosters } from '../../scripts/preview-policy'
import { posterDate, posterText, type PosterData } from '../../worker/preview-layout'
import worker from '../../worker/index'

const fixture: PosterData = { sport: 'soccer', kind: 'events', title: 'Montréal vs São Paulo', start: '2026-03-08T23:15:00-04:00' }

describe('programme link previews', () => {
  it('uses a unique poster for every supported sport and protects private links', () => {
    const posters = Object.keys(sportPosters).map(k => previewFor('/sports/' + k).image)
    expect(new Set(posters).size).toBe(19)
    expect(previewFor('/s/private-token')).toEqual(previewFor('/custom-leagues'))
    expect(previewFor('/my-schedule').image).toContain('/schedule.jpg')
    expect(previewFor('/account#discord=secret')).toEqual(previewFor('/account'))
    expect(previewFor('/exports?mode=sync').image).toContain('/calendar.jpg')
    expect(previewFor('/discord').image).toContain('/discord.jpg')
    expect(previewFor('/admin').image).toContain('/account.jpg')
    expect(previewFor('/sports/constructor')).toEqual(previewFor('/'))
  })
  it('labels times unambiguously and never publishes an unconfirmed kickoff', () => {
    expect(posterDate(fixture)).toBe('Mar 9, 2026  /  03:15 UTC')
    expect(posterDate({ ...fixture, tbd: true })).toContain('Time TBD')
    expect(posterDate({ ...fixture, start: null })).toBe('Date to be confirmed')
    expect(posterDate({ ...fixture, status: 'cancelled' })).toBe('Cancelled')
    expect(posterDate({ ...fixture, status: 'postponed' })).toBe('Postponed')
  })
  it('names both game and competition on esports links', () => {
    const data = { ...fixture, competition: 'IESF World Championship', game: 'Counter-Strike' }
    const poster = posterText({ ...data, sport: 'esports' }, {})
    expect(poster).toContain('COUNTER-STRIKE')
    expect(poster).toContain('IESF WORLD CHAMPIONSHIP')
    expect(posterText({ ...data, sport: 'soccer' }, {})).not.toContain('COUNTER-STRIKE')
  })
  it('escapes artwork text and bounds long fields', () => {
    const svg = posterText({ ...fixture, competition: 'Ligue <test> & Cup' }, {})
    expect(svg).toContain('MONTRÉAL')
    expect(svg.replace(/<[^>]+>/g, ' ').replace(/ +/g, ' ')).toContain('SÃO PAULO')
    expect(svg).toContain('&lt;TEST&gt; &amp; CUP')
    expect(posterText({ ...fixture, title: 'a '.repeat(300) }, {}).match(/<text /g)?.length).toBeLessThanOrEqual(7)
  })
  it('rejects invalid image IDs before serving assets or querying public records', async () => {
    const res = await worker.fetch(new Request('https://silbosports.com/previews/programme-1/events/private.png'), {
      ASSETS: { fetch: async () => { throw Error('unexpected request') } },
      SUPABASE_URL: '', SUPABASE_PUBLISHABLE_KEY: '',
    })
    expect(res.status).toBe(404)
  })
  it('reads a public event and its scoped performer names in a single call', async () => {
    const id = 'cdfd0498-ac62-408d-8372-09ce61463a8f'
    const read = vi.fn<typeof fetch>(async () => Response.json([{
      id, title: 'Cup final', starts_at: new Date(Date.now() + 86_400_000).toISOString(),
      venues: { name: 'Rink', country: 'CA' },
      event_competitors: [{ competitors: { name: 'Edmonton', kind: 'team' } }, { competitors: null }],
    }]))
    const tags: string[] = []
    class TestRewriter {
      on(selector: string, handler: { element: (el: { append: (html: string) => void }) => void }) {
        if (selector === 'head') handler.element({ append: html => tags.push(html) })
        return this
      }
      transform(response: Response) { return response }
    }
    vi.stubGlobal('fetch', read)
    vi.stubGlobal('HTMLRewriter', TestRewriter)
    try {
      const response = await worker.fetch(new Request('https://silbosports.com/events/' + id), {
        ASSETS: { fetch: async () => new Response('<html></html>', { headers: { 'Content-Type': 'text/html' } }) },
        SUPABASE_URL: 'https://database.example', SUPABASE_PUBLISHABLE_KEY: 'fixture-key',
      })
      expect(response.status).toBe(200)
      expect(read).toHaveBeenCalledTimes(1)
      const query = new URL(String(read.mock.calls[0]?.[0])).searchParams
      expect(query.get('visibility')).toBe('eq.public')
      expect(query.get('event_competitors.limit')).toBe('20')
      expect(query.get('select')).toContain('event_competitors(competitors(name,kind))')
      expect(tags).toHaveLength(1)
      expect(tags[0]).toContain('"competitor":[{"@type":"SportsTeam","name":"Edmonton"}]')
    } finally {
      vi.unstubAllGlobals()
    }
  })
})
