import { expect, test } from '@playwright/test'

test('sport picker counts date-only and secondary fixtures independently of promotions', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('mp.onboarded', '1'))
  await page.route('**/rest/v1/rpc/public_sport_coverage', route => route.fulfill({ json: [
    { sport_key: 'golf', upcoming_count: 299, timed_count: 0, next_starts_at: '2027-01-07T00:00:00Z' },
    { sport_key: 'motorsport', upcoming_count: 210, timed_count: 113, next_starts_at: '2026-12-17T00:00:00Z' },
    { sport_key: 'cricket', upcoming_count: 39, timed_count: 39, next_starts_at: '2026-12-15T08:15:00Z' },
    { sport_key: 'tennis', upcoming_count: 0, timed_count: 0, next_starts_at: null },
  ] }))
  await page.goto('/')
  const trigger = page.locator('.sport-switcher-trigger')
  await expect(page.getByRole('main')).toBeVisible()
  if (!await trigger.isVisible()) {
    await page.getByRole('navigation', { name: 'Primary mobile navigation' }).getByRole('link', { name: 'Sports', exact: true }).click()
    const directory = page.locator('.programme-directory')
    for (const [sport, status] of [['Golf', 'Dates listed'], ['Motorsport', 'Upcoming'], ['Tennis', 'Not published']]) {
      await expect(directory.filter({ has: page.getByRole('img', { name: sport + ' icon', exact: true }) })).toContainText(status)
    }
    await page.locator('.more-gate').click()
    await expect(directory.filter({ has: page.getByRole('img', { name: 'Cricket icon', exact: true }) })).toContainText('Upcoming · 39')
    await expect(page.getByRole('main')).not.toContainText('NO FIXTURES')
    return
  }
  await trigger.click()
  const menu = page.getByRole('menu')
  await expect(menu.getByRole('menuitem', { name: /Golf icon/ })).toContainText('DATES LISTED')
  await expect(menu.getByRole('menuitem', { name: /Motorsport icon/ })).toContainText('UPCOMING')
  await expect(menu.getByRole('menuitem', { name: /Other Sports icon/ })).toContainText('UPCOMING')
  await expect(menu.getByRole('menuitem', { name: /Tennis icon/ })).toContainText('NOT PUBLISHED')
  await expect(menu).not.toContainText('NO FIXTURES')
})
