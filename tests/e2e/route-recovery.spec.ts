import { expect, test } from '@playwright/test'

test('a failed page module offers recovery without automatically reloading or clearing follows', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('mp.onboarded', '1'); localStorage.setItem('silbo.recovery-test', 'saved') })
  await page.route('**/src/pages/Explore.tsx*', route => route.abort())
  await page.goto('/explore')
  await expect(page.getByRole('button', { name: 'Reload page' })).toBeVisible()
  await expect(page.locator('body')).not.toContainText('Hey developer')
  expect(await page.evaluate(() => localStorage.getItem('silbo.recovery-test'))).toBe('saved')
  await page.unroute('**/src/pages/Explore.tsx*')
  await page.getByRole('button', { name: 'Reload page' }).click()
  await expect(page.getByRole('heading', { level: 1 })).not.toHaveText(/couldn’t open|refresh this page/)
  await expect(page.getByRole('button', { name: 'Reload page' })).toHaveCount(0)
})

test('homepage answers expand using the keyboard without a wall of open text', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('mp.onboarded', '1'))
  await page.goto('/')
  const details = page.locator('[data-home-section="explainer"] details').first()
  await expect(details).not.toHaveAttribute('open', '')
  await details.locator('summary').focus()
  await page.keyboard.press('Enter')
  await expect(details).toHaveAttribute('open', '')
  await expect(details.locator('div')).toBeVisible()
  await page.keyboard.press('Space')
  await expect(details).not.toHaveAttribute('open', '')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
