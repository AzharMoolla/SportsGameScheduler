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
