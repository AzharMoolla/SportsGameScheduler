import { chromium } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { mkdirSync, writeFileSync } from 'node:fs'

const browser = await chromium.launch()
const findings = []
try {
  for (const themeMode of ['broadcast', 'program']) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
    const page = await context.newPage()
    await page.addInitScript(mode => {
      localStorage.setItem('mp.onboarded', '1')
      localStorage.setItem('mp.prefs', JSON.stringify({ themeMode: mode }))
    }, themeMode)
    for (const route of ['/', '/explore', '/my-schedule', '/pricing', '/sports/soccer', '/sports/motorsport']) {
      await page.goto(`http://127.0.0.1:5173${route}`)
      await page.locator('main').waitFor()
      if (route === '/sports/soccer') await page.getByRole('button', { name: /expand details for/i }).first().waitFor()
      if (route === '/sports/motorsport') await page.getByText(/race weekends? upcoming/).waitFor()
      await page.evaluate(() => document.fonts.ready)
      const result = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze()
      findings.push({ themeMode, route, violations: result.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => ({ html: n.html, summary: n.failureSummary })) })), incomplete: result.incomplete.map(v => ({ id: v.id, nodes: v.nodes.map(n => ({ html: n.html, summary: n.failureSummary })) })) })
      console.log(themeMode, route, result.violations.reduce((n, v) => n + v.nodes.length, 0))
    }
    await context.close()
  }
} finally { await browser.close() }
mkdirSync('.cache/audit', { recursive: true })
writeFileSync('.cache/audit/contrast.json', JSON.stringify(findings, null, 2))
