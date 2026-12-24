import { expect, test } from '@playwright/test'
import { fakeSchedule } from './fakeSchedule'

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('mp.onboarded', '1'))
})

test('home discovery links and keyboard search reach a sport', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Your sports\.\s*Your time\./)
  const hero = page.locator('[data-home-section="hero"]')
  await expect(hero.getByRole('link', { name: 'Browse sports' })).toHaveAttribute('href', '/explore')
  expect(await hero.locator('a button, button a').count()).toBe(0)
  const search = page.getByRole('combobox')
  await search.fill('basketball')
  await expect(page.getByRole('option').first()).toBeVisible()
  const activeId = await search.getAttribute('aria-activedescendant')
  expect(activeId).toBeTruthy()
  await expect(page.locator(`[id="${activeId}"]`)).toHaveAttribute('aria-selected', 'true')
  await search.press('Escape')
  await search.press('Enter')
  await expect(page).toHaveURL(/\/$/)
  await search.press('ArrowDown')
  await expect(search).toHaveAttribute('aria-expanded', 'true')
  await search.press('Enter')
  await expect(page).toHaveURL(/basketball/)
})

test('ticker pauses and stays off the schedule screen', async ({ page }) => {
  await fakeSchedule(page)
  await page.goto('/')
  const ticker = page.locator('[aria-label="This week\'s events ticker"]')
  await ticker.getByRole('button', { name: 'Pause event ticker' }).click()
  await expect(ticker.getByRole('button', { name: 'Resume event ticker' })).toHaveAttribute('aria-pressed', 'true')
  await page.mouse.move(0, 0)
  const track = ticker.locator('div[style*="translate3d"]')
  const before = await track.getAttribute('style')
  await page.waitForTimeout(150)
  expect(await track.getAttribute('style')).toBe(before)
  await page.goto('/my-schedule')
  await expect(ticker).toHaveCount(0)
})

test('reduced motion keeps ticker static and removes duplicate links', async ({ page }) => {
  await fakeSchedule(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const ticker = page.locator('[aria-label="This week\'s events ticker"]')
  await expect(ticker).toBeVisible({ timeout: 20_000 })
  await expect(ticker.getByRole('button', { name: /event ticker/ })).toHaveCount(0)
  expect(await ticker.locator('a[aria-hidden="true"]').count()).toBe(0)
  await expect(ticker.locator('div[style]')).toHaveCSS('transform', 'none')
})

test('home and explore reflow at 320px without horizontal scrolling', async ({ page }) => {
  const fontRequests: string[] = []
  page.on('request', (req) => {
    if (/fonts\.googleapis\.com|fonts\.gstatic\.com/i.test(req.url())) fontRequests.push(req.url())
  })
  await page.setViewportSize({ width: 320, height: 800 })
  for (const route of ['/', '/explore']) {
    await page.goto(route)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    expect(await page.locator('main a button, main button a').count()).toBe(0)
  }
  expect(fontRequests).toEqual([])
})

test('skip link moves keyboard focus to the main content', async ({ page }) => {
  await page.goto('/')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#main-content')).toBeFocused()
})

test('changing featured sports keeps posters in place even with a long title', async ({ page }) => {
  await page.route('**/rest/v1/**', route => route.fulfill({json:[]}))
  await page.goto('/')
  const previews = page.locator('.programme-chooser .fixture-preview')
  await expect(previews.nth(1)).toBeAttached()
  await page.evaluate(() => document.fonts.ready)
  await previews.nth(1).locator('strong').evaluate(el => { el.textContent = 'International doubles championship qualifying round, afternoon session' })
  const top = () => page.locator('.programme-grid').evaluate(el => el.getBoundingClientRect().top + scrollY)
  const initial = await top()
  await page.getByRole('button', {name:'Next sport', exact:true}).click()
  await expect(previews.nth(1)).toBeVisible()
  expect(Math.abs(await top() - initial)).toBeLessThan(1)
})

test('phone posters move by drag and keep the arrow controls in sync', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion:'reduce' })
  await page.route('**/rest/v1/**', route => route.fulfill({json:[]}))
  await page.goto('/')
  const rail = page.locator('.programme-grid')
  await rail.scrollIntoViewIfNeeded()
  const cards = rail.locator('.programme-poster')
  await expect(cards.nth(1)).toBeAttached()
  const box = await rail.boundingBox()
  await page.mouse.move(box!.x + 235, box!.y + 60)
  await page.mouse.down()
  await page.mouse.move(box!.x + 75, box!.y + 60, {steps:10})
  await page.mouse.up()
  await expect(cards.nth(1)).toHaveAttribute('data-selected','true')
  await page.getByRole('button',{name:'Previous sport',exact:true}).click()
  await expect(cards.first()).toHaveAttribute('data-selected','true')
  await expect(page.locator('header [aria-controls="silbo-sign-in"] span')).toHaveText('Sign in')
  await expect(page.locator('header [aria-controls="silbo-sign-in"] span')).toBeVisible()
})
