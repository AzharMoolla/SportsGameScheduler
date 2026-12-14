import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-13T17:00:00Z'))
  await page.route('**/rest/v1/**', route => {
    const path = new URL(route.request().url()).pathname
    const baseball = page.url().includes('/baseball')
    const sports = { key: baseball ? 'baseball' : 'athletics' }
    const league = {
      id: '44444444-4444-4444-8444-444444444444',
      name: baseball ? 'MLB' : 'World Athletics Indoor Tour', logo_url: null, sports,
    }
    const event = {
      id: '11111111-1111-4111-8111-111111111111', sports, league_id: league.id, leagues: league,
      title: baseball ? 'Toronto Blue Jays vs New York Yankees' : 'Indoor Grand Prix',
      starts_at: '2026-12-14T18:00:00Z', starts_at_tbd: false, status: 'scheduled',
      kind: baseball ? 'match' : 'meeting', metadata: {}, venues: null, version: 1,
    }
    if (baseball && path.endsWith('/event_competitors')) {
      return route.fulfill({ json: [{
        event_id: event.id, role: 'home',
        competitors: { id: '22222222-2222-4222-8222-222222222222', name: 'Toronto Blue Jays', kind: 'team' },
      }] })
    }
    return route.fulfill({ json: path.endsWith('/events') ? [event] : path.endsWith('/leagues') ? [league] : [] })
  })
})

test('track keeps its yellow time block and usable actions in both themes', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('mp.onboarded', '1'))
  await page.goto('/sports/track')
  const row = page.locator('.programme-ticket').first()
  await expect(row).toBeVisible()
  for (const theme of ['Program Light', 'Broadcast Dark']) {
    const toggle = page.getByRole('button', { name: 'Switch to ' + theme, exact: true })
    if (await toggle.isVisible()) await toggle.click()
    const time = row.locator('.programme-time')
    await expect(time).toHaveCSS('background-color', 'rgb(255, 220, 56)')
    await expect(time).toHaveCSS('color', 'rgb(17, 25, 19)')
    await expect(row.locator('.programme-add')).toHaveCSS('min-height', '44px')
    const expand = row.getByRole('button', { name: /Expand details/ })
    await expand.click()
    await row.getByRole('button', { name: /Collapse details/ }).click()
    expect(await row.evaluate(node => node.scrollWidth <= node.clientWidth + 1)).toBe(true)
  }
})

test('filters, follows and saves stay independent with motion switched off', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('mp.onboarded','1'))
  await page.emulateMedia({ reducedMotion:'reduce' })
  await page.goto('/sports/baseball')
  const tabs = page.getByRole('group', { name: 'Filter schedule by' })
  const teams = tabs.getByRole('button', { name: /Teams/ })
  await teams.click()
  await expect(teams).toHaveAttribute('aria-pressed','true')
  const slider = tabs.locator('.programme-tab-indicator')
  await expect(slider).toHaveCSS('transition-duration','0s')
  const tabPosition = await teams.boundingBox()
  const highlight = await slider.boundingBox()
  expect(Math.abs(tabPosition!.x - highlight!.x)).toBeLessThan(1)
  const first = page.locator('.programme-options .motion-filter-pill').first()
  const star = first.locator('button:has(.lucide-star)')
  const filter = first.getByRole('button', { name: /Filter by/ })
  await star.click()
  await expect(star).toHaveAttribute('aria-pressed','true')
  await expect(filter).toHaveAttribute('aria-pressed','false')
  await star.click()
  const save = page.locator('.programme-add').first()
  const badge = page.locator('.schedule-counter:visible .schedule-badge')
  await save.click()
  await expect(badge).toHaveText('1')
  await expect(badge).toHaveCSS('animation-name', 'none')
  await expect(save.locator('.schedule-mark')).toHaveAttribute('data-saved','true')
  await save.click()
  await expect(badge).toHaveCSS('opacity', '0')
  await expect(save.locator('.schedule-mark')).toHaveAttribute('data-saved','false')
})

test('schedule badge counts only additions from this tab and survives reload', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('mp.onboarded', '1')
    if (!localStorage.getItem('mp.follows')) localStorage.setItem('mp.follows', JSON.stringify([
      { targetType: 'event', targetId: '55555555-5555-4555-8555-555555555555', intent: 'watch' },
    ]))
  })
  await page.goto('/sports/track')
  const badge = page.locator('.schedule-counter:visible .schedule-badge')
  const save = page.locator('.programme-add').first()
  await expect(badge).toHaveCSS('opacity', '0')
  await save.click()
  await expect(badge).toHaveText('1')
  await page.reload()
  await expect(badge).toHaveText('1')
  await expect(badge).toHaveCSS('animation-name', 'none')
  await save.click()
  await expect(badge).toHaveCSS('opacity', '0')
  await expect(badge).toHaveText('0')
})
