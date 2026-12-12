import { expect, it } from 'vitest'
import worker from '../../worker/index'
import { LEAGUE_ALIASES } from '../../src/lib/leagueIdentity'

it('redirects every reviewed old league URL before doing any asset or database reads', async () => {
  for (const [alias, canonical] of Object.entries(LEAGUE_ALIASES)) {
    const result = await worker.fetch(new Request(`https://silbosports.com/leagues/${alias}?from=saved`), {
      ASSETS: { fetch: async () => { throw new Error('Alias redirect must not need the asset server') } },
      SUPABASE_URL: '', SUPABASE_PUBLISHABLE_KEY: '',
    })
    expect(result.status).toBe(308)
    expect(result.headers.get('location')).toBe(`https://silbosports.com/leagues/${canonical}?from=saved`)
  }
})
