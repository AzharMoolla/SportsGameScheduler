import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('global search opens, finds date-only fixtures, navigates with keyboard and fits narrow screens', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('mp.onboarded', '1'))
  let requests = 0
  await page.route('**/rest/v1/rpc/search_public_schedule', route => route.fulfill({ json: [
    { event_id: '11111111-1111-4111-8111-111111111111', title: ++requests === 1 ? 'Toronto tournament' : 'Toronto tournament updated', starts_at: '2027-01-07T00:00:00Z', starts_at_tbd: true, sport_key: 'tennis', league_name: 'Tour' },
  ] }))
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Search sports schedules', exact: true }).click()
  const field = page.getByRole('combobox', { name: 'Team, player, league or event' })
  await expect(field).toBeFocused()
  await expect(page.getByRole('dialog', { name: 'Search sports schedules' })).toBeVisible()
  await field.press('Shift+Tab')
  await expect(page.getByRole('button', { name: 'Close search', exact: true })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(field).toBeFocused()
  await field.fill('Toronto')
  const result = page.getByRole('option', { name: /Toronto tournament/ })
  await expect(result).toBeVisible()
  await expect(result).toContainText('Jan 7')
  await expect(result).toContainText('Time TBD')
  const accessibility = await new AxeBuilder({ page }).include('#global-schedule-search').analyze()
  expect(accessibility.violations).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await field.press('Escape')
  await expect(page.getByRole('button', { name: 'Search sports schedules', exact: true })).toBeFocused()
  await page.getByRole('button', { name: 'Search sports schedules', exact: true }).click()
  await expect(field).toBeFocused()
  await expect(page.getByRole('option', { name: /Toronto tournament updated/ })).toBeVisible()
  await field.press('Enter')
  await expect(page).toHaveURL(/\/events\/11111111-1111-4111-8111-111111111111/)
})

test('header puts search before account while reduced effects avoids background blur', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('mp.onboarded', '1'); localStorage.setItem('silbo.reduce-effects', 'true') })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const header = page.getByRole('banner')
  const search = header.getByRole('button', { name: 'Search sports schedules', exact: true })
  const account = header.getByRole('button', { name: 'Sign in', exact: true })
  await expect(search).toContainText('Search')
  const accountBox = await account.boundingBox(); const searchBox = await search.boundingBox()
  expect(searchBox!.x + searchBox!.width).toBeLessThan(accountBox!.x)
  for (const control of [search, account]) await expect(control).toHaveCSS('border-radius', '12px')
  expect(accountBox!.height).toBe(44)
  expect(searchBox!.height).toBe(44)
  for (const width of [320, 520, 640, 768, 1024, 1151, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await page.evaluate(() => document.fonts.ready)
    await expect.poll(() => header.evaluate(el => {
      const brand = el.querySelector('a[href="/"]')!.getBoundingClientRect()
      const nav = el.querySelector('nav')!.getBoundingClientRect()
      const tools = el.querySelector('.programme-utilities')!.getBoundingClientRect()
      return {
        brandOverlaps: brand.right > (nav.width ? nav.left : tools.left),
        navOverlaps: nav.right > tools.left,
        pageOverflows: document.documentElement.scrollWidth > innerWidth,
      }
    }), { message: `header and page fit at ${width}px` }).toEqual({
      brandOverlaps: false,
      navOverlaps: false,
      pageOverflows: false,
    })
  }
  await search.click()
  const dialog = page.getByRole('dialog', { name: 'Search sports schedules' })
  await expect(dialog).toBeVisible()
  expect(await dialog.evaluate(el => getComputedStyle(el.previousElementSibling!).backdropFilter)).toBe('none')
  await expect(page.locator('#root')).toHaveJSProperty('inert', true)
  await page.getByRole('button', { name: 'Close search', exact: true }).click()
  await expect(search).toBeFocused()
  await expect(page.locator('#root')).toHaveJSProperty('inert', false)
})

test('legacy sync route lands in the single calendar and exports workspace', async ({ page }) => {
  await page.goto('/calendar')
  await expect(page).toHaveURL(/\/exports\?mode=sync/)
  await expect(page.getByTestId('export-mode-sync')).toHaveAttribute('aria-pressed', 'true')
  await page.getByTestId('export-mode-static').click()
  await expect(page).toHaveURL(/mode=static/)
  const footer = page.getByRole('navigation', { name: 'Footer navigation' })
  await expect(footer.getByRole('link', { name: 'Calendar & exports' })).toHaveCount(1)
  await expect(footer).not.toContainText('Silbo Sync')
})

test('Enter still opens the selected event while reopened search is refreshing', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('mp.onboarded', '1'))
  const rpc = '**/rest/v1/rpc/search_public_schedule'
  const event = { event_id: '11111111-1111-4111-8111-111111111111', title: 'Toronto tournament', starts_at: '2027-01-07T00:00:00Z', starts_at_tbd: true, sport_key: 'tennis', league_name: 'Tour' }
  await page.route(rpc, route => route.fulfill({ json: [event] }))
  await page.goto('/')
  const trigger = page.getByRole('button', { name: 'Search sports schedules', exact: true })
  const field = page.getByRole('combobox', { name: 'Team, player, league or event' })
  await trigger.click()
  await field.fill('Toronto')
  const option = page.getByRole('option', { name: event.title, exact: false })
  await expect(option).toBeVisible()
  await field.press('Escape')
  await expect(trigger).toBeFocused()

  let release!: () => void
  const held = new Promise<void>(resolve => { release = resolve })
  await page.route(rpc, async route => {
    await held
    await route.fulfill({ json: [event] })
  })
  try {
    const refresh = page.waitForRequest(rpc)
    await trigger.click()
    await refresh
    await expect(option).toHaveAttribute('aria-selected', 'true')
    await expect(field).toBeFocused()
    await field.fill('Toronto ')
    await expect(option).toBeVisible()
    await field.press('Enter')
    await expect(page).toHaveURL(/\/events\/11111111-1111-4111-8111-111111111111/)
  } finally {
    release()
  }
})
