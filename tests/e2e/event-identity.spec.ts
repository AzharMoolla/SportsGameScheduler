import { expect, test } from '@playwright/test'

const canonical = '11111111-1111-4111-8111-111111111111'
const alias = '22222222-2222-4222-8222-222222222222'

test('a fresh legacy event link reads only the alias and its canonical details', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('mp.onboarded', '1'))
  const fixtureReads: string[] = []
  await page.route('**/rest/v1/**', route => {
    const url = new URL(route.request().url())
    const table = url.pathname.split('/').pop() ?? ''
    const id = url.searchParams.get('id')
    if (table === 'events' && (id || url.searchParams.get('canonical_event_id') === 'not.is.null')) {
      fixtureReads.push(id ?? 'alias directory')
    }
    if (['event_competitors', 'broadcasts', 'event_bouts'].includes(table) && url.searchParams.get('event_id')) {
      fixtureReads.push(table)
    }
    if (table !== 'events' || !id) return route.fulfill({ json: [] })
    if (id === `eq.${alias}`) return route.fulfill({ json: [{ id: alias, canonical_event_id: canonical }] })
    return route.fulfill({ json: [{
      id: canonical, canonical_event_id: null, title: 'Canonical match', status: 'scheduled',
      starts_at: '2027-01-07T20:00:00Z', starts_at_tbd: false, metadata: {},
      sports: { key: 'hockey' }, event_bouts: [], broadcasts: [],
      event_competitors: [{ role: 'home', competitors: { id: alias, name: 'Home side', kind: 'team' } }],
    }] })
  })
  await page.goto(`/events/${alias}`)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Canonical match')
  expect(fixtureReads).toEqual([`eq.${alias}`, `eq.${canonical}`])
})

test('an old provider save becomes one canonical saved game and can still be removed', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-13T17:00:00Z'))
  await page.addInitScript(({ alias }) => {
    localStorage.setItem('mp.onboarded', '1')
    if (!localStorage.getItem('mp.follows')) localStorage.setItem('mp.follows', JSON.stringify([{ targetType: 'event', targetId: alias, intent: 'watch' }]))
  }, { alias })
  await page.route('**/rest/v1/**', route => {
    const url = new URL(route.request().url())
    const rows = url.pathname.endsWith('/events')
      ? url.searchParams.get('canonical_event_id') === 'not.is.null'
        ? [{ id: alias, canonical_event_id: canonical }]
        : [{ id: canonical, canonical_event_id: null, title: 'Identity United vs One City', starts_at: '2026-12-13T18:00:00Z', starts_at_tbd: false, status: 'scheduled', league_id: null, leagues: null, sports: { key: 'soccer' }, venues: null, kind: 'match', metadata: {}, version: 1 }]
      : []
    return route.fulfill({ json: rows })
  })
  await page.goto('/my-schedule')
  await expect(page.getByRole('listitem').filter({ hasText: 'Identity United vs One City' })).toHaveCount(1)
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mp.follows')!))).toEqual([{ targetType: 'event', targetId: canonical, intent: 'watch' }])
  await page.goto(`/events/${alias}`)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Identity United vs One City')
  await page.getByRole('button', { name: 'Saved to My Schedule', exact: true }).click()
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mp.follows')!))).toEqual([])
  await page.goto('/my-schedule')
  await expect(page.getByRole('listitem').filter({ hasText: 'Identity United vs One City' })).toHaveCount(0)
})

test('an abandoned live report is labelled unconfirmed on its event page', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-13T17:00:00Z'))
  await page.addInitScript(() => localStorage.setItem('mp.onboarded', '1'))
  await page.route('**/rest/v1/**', route => {
    const url = new URL(route.request().url())
    const rows = url.pathname.endsWith('/events') && url.searchParams.get('canonical_event_id') !== 'not.is.null'
      ? [{ id: canonical, title: 'Old source report', starts_at: '2026-10-10T22:00:00Z', starts_at_tbd: false, status: 'live', league_id: null, leagues: null, sports: { key: 'hockey' }, venues: null, kind: 'match', metadata: {} }]
      : []
    return route.fulfill({ json: rows })
  })
  await page.goto(`/events/${canonical}`)
  await expect(page.getByText('Status unconfirmed', { exact: true })).toBeVisible()
  await expect(page.getByText('Final:', { exact: false })).toHaveCount(0)
})
