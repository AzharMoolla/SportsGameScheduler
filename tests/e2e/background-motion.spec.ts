import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('mp.onboarded', '1')
    localStorage.setItem('mp.prefs', JSON.stringify({ themeMode: 'broadcast', timezone: 'America/Toronto', city: 'Toronto', locale: 'en', regionCode: 'CA', broadcastRegion: 'CA', hour12: true }))
  })
})

for (const [path, background] of [['/', '02'], ['/explore', '04'], ['/sports/combat', '05'], ['/sports/soccer', '04'], ['/my-schedule', '06'], ['/exports', '06'], ['/privacy', '06']]) {
  test(`${path} has its own venue art without review controls`, async ({ page }) => {
    await page.goto(path)
    const art = page.locator('.venue-background-art')
    await expect(art).toHaveAttribute('data-background', background)
    await expect(art).toHaveAttribute('data-ready', 'true')
    await expect(art.locator('.venue')).toHaveCount(8)
    await expect(art).toHaveAttribute('aria-hidden', 'true')
    await expect(art).toHaveCSS('position', 'fixed')
    await expect(art).toHaveCSS('pointer-events', 'none')
    await expect(page.locator('.venue-preview-controls')).toHaveCount(0)
    await expect(page.locator('.ambient-broadcast-art,.crt-signal-trace,.page-signal-layer')).toHaveCount(0)
    expect(await page.locator('.broadcast-air').evaluate(el => getComputedStyle(el, '::after').backgroundImage)).toBe('none')
    await expect(page.locator('main')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
  })
}

test('home scroll neon hands off in both surfaces and stops for reduced motion', async ({ page }, testInfo) => {
  if (testInfo.project.name.startsWith('desktop')) await page.setViewportSize({ width: 1920, height: 1080 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await expect(page.locator('.home-hero')).toBeVisible()
  const art = page.locator('.venue-background-art')
  const crop = testInfo.project.name.startsWith('desktop') ? '.venue-preview-desktop' : '.venue-preview-mobile'
  const glow = (sport: string) => art.evaluate((el, key) => Number((el as HTMLElement).style.getPropertyValue(`--venue-lit-${key}`)), sport)
  await expect.poll(() => glow('soccer')).toBe(1)
  if (testInfo.project.name.startsWith('desktop')) {
    const offset = await art.locator(`${crop} .runner`).first().evaluate(el => getComputedStyle(el).strokeDashoffset)
    await expect.poll(() => art.locator(`${crop} .runner`).first().evaluate(el => getComputedStyle(el).strokeDashoffset)).not.toBe(offset)
    await expect(art.locator('.venue-preview-mobile')).toHaveCount(0)
  } else {
    await expect(art.locator(`${crop} .runner`).first()).toHaveCSS('display','none')
    await expect(art.locator('.venue-preview-desktop')).toHaveCount(0)
  }
  for (const mode of ['program', 'broadcast']) {
    const toggle = page.getByRole('button', { name: mode === 'broadcast' ? 'Switch to Broadcast Dark' : 'Switch to Program Light', exact: true })
    await toggle.click()
    await expect(art).toHaveAttribute('data-mode', mode === 'program' ? 'light' : 'dark')
    await expect.poll(async () => {
      await page.evaluate(() => window.scrollTo(0, (document.documentElement.scrollHeight - innerHeight) / 7))
      return glow('football')
    }).toBeGreaterThan(.98)
    expect(await glow('soccer')).toBeLessThan(.02)
    expect(await art.locator(`${crop} .venue-scroll-plane[data-energized]`).count()).toBeLessThanOrEqual(2)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
    await page.evaluate(() => window.scrollTo(0, 0))
  }
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(art.locator(`${crop} .runner`).first()).toHaveCSS('display', 'none')
  await expect(art.locator(`${crop} .venue-scroll-plane`).first()).toHaveCSS('transform', 'none')
  await expect.poll(() => art.locator('.venue-scroll-plane[data-energized]').count()).toBe(0)
  await page.emulateMedia({ media: 'print' })
  await expect(art).toHaveCSS('display', 'none')
})

test('client-side navigation replaces artwork and resets scroll lighting', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Browse sports', exact: true }).click()
  await expect(page).toHaveURL(/\/explore$/)
  await expect(page.locator('.venue-background-art')).toHaveAttribute('data-background', '04')
  await page.getByRole('link', { name: 'Silbo Sports', exact: true }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.locator('.venue-background-art')).toHaveAttribute('data-background', '02')
  await expect(page.locator('.venue-background-art')).toHaveAttribute('data-lit-venue', 'soccer')
  expect(await page.evaluate(() => scrollY)).toBe(0)
})

test('tablet header keeps the theme control clickable', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith('desktop'), 'Desktop context exercises both tablet breakpoints')
  for (const width of [768, 1024]) {
    await page.setViewportSize({ width, height: 1080 })
    await page.goto('/')
    await page.getByRole('button', { name: 'Switch to Program Light', exact: true }).click()
    await expect(page.locator('.venue-background-art')).toHaveAttribute('data-mode', 'light')
    await page.getByRole('button', { name: 'Switch to Broadcast Dark', exact: true }).click()
    await expect(page.locator('.venue-background-art')).toHaveAttribute('data-mode', 'dark')
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
  }
})
