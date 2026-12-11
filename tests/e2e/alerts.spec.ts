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
