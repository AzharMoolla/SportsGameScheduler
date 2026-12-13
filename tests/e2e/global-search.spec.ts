import { expect, test } from '@playwright/test'

test('global search opens, finds date-only fixtures, navigates with keyboard and fits narrow screens', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('mp.onboarded', '1'))
  await page.route('**/rest/v1/rpc/search_public_schedule', route => route.fulfill({ json: [
    { event_id: '11111111-1111-4111-8111-111111111111', title: 'Toronto tournament', starts_at: '2027-01-07T00:00:00Z', starts_at_tbd: true, sport_key: 'tennis', league_name: 'Tour' },
  ] }))
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Search sports schedules', exact: true }).click()
  const field = page.getByRole('combobox', { name: 'Team, player, league or event' })
  await expect(field).toBeFocused()
  await field.fill('Toronto')
  const result = page.getByRole('option', { name: /Toronto tournament/ })
  await expect(result).toBeVisible()
  await expect(result).toContainText('Jan 7')
  await expect(result).toContainText('Time TBD')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await field.press('Escape')
  await expect(page.getByRole('button', { name: 'Search sports schedules', exact: true })).toBeFocused()
  await page.getByRole('button', { name: 'Search sports schedules', exact: true }).click()
  await expect(result).toBeVisible()
  await field.press('Enter')
  await expect(page).toHaveURL(/\/events\/11111111-1111-4111-8111-111111111111/)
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
