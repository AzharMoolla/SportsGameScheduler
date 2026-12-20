import { watchBrandStyle } from '../../src/lib/watchBrand'
import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

async function mockLoadedSchedule(page: Page, sportKey: 'soccer' | 'motorsport') {
  const now = '2026-12-13T17:00:00.000Z'
  await page.clock.setFixedTime(new Date(now))
  const league = {
    id: '44444444-4444-4444-8444-444444444444',
    name: sportKey === 'soccer' ? 'Premier League' : 'Formula 1',
    country: null, logo_url: null, sports: { key: sportKey },
  }
  const event = {
    id: '11111111-1111-4111-8111-111111111111',
    title: sportKey === 'soccer' ? 'Arsenal vs Chelsea' : 'Monaco Grand Prix - Race',
    starts_at: '2026-12-14T18:00:00Z', starts_at_tbd: false,
    status: 'scheduled', kind: sportKey === 'soccer' ? 'match' : 'race',
    provider_key: 'thesportsdb', metadata: {}, league_id: league.id, leagues: league,
    sports: league.sports, venues: null, updated_at: now,
  }
  const participants = sportKey === 'soccer' ? ['Arsenal', 'Chelsea'].map((name, index) => ({
    event_id: event.id, role: index === 0 ? 'home' : 'away',
    competitors: {
      id: index === 0 ? '22222222-2222-4222-8222-222222222222' : '33333333-3333-4333-8333-333333333333',
      name, country: 'England', kind: 'team', logo_url: null,
    },
  })) : []
  // Only the upcoming query gets this future fixture; recent and optional reads are empty.
  await page.route('**/rest/v1/**', route => {
    const url = new URL(route.request().url())
    const sameSport = url.searchParams.get('sports.key') === `eq.${sportKey}`
    const rows = url.pathname.endsWith('/leagues') && sameSport ? [league]
      : url.pathname.endsWith('/events') && sameSport && url.searchParams.get('starts_at') === `gte.${now}` ? [event]
        : url.pathname.endsWith('/event_competitors') && url.searchParams.get('event_id') === `in.(${event.id})` ? participants
          : []
    return route.fulfill({ json: rows })
  })
}

for (const themeMode of ['broadcast', 'program']) {
  for (const route of ['/sports/soccer', '/sports/motorsport']) {
    test(`${route} fixture text passes contrast in ${themeMode}`, async ({ page }) => {
      await mockLoadedSchedule(page, route.endsWith('soccer') ? 'soccer' : 'motorsport')
      await page.addInitScript(mode => {
        localStorage.setItem('mp.onboarded', '1')
        localStorage.setItem('mp.prefs', JSON.stringify({ themeMode: mode }))
      }, themeMode)
      await page.goto(route)
      if (route.endsWith('soccer')) await expect(page.getByRole('button', { name: /expand details for/i }).first()).toBeVisible()
      else await expect(page.getByText(/race weekends? upcoming/)).toBeVisible()
      await page.evaluate(() => document.fonts.ready)
      const result = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze()
      expect(result.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.html) }))).toEqual([])
      // Background artwork can produce incomplete automated results; this is not AA certification.
    })
  }
}

// Keep this check independent of regional rights and the current fixture window.
for (const themeMode of ['broadcast', 'program']) {
  test(`Telemundo badge passes contrast in ${themeMode}`, async ({ page }) => {
    await page.addInitScript(mode => {
      localStorage.setItem('mp.onboarded', '1')
      localStorage.setItem('mp.prefs', JSON.stringify({ themeMode: mode }))
    }, themeMode)
    const badge = watchBrandStyle({ countryMatched: true, key: 'telemundo', name: 'Telemundo Deportes', href: '', affiliate: false, source: 'catalog', priority: 2 })
    await page.goto('/')
    await expect(page.getByRole('banner')).toBeVisible()
    await page.evaluate(({ label, className }) => {
      const link = document.createElement('a')
      link.id = 'contrast-provider'
      link.className = 'watch-provider-badge watch-link-motion inline-flex font-mono text-[10px] font-black ' + className
      link.style.cssText = 'position:fixed;top:10px;left:10px;z-index:9999'
      link.appendChild(document.createElement('span')).textContent = label
      document.body.appendChild(link)
    }, badge)
    await expect(page.locator('#contrast-provider')).toHaveText('TEL')
    const result = await new AxeBuilder({ page }).include('#contrast-provider').withRules(['color-contrast']).analyze()
    expect(result.violations).toEqual([])
    expect(result.passes.some(check => check.id === 'color-contrast')).toBe(true)
  })
}
