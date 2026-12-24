import { expect, test } from '@playwright/test'

test('recent final results remain in the schedule and on their event page', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('mp.onboarded', '1') })
  const id = 'aaaaaaaa-1111-4444-8888-bbbbbbbbbbbb'
  const fixture = { id, title: 'Lifecycle A vs Lifecycle B', status: 'finished', kind: 'match',
    starts_at: new Date(Date.now() - 4 * 3600_000).toISOString(), starts_at_tbd: false,
    completed_at: new Date(Date.now() - 3600_000).toISOString(), updated_at: new Date().toISOString(), version: 2,
    league_id: null, leagues: { name: 'NFL' }, sports: { key: 'american_football' }, venues: null,
    metadata: { result: { home_score: 0, away_score: 14, home_team: 'Lifecycle A', away_team: 'Lifecycle B' } } }
  let includesCompletionWindow = false
  await page.route('**/rest/v1/**', route => route.fulfill({ json: [] }))
  await page.route('**/rest/v1/events?*', async route => {
    const query = new URL(route.request().url()).searchParams
    if (query.has('or')) includesCompletionWindow = query.get('or')!.includes('completed_at.gte.')
    await route.fulfill({ json: [fixture] })
  })
  await page.goto('/sports/football')
  await expect(page.getByLabel('Final result').first()).toContainText('Final: Lifecycle A 0 – Lifecycle B 14')
  expect(includesCompletionWindow).toBe(true)
  await page.goto(`/events/${id}`)
  await expect(page.getByLabel('Final result')).toContainText('Final: Lifecycle A 0 – Lifecycle B 14')
})

test('date-only tournament pages keep the source dates without a fake local kickoff', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('mp.onboarded', '1')
    localStorage.setItem('mp.prefs', JSON.stringify({ timezone: 'America/Toronto', locale: 'en', hour12: true }))
  })
  const id = 'aaaaaaaa-2222-4444-8888-bbbbbbbbbbbb'
  await page.route('**/rest/v1/**', route => route.fulfill({ json: [] }))
  await page.route('**/rest/v1/events?*', route => route.fulfill({ json: [{
    id, title: 'Australian Open — Tournament dates', status: 'scheduled', kind: 'tournament',
    starts_at: '2027-01-10T00:00:00Z', starts_at_tbd: true, version: 1,
    league_id: null, leagues: { name: 'Australian summer tennis' }, sports: { key: 'tennis' }, venues: null,
    metadata: { all_day: true, starts_at_precision: 'date', ends_at: '2027-02-01T00:00:00Z' },
  }] }))
  await page.goto(`/events/${id}`)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Australian Open — Tournament dates')
  const bumper = page.locator('.event-bumper')
  await expect(bumper).toContainText(/January 10.*31, 2027/)
  await expect(bumper).toContainText('Time to be confirmed')
  await expect(bumper).not.toContainText(/7:00 PM|12:00 AM|America\/Toronto|February/)
  await expect(page.getByRole('heading', { name: /^What time is/ })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Event details', exact: true })).toHaveCount(0)
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: /Download calendar ICS/ }).click()
  const stream = await (await download).createReadStream()
  const chunks: Buffer[] = []
  for await (const chunk of stream!) chunks.push(Buffer.from(chunk))
  const ics = Buffer.concat(chunks).toString('utf8')
  expect(ics).toContain('DTSTART;VALUE=DATE:20270110')
  expect(ics).not.toContain('BEGIN:VALARM')
})

test('an exact midnight UTC kickoff is shown once in local time and verified penalties remain visible', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('mp.onboarded', '1')
    localStorage.setItem('mp.prefs', JSON.stringify({ timezone: 'America/Toronto', locale: 'en', hour12: true }))
  })
  const id = 'aaaaaaaa-3333-4444-8888-bbbbbbbbbbbb'
  await page.route('**/rest/v1/**', route => route.fulfill({ json: [] }))
  await page.route('**/rest/v1/events?*', route => route.fulfill({ json: [{
    id, title: 'Final A vs Final B', status: 'finished', kind: 'match',
    starts_at: '2026-12-14T00:00:00Z', starts_at_tbd: false, version: 1,
    league_id: null, leagues: { name: 'Cup final' }, sports: { key: 'soccer' }, venues: null,
    metadata: { result: { home_score: 0, away_score: 0, home_penalties: 2, away_penalties: 4, home_team: 'Final A', away_team: 'Final B' } },
  }] }))
  await page.goto(`/events/${id}`)
  await expect(page.locator('.event-bumper')).toContainText('December 13, 2026')
  await expect(page.locator('.event-bumper')).toContainText('7:00 PM')
  await expect(page.getByLabel('Final result')).toContainText('Penalties: 2–4')
  await expect(page.getByRole('heading', { name: /^What time is/ })).toHaveCount(0)
})
