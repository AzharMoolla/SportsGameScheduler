import { test, expect } from '@playwright/test'

const fixtures = [
  { id: '11111111-1111-4111-8111-111111111111', title: 'New England Patriots vs Minnesota Vikings', starts_at: '2026-12-11T01:15:00Z', status: 'finished', metadata: { result: { home_score: 9, away_score: 10, home_team: 'New England Patriots', away_team: 'Minnesota Vikings' } } },
  { id: '22222222-2222-4222-8222-222222222222', title: 'Army vs Navy', starts_at: '2026-12-13T12:00:00Z', status: 'live', metadata: {} },
  { id: '33333333-3333-4333-8333-333333333333', title: 'Players Series Perth', starts_at: '2027-01-07T00:00:00Z', status: 'scheduled', metadata: {}, golf: true },
].map(row => ({ ...row, starts_at_tbd: false, provider_key: 'thesportsdb', league_id: '44444444-4444-4444-8444-444444444444', leagues: { name: row.golf ? 'PGA Tour of Australasia' : 'NFL', logo_url: null }, sports: { key: row.golf ? 'golf' : 'american_football' }, venues: null, kind: 'match', updated_at: '2026-12-13T16:00:00Z', version: 1 }))

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-13T17:00:00Z'))
  await page.route('**/rest/v1/**', route => {
    const url = new URL(route.request().url())
    const rows = url.pathname.endsWith('/events') ? fixtures : url.pathname.endsWith('/leagues') ? [{ id: fixtures[0].league_id, name: 'NFL', country: 'USA', logo_url: null, sports: { key: 'american_football' } }] : []
    return route.fulfill({ json: rows })
  })
})

test('all saved shows archives and full date-only dates; range filters retain live games', async ({ page }) => {
  await page.addInitScript(events => {
    localStorage.setItem('mp.onboarded', '1')
    localStorage.setItem('mp.prefs', JSON.stringify({ timezone: 'America/Toronto', locale: 'en', themeMode: 'broadcast' }))
    localStorage.setItem('mp.follows', JSON.stringify(events.map(id => ({ targetType: 'event', targetId: id, intent: 'watch' }))))
  }, [...fixtures.map(event => event.id), '55555555-5555-4555-8555-555555555555'])
  await page.goto('/my-schedule')
  const review = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Review schedule', exact: true }) })
  await expect(review.getByText('New England Patriots vs Minnesota Vikings', { exact: true })).toBeVisible()
  await expect(review.getByText(/Thu, Jan 7, 2027/)).toBeVisible()
  await expect(review.getByText('Time TBD', { exact: true })).toBeVisible()
  await expect(page.getByText('Saved event currently unavailable', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Today', exact: true }).click()
  await expect(review.getByText('Army vs Navy', { exact: true })).toBeVisible()
  await page.getByRole('checkbox', { name: 'Upcoming & live only' }).check()
  await expect(review.getByText('Army vs Navy', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Next 7 Days', exact: true }).click()
  await expect(review.getByText('Players Series Perth', { exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'All saved', exact: true }).click()
  await page.getByRole('checkbox', { name: 'Upcoming & live only' }).uncheck()
  await expect(review.getByText('New England Patriots vs Minnesota Vikings', { exact: true })).toBeVisible()
})

test('card actions align independently of results and keep their position after saving', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('mp.onboarded', '1'))
  await page.goto('/sports/football')
  const actions = page.getByRole('group', { name: /^Actions for / })
  await expect(actions).toHaveCount(3)
  for (const width of [1440, 1024, 768, 390]) {
    await page.setViewportSize({ width, height: 1000 })
    const boxes = await actions.evaluateAll(nodes => nodes.map(node => { const r = node.getBoundingClientRect(); return { x: r.x, right: r.right } }))
    expect(Math.max(...boxes.map(box => box.x)) - Math.min(...boxes.map(box => box.x))).toBeLessThan(2)
    expect(boxes.every(box => box.right <= width)).toBe(true)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }
  await page.setViewportSize({ width: 1440, height: 1000 })
  const save = actions.first().getByRole('button', { name: 'Add to schedule', exact: true })
  const before = await save.boundingBox()
  await save.click()
  const after = await actions.first().getByRole('button', { name: 'Added!', exact: true }).boundingBox()
  expect(Math.abs((before?.x ?? 0) - (after?.x ?? 0))).toBeLessThan(2)
  expect(Math.abs((before?.width ?? 0) - (after?.width ?? 0))).toBeLessThan(2)
})
