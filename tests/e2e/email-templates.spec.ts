import { expect, test } from '@playwright/test'

test.describe('email template presentation', () => {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`match email preserves readable text in ${colorScheme} mode`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 })
      await page.emulateMedia({ colorScheme })
      await page.route('**/assets/brand/silbo-email-lockup-v2.png', route => route.fulfill({ path: 'public/assets/brand/silbo-email-lockup-v2.png', contentType: 'image/png' }))
      await page.route('**/assets/brand/programme-email-sunset.png', route => route.fulfill({ path: 'public/assets/brand/programme-email-sunset.png', contentType: 'image/png' }))
      await page.goto('/docs/previews/emails/time_set.html')
      await expect(page.locator('img[src*=programme-email-sunset]')).toHaveJSProperty('naturalWidth', 352)
      const contrast = await page.evaluate(() => {
        const rgb = (value: string) => (value.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number)
        const luminance = (channels: number[]) => channels.map(v => {
          const c = v / 255
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
        }).reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0)
        return ['.title', '.section-pad > .email-muted', '.time-kicker', '.time-value', '.time-meta', '.flap-ok', '.primary-button', '.secondary-button'].map(selector => {
          const el = document.querySelector(selector)!
          let parent: Element | null = el
          while (parent && getComputedStyle(parent).backgroundColor === 'rgba(0, 0, 0, 0)') parent = parent.parentElement
          const a = luminance(rgb(getComputedStyle(el).color))
          const b = luminance(rgb(getComputedStyle(parent!).backgroundColor))
          return { selector, ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) }
        })
      })
      for (const item of contrast) expect(item.ratio, item.selector).toBeGreaterThanOrEqual(4.5)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
      await expect(page.locator('.brand-lockup')).toHaveJSProperty('naturalWidth', 960)
      if (!process.env.CI) {
        await page.screenshot({ path: `.cache/qa/email-${colorScheme}.png`, fullPage: true })
      }
    })
  }

  for (const template of [
    { path: '/supabase/templates/magic-link.html', heading: /your schedule is ready/i },
    { path: '/supabase/templates/confirm-signup.html', heading: /make it your sports board/i },
  ]) {
    test(`${template.path} stays readable at the project viewport`, async ({ page }) => {
      await page.goto(template.path)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(template.heading)
      await expect(page.locator('.primary-button')).toBeVisible()

      const dimensions = await page.evaluate(() => ({
        viewport: window.innerWidth,
        document: document.documentElement.scrollWidth,
        panel: document.querySelector('.panel')?.getBoundingClientRect().width ?? 0,
      }))
      expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport)
      expect(dimensions.panel).toBeLessThanOrEqual(Math.min(600, dimensions.viewport))
    })
  }

  for (const preview of [
    { path: '/docs/previews/emails/reminder.html', flap: '.flap-ok', hasCalendar: true },
    { path: '/docs/previews/emails/time_change.html', flap: '.flap-amber', hasCalendar: true },
    { path: '/docs/previews/emails/cancellation.html', flap: '.flap-alert', hasCalendar: false },
    { path: '/docs/previews/emails/broadcast_update.html', flap: '.flap-cyan', hasCalendar: true },
  ]) {
    test(`${preview.path} handles dark mode, images off and a narrow viewport`, async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 780 })
      await page.emulateMedia({ colorScheme: 'dark' })
      await page.route('**/*.png', route => route.abort())
      await page.goto(preview.path)
      await expect(page.getByRole('heading', { level: 1 })).toContainText('Preview: Toronto vs Boston')
      await expect(page.locator(preview.flap)).toBeVisible()
      await expect(page.locator('.event-ticket')).toBeVisible()
      await expect(page.getByRole('link', { name: 'View event', exact: true })).toBeVisible()
      if (preview.hasCalendar) {
        await expect(page.getByRole('link', { name: 'Add to calendar', exact: true })).toBeVisible()
      } else {
        await expect(page.getByRole('link', { name: 'Add to calendar', exact: true })).toHaveCount(0)
      }
      await expect(page.getByText('Europe/London')).toBeVisible()
      await expect(page.getByRole('link', { name: 'Manage or stop alerts' })).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    })
  }
})
