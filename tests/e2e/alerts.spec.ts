import { expect, test } from '@playwright/test'

const userId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const sportId = '11111111-1111-4111-8111-111111111111'
const eventId = '22222222-2222-4222-8222-222222222222'
test.beforeEach(async ({ page }) => {
  await page.addInitScript(({ userId, sportId, eventId }) => {
    localStorage.setItem('mp.onboarded', '1')
    localStorage.setItem('mp.follows', JSON.stringify([{ targetType: 'sport', targetId: sportId, intent: 'watch' }, { targetType: 'event', targetId: eventId, intent: 'watch' }]))
    localStorage.setItem('sb-bgbkqxdsjnbsizwkslsr-auth-token', JSON.stringify({ access_token: 'test-token', refresh_token: 'test-refresh', expires_at: Math.floor(Date.now() / 1000) + 3600, expires_in: 3600, token_type: 'bearer', user: { id: userId, email: 'fan@example.test', aud: 'authenticated', role: 'authenticated' } }))
  }, { userId, sportId, eventId })
  await page.route('**/functions/v1/notifications', route => route.fulfill({ json: { enabled: true, email: true, push: true, vapidPublicKey: 'test-public-key' } }))
  await page.route('**/auth/v1/**', route => route.fulfill({ json: { id: userId, email: 'fan@example.test' } }))
  await page.route('**/rest/v1/rpc/my_fan_access', route => route.fulfill({ json: true }))
  await page.route('**/rest/v1/**', async route => {
    const table = new URL(route.request().url()).pathname.split('/').at(-1)
    if (table === 'my_fan_access') { await route.fulfill({ json: true }); return }
    if (table === 'calendar_feeds' && route.request().method() === 'POST') {
      await route.fulfill({ json: { ...route.request().postDataJSON(), id: '33333333-3333-4333-8333-333333333333' } })
      return
    }
    const rows = table === 'sports' ? [{ id: sportId, name: 'Basketball' }] : table === 'events' ? [{ id: eventId, title: 'Raptors vs Celtics' }] : []
    await route.fulfill({ json: rows })
  })
})

test('sport and individual game reminders are available with live channel status', async ({ page }) => {
  await page.goto('/settings/alerts')
  await expect(page.getByText('Email reminders are available.')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Basketball', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Raptors vs Celtics', exact: true })).toBeVisible()
  await page.getByLabel('Alerts on').first().press('Space')
  await expect(page.getByRole('status')).toContainText('Alerts updated.')
  await expect(page.getByLabel('Email', { exact: true })).toBeChecked()
  await expect(page.getByRole('link', { name: 'Set up calendar reminders' })).toHaveAttribute('href', '/calendar')
})

test('failed saves leave controls unchanged and report failure', async ({ page }) => {
  await page.route('**/rest/v1/alert_preferences*', route => route.request().method() === 'POST'
    ? route.fulfill({ status: 403, json: { message: 'Denied', code: '42501' } }) : route.fulfill({ json: [] }))
  await page.goto('/settings/alerts')
  await page.getByLabel('Alerts on').first().press('Space')
  await expect(page.getByRole('status')).toContainText('Could not save alerts')
  await expect(page.getByLabel('Alerts on').first()).not.toBeChecked()
})

test('turning off a follow push preference preserves device subscriptions', async ({ page }) => {
  let deletedSubscription = false
  await page.route('**/rest/v1/push_subscriptions*', async route => { deletedSubscription = route.request().method() === 'DELETE'; await route.fulfill({ json: [] }) })
  await page.route('**/rest/v1/alert_preferences*', route => route.fulfill({ json: route.request().method() === 'GET' ? [{ target_type: 'sport', target_id: sportId, email_enabled: false, push_enabled: true, remind_minutes_before: 60, notify_time_changes: true, notify_cancellations: true }] : [] }))
  await page.goto('/settings/alerts')
  await page.getByLabel(/Browser push/).press('Space')
  await expect(page.getByRole('status')).toContainText('Alerts updated.')
  expect(deletedSubscription).toBe(false)
})

test('calendar feeds include followed sports and selected reminder timing', async ({ page }) => {
  await page.goto('/calendar')
  await page.getByLabel('Calendar reminder', { exact: true }).selectOption('15')
  const request = page.waitForRequest(r => r.url().includes('/rest/v1/calendar_feeds') && r.method() === 'POST')
  await page.getByRole('button', { name: 'Create feed', exact: true }).click()
  const body = (await request).postDataJSON()
  expect(body.filters.sportIds).toEqual([sportId])
  expect(body.filters.eventIds).toEqual([eventId])
  expect(body.filters.reminderMinutes).toEqual([15])
})

test('blocked device permissions show recovery instead of requesting repeatedly', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(Notification, 'permission', { configurable: true, get: () => 'denied' })
    Notification.requestPermission = async () => { throw new Error('Permission must not be requested automatically') }
  })
  await page.goto('/settings/alerts')
  await expect(page.getByText('Notifications are blocked in this browser.', { exact: true })).toBeVisible()
  await expect(page.getByText(/Open this browser’s site settings/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Enable push on this device', exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Check again', exact: true }).click()
  await expect(page.getByText('Notifications are blocked in this browser.', { exact: true })).toBeVisible()
})

test('iPad desktop mode explains Home Screen installation', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'platform', { configurable: true, value: 'MacIntel' })
    Object.defineProperty(navigator, 'maxTouchPoints', { configurable: true, value: 5 })
  })
  await page.goto('/settings/alerts')
  await expect(page.getByText('Install Silbo on your Home Screen to enable push.', { exact: true })).toBeVisible()
  await expect(page.getByText('Choose Add to Home Screen.', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Enable push on this device', exact: true })).toHaveCount(0)
})

test('registered device offers an explicit local display test without claiming server delivery', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(Notification, 'permission', { configurable: true, get: () => 'granted' })
    const registration = {
      pushManager: { getSubscription: async () => ({ endpoint: 'https://fcm.googleapis.com/test-device' }) },
      showNotification: async (title: string) => { document.documentElement.dataset.testNotification = title },
      getNotifications: async () => [
        { title: 'Match reminder', tag: 'silbo-22222222-2222-4222-8222-222222222222-reminder', data: { url: '/events/22222222-2222-4222-8222-222222222222' } },
        { title: 'Unsafe destination', tag: 'silbo-22222222-2222-4222-8222-222222222222-reminder', data: { url: 'https://example.invalid/' } },
      ],
    }
    Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { register: async () => registration, ready: Promise.resolve(registration), getRegistration: async () => registration } })
  })
  await page.route('**/rest/v1/push_subscriptions*', route => route.fulfill({ json: { endpoint: 'https://fcm.googleapis.com/test-device' } }))
  await page.goto('/settings/alerts')
  await expect(page.getByText('This device is registered for your enabled push alerts.', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Show a device test', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('data-test-notification', 'Silbo Sports — device test')
  await expect(page.getByText(/This tests display on this device, not scheduled server delivery/)).toBeVisible()
  await page.getByRole('button', { name: 'Check received alerts', exact: true }).click()
  await expect(page.getByRole('link', { name: 'Match reminder', exact: true })).toHaveAttribute('href', '/events/22222222-2222-4222-8222-222222222222')
  await expect(page.getByRole('link', { name: 'Unsafe destination', exact: true })).toHaveCount(0)
})

test('French device guidance stays readable on narrow screens', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('mp.prefs', JSON.stringify({ locale: 'fr', themeMode: 'broadcast' }))
    Object.defineProperty(Notification, 'permission', { configurable: true, get: () => 'default' })
  })
  await page.goto('/settings/alerts')
  const heading = page.getByRole('heading', { name: 'Notifications sur cet appareil', exact: true })
  await expect(heading).toBeVisible()
  await expect(page.getByRole('button', { name: 'Activer sur cet appareil', exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await heading.scrollIntoViewIfNeeded()
  await page.screenshot({ path: `.cache/qa/device-alerts-${page.viewportSize()!.width}.png` })
})

test('staging push registration warns that actual delivery is unverified', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(Notification, 'permission', { configurable: true, get: () => 'granted' })
    const registration = { pushManager: { getSubscription: async () => ({ endpoint: 'https://jmt17.google.com/fcm/send/test-device' }) } }
    Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { getRegistration: async () => registration } })
  })
  await page.route('**/rest/v1/push_subscriptions*', route => route.fulfill({ json: { endpoint: 'https://jmt17.google.com/fcm/send/test-device' } }))
  await page.goto('/settings/alerts')
  await expect(page.getByText(/This browser uses a test push service/)).toBeVisible()
  await expect(page.getByText('This device is registered for your enabled push alerts.', { exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Disable push on this device', exact: true })).toBeEnabled()
})

test('header controls share a height and desktop navigation shares hover surfaces', async ({ page }) => {
  // Compare settled hover surfaces, not a random intermediate transition frame.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/pricing')
  const header = page.locator('header.sticky')
  const account = header.getByRole('link', { name: 'Your account', exact: true })
  await expect(account).toBeVisible()
  const controls = [account, header.getByRole('button', { name: /Switch to/ }), header.getByRole('button', { name: 'Change language', exact: true })]
  const heights = await Promise.all(controls.map(control => control.evaluate(el => el.getBoundingClientRect().height)))
  expect(heights.every(height => height === 44)).toBe(true)
  expect(await page.locator('.crt-glass').evaluate(el => getComputedStyle(el).pointerEvents)).toBe('none')
  if (page.viewportSize()!.width >= 1024) {
    const sports = header.getByRole('button', { name: 'Sports', exact: true })
    const schedule = header.getByRole('link', { name: 'My Schedule', exact: true })
    await sports.hover()
    const sportsBackground = await sports.evaluate(el => getComputedStyle(el).backgroundColor)
    await schedule.hover()
    await expect.poll(() => schedule.evaluate(el => getComputedStyle(el).backgroundColor)).toBe(sportsBackground)
  }
  await header.getByRole('button', { name: 'Change language', exact: true }).click()
  await expect(page.getByRole('menuitemradio', { name: /Français/ })).toBeVisible()
  await page.screenshot({ path: `.cache/qa/crt-glass-header-${page.viewportSize()!.width}.png` })
})
