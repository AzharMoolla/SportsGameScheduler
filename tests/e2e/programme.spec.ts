import { expect, test } from '@playwright/test'

test('track keeps its yellow time block and usable actions in both themes', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('mp.onboarded', '1'))
  await page.goto('/sports/track')
  const row = page.locator('.programme-ticket').first()
  await expect(row).toBeVisible()
  for (const theme of ['Program Light', 'Broadcast Dark']) {
    const toggle = page.getByRole('button', { name: 'Switch to ' + theme, exact: true })
    if (await toggle.isVisible()) await toggle.click()
    const time = row.locator('.programme-time')
    await expect(time).toHaveCSS('background-color', 'rgb(255, 220, 56)')
    await expect(time).toHaveCSS('color', 'rgb(17, 25, 19)')
    await expect(row.locator('.programme-add')).toHaveCSS('min-height', '44px')
    const expand = row.getByRole('button', { name: /Expand details/ })
    await expand.click()
    await row.getByRole('button', { name: /Collapse details/ }).click()
    expect(await row.evaluate(node => node.scrollWidth <= node.clientWidth + 1)).toBe(true)
  }
})
