import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }, testInfo) => {
  await page.addInitScript(({ automaticCurrency }) => {
    localStorage.setItem('mp.onboarded','1')
    if (automaticCurrency) localStorage.removeItem('silbo.displayCurrency')
    else if (!localStorage.getItem('silbo.displayCurrency')) localStorage.setItem('silbo.displayCurrency','USD')
  }, { automaticCurrency: testInfo.title.startsWith('country default') })
  await page.route('**/functions/v1/billing', r => r.fulfill({ json: { checkoutEnabled: true } }))
  await page.route('**/functions/v1/billing-rates', r => r.fulfill({ json: { date: '2026-10-21', rates: { USD: 1, CAD: 1.4057, EUR: .89, GBP: .747, AUD: 1.42 } } }))
})

test('annual is selected first, monthly is honest and selection persists in the URL', async ({ page }) => {
  await page.goto('/pricing')
  await expect(page.getByRole('radio', { name: /Yearly/ })).toBeChecked()
  await expect(page.locator('.fan-amount')).toContainText('25')
  await expect(page.getByText('Built in Canada. For fans everywhere.')).toBeVisible()
  await page.getByRole('radio', { name: 'Monthly', exact: true }).check()
  await expect(page.locator('.fan-amount')).toContainText('5')
  await expect(page.getByRole('button', { name: 'Get Fan monthly' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('radio', { name: 'Monthly', exact: true })).toBeChecked()
  await page.getByRole('button', { name: 'Get Fan monthly' }).click()
  await expect(page.getByLabel('Sign in with your email')).toBeVisible()
})

test('local currency is labelled as an estimate without changing the USD offer', async ({ page }) => {
  await page.goto('/pricing')
  await page.getByLabel('Display currency').selectOption('CAD')
  await expect(page.locator('.fan-amount')).toContainText('35.14')
  await expect(page.getByText(/Base price: US\$25\/year/)).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Display currency')).toHaveValue('CAD')
})

test('country default works with a US browser locale', async ({ page }) => {
  await page.route('**/api/display-country', route => route.fulfill({ json: { country: 'CA' } }))
  await page.goto('/pricing')
  await expect(page.getByLabel('Display currency')).toHaveValue('CAD')
})

test('country default respects a manual choice made before its response arrives', async ({ page }) => {
  let replyCountry!: () => void
  let countryRequests = 0
  const ready = new Promise<void>(resolve => { replyCountry = resolve })
  await page.route('**/api/display-country', async route => {
    countryRequests++
    await ready
    await route.fulfill({ json: { country: 'CA' } })
  })
  await page.goto('/pricing')
  await expect.poll(() => countryRequests).toBeGreaterThan(0)
  const countryResponse = page.waitForResponse('**/api/display-country')
  await page.getByLabel('Display currency').selectOption('GBP')
  replyCountry()
  await countryResponse
  await expect(page.getByLabel('Display currency')).toHaveValue('GBP')
  await expect(page.locator('.fan-amount')).toContainText('GBP')
  await expect(page.getByText(/Base price: US\$25\/year/)).toBeVisible()
})

test('unconfigured billing cannot offer a working purchase button', async ({ page }) => {
  await page.route('**/functions/v1/billing', r => r.fulfill({ json: { checkoutEnabled: false } }))
  await page.goto('/pricing')
  await expect(page.getByRole('button', { name: 'Subscriptions open soon' })).toBeDisabled()
})

test('unpaid accounts see upgrade gates rather than paid controls', async ({ page }) => {
  await page.goto('/settings/alerts')
  await expect(page.getByRole('heading', { name: 'Managed reminders with Silbo Fan' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Enable push on this device' })).toHaveCount(0)
  await page.goto('/calendar')
  await expect(page.getByRole('heading', { name: 'Live calendar sync with Silbo Fan' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Create feed', exact: true })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Export your schedule', exact: true })).toHaveAttribute('href','/exports')
})

for (const mode of ['broadcast','program']) test(`store layout and keyboard controls work in ${mode}`, async ({ page }, info) => {
  await page.addInitScript(mode => localStorage.setItem('mp.prefs', JSON.stringify({ themeMode: mode, timezone:'America/Toronto', city:'Toronto', regionCode:'CA', locale:'en' })), mode)
  await page.goto('/pricing')
  await expect(page.getByRole('heading', { name: /Be there for/ })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.getByRole('radio', { name: 'Monthly', exact: true }).focus()
  await page.keyboard.press('Space')
  await expect(page.getByRole('radio', { name: 'Monthly', exact: true })).toBeChecked()
  await page.getByRole('radio', { name: /Yearly/ }).check()
  await page.screenshot({ path: `docs/releases/assets/2026-10-22/fan-${info.project.name}-${mode}.png`, fullPage: true })
})

test('signed-in unpaid accounts are gated and cannot follow an untrusted checkout URL', async ({ page }) => {
  const id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
  await page.addInitScript(id => localStorage.setItem('sb-bgbkqxdsjnbsizwkslsr-auth-token', JSON.stringify({ access_token:'test-token', refresh_token:'test-refresh', expires_at:Math.floor(Date.now()/1000)+3600, expires_in:3600, token_type:'bearer', user:{id,email:'fan@example.test',aud:'authenticated',role:'authenticated'} })), id)
  await page.route('**/auth/v1/**', r => r.fulfill({ json:{id,email:'fan@example.test'} }))
  await page.route('**/rest/v1/**', r => r.fulfill({ json:new URL(r.request().url()).pathname.endsWith('/my_fan_access') ? false : [] }))
  let checkoutBody: unknown
  await page.route('**/functions/v1/billing', async r => {
    if (r.request().method() === 'GET') { await r.fulfill({ json:{checkoutEnabled:true} }); return }
    checkoutBody = r.request().postDataJSON()
    await r.fulfill({ json:{url:'https://attacker.invalid/checkout'} })
  })
  await page.goto('/settings/alerts')
  await expect(page.getByRole('button', { name:'Turn off my managed alerts' })).toBeVisible()
  await page.goto('/pricing')
  await page.getByRole('button', { name:'Get Fan yearly' }).click()
  await expect(page.getByRole('status')).toContainText('Checkout is temporarily unavailable')
  expect(checkoutBody).toEqual({action:'checkout',interval:'year'})
  await expect(page).toHaveURL(/\/pricing/)
})
