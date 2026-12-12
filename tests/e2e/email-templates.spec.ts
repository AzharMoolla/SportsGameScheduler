import { expect, test } from '@playwright/test'

test.describe('email template presentation', () => {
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
