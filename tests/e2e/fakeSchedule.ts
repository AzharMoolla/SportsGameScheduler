import type { Page } from '@playwright/test'

/** Answers every public read with a small upcoming schedule, so no test needs the live database. */
export async function fakeSchedule(page: Page) {
  const at = (hours: number) => new Date(Date.now() + hours * 3600_000).toISOString()
  const events = [
    ['soccer', 'Premier League', 'Arsenal vs Chelsea', 1],
    ['american_football', 'NFL', 'Buffalo Bills vs Miami Dolphins', 2],
  ].map(([sport, league, title, n]) => ({
    id: `aaaaaaaa-000${n}-4444-8888-bbbbbbbbbbbb`, title, starts_at: at(20 + Number(n)), starts_at_tbd: false,
    status: 'scheduled', kind: 'match', provider_key: 'thesportsdb', metadata: {}, version: 1, updated_at: at(0),
    league_id: `cccccccc-000${n}-4444-8888-bbbbbbbbbbbb`, leagues: { name: league, logo_url: null },
    sports: { key: sport }, venues: null, home_competitor_id: null, away_competitor_id: null, round: null,
  }))
  const watchLinks = [{
    provider_key: 'nfl_game_pass_dazn', label: 'NFL Game Pass on DAZN', event_id: null, league_id: null,
    country_codes: ['CA', 'DE'], sport_keys: ['american_football', 'football', 'nfl'], link_kind: 'official',
    url: 'https://www.dazn.com/', priority: 18, starts_at: null, ends_at: null, watch_providers: null,
  }]
  await page.route('**/rest/v1/**', route => {
    const url = new URL(route.request().url())
    const sport = url.searchParams.get('sports.key')?.replace('eq.', '')
    const id = url.searchParams.get('id')?.replace('eq.', '')
    // World Cup reads fall back to the bundled matches; "recent" reads (starts_at=lt.) are empty.
    const upcoming = !url.searchParams.has('leagues.provider_key')
      && !url.searchParams.getAll('starts_at').some(value => value.startsWith('lt.') && Date.parse(value.slice(3)) <= Date.now() + 1000)
    const rows = url.pathname.endsWith('/events') && upcoming ? events.filter(event => (!sport || event.sports.key === sport) && (!id || event.id === id))
      : url.pathname.endsWith('/watch_links') && url.searchParams.get('event_id') === 'is.null' ? watchLinks
        : []
    return route.fulfill({ json: rows })
  })
}
