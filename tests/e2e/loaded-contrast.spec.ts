import { watchBrandStyle } from '../../src/lib/watchBrand'
import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

for (const themeMode of ['broadcast', 'program']) {
  for (const route of ['/sports/soccer', '/sports/motorsport']) {
    test(`${route} fixture text passes contrast in ${themeMode}`, async ({ page }) => {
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
