import { expect, test } from '@playwright/test'

const remaining = ['football', 'hockey', 'motorsport', 'combat', 'track', 'olympic', 'custom']
const refreshed = ['baseball', 'soccer', 'golf', 'tennis', ...remaining]
// The mobile directory exposes secondary sports, which share the custom emblem.
const labels: Record<string, string> = { football: 'American Football', combat: 'Combat Sports', track: 'Track & Field', olympic: 'Olympic Sports', custom: 'More sports' }
for (const sport of refreshed) {
  test(`${sport} has matching banner and menu emblems in both themes`, async ({ page }, testInfo) => {
    await page.addInitScript(() => localStorage.setItem('mp.onboarded', '1'))
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(`/sports/${sport}?art=concept`)
    for (const mode of ['broadcast', 'program']) {
      const revision = sport === 'football' ? (mode === 'program' ? 'v14' : 'v15') : mode === 'program' && sport === 'combat' ? 'v8' : sport === 'hockey' ? 'v7' : remaining.includes(sport) ? 'v6' : sport === 'soccer' ? 'v1' : 'v2'
      const bannerRevision = sport === 'football' ? (mode === 'program' ? 'v14' : 'v15') : mode === 'broadcast' && sport === 'combat' ? 'v12' : mode === 'program' && ['combat', 'olympic', 'custom'].includes(sport) ? 'v8' : sport === 'hockey' ? 'v7' : remaining.includes(sport) ? 'v6' : sport === 'tennis' ? (mode === 'program' ? 'v5' : 'v4') : sport === 'golf' ? 'v3' : sport === 'soccer' && mode === 'program' ? 'v1' : 'v2'
      const targetLabel = mode === 'broadcast' ? 'Switch to Broadcast Dark' : 'Switch to Program Light'
      const toggle = page.getByRole('button', { name: /^Switch to (Broadcast Dark|Program Light)$/ })
      await expect(toggle).toBeVisible()
      if (await toggle.getAttribute('aria-label') === targetLabel) await toggle.click()
      const banner = page.locator('.sport-channel-banner--concept')
      await expect(banner.getByRole('heading', { level: 1 })).toBeVisible()
      await expect(banner).toHaveCSS('background-image', new RegExp(`${sport}-${mode}-${bannerRevision}.webp`))
      await expect(banner.getByRole('link', { name: /Sync schedule/i })).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBeTruthy()
      await banner.screenshot({ path: `docs/design-review/sport-art-${remaining.includes(sport) ? 'v6' : 'v1'}/${sport}-${mode}-${testInfo.project.name}.png` })
      const desktopMenu = testInfo.project.name === 'desktop-chromium'
      if (desktopMenu) await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'Sports', exact: true }).click()
      else await page.getByRole('navigation', { name: 'Primary mobile navigation' }).getByRole('link', { name: 'Sports', exact: true }).click()
      const icon = desktopMenu
        ? page.getByRole('menu').locator(`img[src="/assets/sport-icons/studio/${sport}-${mode}-${revision}.webp"]`)
        : page.getByRole('img', { name: `${labels[sport] ?? sport[0].toUpperCase()+sport.slice(1)} icon`, exact: true })
      await icon.scrollIntoViewIfNeeded()
      await expect(icon).toBeVisible()
      await expect(icon).toHaveAttribute('src', `/assets/sport-icons/studio/${sport}-${mode}-${revision}.webp`)
      await expect.poll(() => icon.evaluate((image) => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
      if (desktopMenu) await page.keyboard.press('Escape')
      else await page.goto(`/sports/${sport}?art=concept`)
    }
  })
}

test('tennis programme cover loads in both themes and fits the viewport', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('mp.onboarded', '1'))
  await page.goto('/sports/tennis')
  const cover = page.locator('.programme-cover')
  await expect(cover).toBeVisible()
  for (const theme of ['Broadcast Dark', 'Program Light']) {
    const toggle = page.getByRole('button', { name: 'Switch to ' + theme, exact: true })
    if (await toggle.isVisible()) await toggle.click()
    const image = cover.locator('img')
    await expect(image).toHaveAttribute('src', '/assets/programme/tennis.webp')
    await expect.poll(() => image.evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
    await expect(cover.getByRole('link')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
})
