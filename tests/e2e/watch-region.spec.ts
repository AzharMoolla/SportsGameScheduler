import { expect, test } from '@playwright/test'
import { fakeSchedule } from './fakeSchedule'

test('NFL watch options follow the viewing country without cross-country fallback', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('mp.onboarded', '1')
    localStorage.setItem('mp.prefs', JSON.stringify({ timezone: 'America/Toronto', city: 'Toronto', hour12: false,
      locale: 'en', regionCode: 'CA', broadcastRegion: 'DE', themeMode: 'dark' }))
  })
  await fakeSchedule(page)
  await page.goto('/sports/football')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.locator('[aria-label="Where to watch in DE"]').first()).toBeVisible()
  const options = page.locator('[aria-label="Where to watch in DE"]').first()
  await expect(options.locator('a').first()).toHaveAttribute('href', /^https:\/\//)
  await expect(options.locator('a').first()).toHaveAttribute('title', /Check coverage|Event listing/)
  await expect(options.getByRole('link', { name: /^FOX/ })).toHaveCount(0)
  const firstLink = options.locator('a').first()
  await expect(firstLink).toHaveClass(/watch-link-motion/)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await firstLink.hover()
  expect(await firstLink.evaluate(el => getComputedStyle(el).transform)).toBe('none')
})

test('viewing override stays on this browser and is independent of account region', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('mp.onboarded','1')
    if (!localStorage.getItem('mp.prefs')) localStorage.setItem('mp.prefs',JSON.stringify({
      regionCode:'CA', broadcastRegion:'DE', timezone:'America/Toronto', locale:'en'
    }))
  })
  await fakeSchedule(page)
  await page.goto('/sports/football')
  const picker = page.getByLabel('Viewing country', { exact: true }).first()
  await expect(picker).toBeVisible()
  const values = await picker.locator('option').evaluateAll(options => options.map(o => (o as HTMLOptionElement).value))
  expect(values).toEqual(expect.arrayContaining('AR AU BR CA CN FR DE IN ID IT JP MX KR RU SA ZA TR GB US NG'.split(' ')))
  await picker.selectOption('NG')
  await expect(page.getByText(/NG · (Provider directory|Coverage unknown)/).first()).toBeVisible()
  await picker.selectOption('GB')
  const england = page.getByRole('checkbox',{name:/England · include/}).first()
  await england.check()
  await page.reload()
  await expect(england).toBeChecked()
  await expect(page.locator('[aria-label="Where to watch in GB-ENG"]').first()).toBeVisible()
  await picker.selectOption('')
  await expect(page.locator('[aria-label="Where to watch in DE"]').first()).toBeVisible()
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mp.prefs')!))).toMatchObject({
    regionCode:'CA',broadcastRegion:'DE',timezone:'America/Toronto',locale:'en'
  })
})
