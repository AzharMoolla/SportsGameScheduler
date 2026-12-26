import { AxeBuilder } from '@axe-core/playwright'
import { expect, test, type Locator } from '@playwright/test'
import { fakeSchedule } from './fakeSchedule'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

test('browser tests request the synthetic schedule endpoint', async ({ page }) => {
  await fakeSchedule(page)
  const schedule = page.waitForRequest(request => new URL(request.url()).pathname === '/rest/v1/events')
  await page.goto('/sports/football')
  expect(new URL((await schedule).url()).origin).toBe('https://silbo-e2e.invalid')
})

const smokeRoutes = [
  { path: '/', landmark: /your sports\.\s*your time/i },
  { path: '/my-schedule', landmark: /my schedule|world cup schedule/i },
  { path: '/exports', landmark: /silbo exports|live sync|static packs/i },
  { path: '/custom-leagues', landmark: /community schedules|create a league/i },
  { path: '/other-sports', landmark: /provider-backed routes|find a sport/i },
]

const mainSportRoutes = [
  { path: '/sports/soccer', landmark: /soccer|world cup/i },
  { path: '/sports/basketball', landmark: /basketball/i },
  { path: '/sports/football', landmark: /american football/i },
  { path: '/sports/hockey', landmark: /hockey/i },
  { path: '/sports/tennis', landmark: /tennis/i },
  { path: '/sports/golf', landmark: /golf/i },
  { path: '/sports/motorsport', landmark: /motorsport/i },
  { path: '/sports/combat', landmark: /combat sports/i },
  { path: '/sports/track', landmark: /track & field/i },
  { path: '/sports/olympic', landmark: /olympic sports/i },
  { path: '/sports/baseball', landmark: /baseball/i },
]

function cssColorChannels(value: string): [number, number, number] {
  const channels = value.match(/[\d.]+/g)?.map(Number)
  if (!channels || channels.length < 3) throw new Error(`Unsupported CSS color: ${value}`)
  if (value.startsWith('color(srgb')) return [channels[0], channels[1], channels[2]]
  return [channels[0] / 255, channels[1] / 255, channels[2] / 255]
}

function contrastRatio(foreground: string, background: string) {
  const luminance = (color: string) => {
    const [red, green, blue] = cssColorChannels(color).map((channel) =>
      channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
    )
    return red * 0.2126 + green * 0.7152 + blue * 0.0722
  }
  const lighter = Math.max(luminance(foreground), luminance(background))
  const darker = Math.min(luminance(foreground), luminance(background))
  return (lighter + 0.05) / (darker + 0.05)
}

async function renderedContrast(locator: Locator) {
  const colors = await locator.evaluate((element) => {
    const style = getComputedStyle(element)
    return { foreground: style.color, background: style.backgroundColor }
  })
  return contrastRatio(colors.foreground, colors.background)
}

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) return sourceFiles(path)
    return entry.name.endsWith('.tsx') ? [path] : []
  })
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('mp.onboarded', '1')
  })
})

test.describe('core route smoke', () => {
  for (const route of smokeRoutes) {
    test(`${route.path} renders without console errors`, async ({ page }) => {
      const errors: string[] = []
      page.on('response', (response) => {
        if (response.status() === 404 && response.url().includes('/rpc/spotlight_ranked')) return
        if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`)
      })
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('console', (message) => {
        if (message.type() === 'error' && !/Failed to load resource/.test(message.text())) errors.push(message.text())
      })

      await page.goto(route.path)
      await expect(page.locator('body')).toContainText(route.landmark)
      await expect(page.locator('main')).toBeVisible()
      expect(errors).toEqual([])
    })
  }
})

test.describe('main sport route smoke', () => {
  for (const route of mainSportRoutes) {
    test(`${route.path} has a hydrated display surface`, async ({ page }) => {
      const errors: string[] = []
      page.on('response', (response) => {
        if (response.status() === 404 && response.url().includes('/rpc/spotlight_ranked')) return
        if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`)
      })
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('console', (message) => {
        if (message.type() === 'error' && !/Failed to load resource/.test(message.text())) errors.push(message.text())
      })

      await page.goto(route.path)
      await expect(page.locator('body')).toContainText(route.landmark)
      await expect(page.getByRole('link', { name: /sync schedule/i })).toBeVisible()
      await expect(page.locator('main')).toBeVisible()
      await expect(page.locator('body')).not.toContainText(/schedule unavailable/i)
      expect(errors).toEqual([])
    })
  }
})

test.describe('match card interactions', () => {
  test('a schedule card expands to show event details and the watch slot', async ({ page }) => {
    await fakeSchedule(page)
    await page.goto('/sports/soccer')

    const firstDetailsToggle = page.getByRole('button', { name: /expand details for/i }).first()
    await expect(firstDetailsToggle).toBeVisible()
    await firstDetailsToggle.click()

    await expect(page.getByText(/quick details/i).first()).toBeVisible()
    await expect(page.getByText(/where to watch/i).first()).toBeVisible()
  })
})

test.describe('accessibility smoke', () => {
  test('home and schedule have no serious automated a11y violations', async ({ page }) => {
    for (const path of ['/', '/my-schedule']) {
      await page.goto(path)
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa'])
        .analyze()
      const serious = results.violations.filter((violation) => ['serious', 'critical'].includes(violation.impact ?? ''))
      expect(serious, `${path} serious a11y violations`).toEqual([])
    }
  })
})

test.describe('adaptive presentation', () => {
  test('opaque primary hover controls opt into the program contrast treatment', async ({ browserName }, testInfo) => {
    test.skip(
      testInfo.project.name !== 'desktop-chromium' || browserName !== 'chromium',
      'source-level hover contrast regression',
    )
    const unsafeLines = sourceFiles(join(process.cwd(), 'src')).flatMap((path) =>
      readFileSync(path, 'utf8')
        .split(/\r?\n/)
        .filter((line) => line.includes('hover:bg-primary') && line.includes('hover:text-void'))
        .map((line) => ({ path, line })),
    )

    expect(unsafeLines.length).toBeGreaterThan(0)
    for (const candidate of unsafeLines) {
      expect(candidate.line, candidate.path).toContain('silbo-opaque-primary-hover')
    }
  })

  test('program-mode opaque hover controls retain readable foregrounds', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop-chromium', 'desktop hover contrast regression')
    await page.emulateMedia({ colorScheme: 'light' })
    await page.goto('/')

    const browseCta = page.getByRole('link', { name: 'Browse sports', exact: true })
    await browseCta.hover()
    // Wait for the opaque hover surface before sampling RGB (transparent reads as black).
    await expect(browseCta).toHaveCSS('background-color', 'rgb(18, 75, 55)')
    expect(await renderedContrast(browseCta)).toBeGreaterThanOrEqual(4.5)

  })

  test('desktop venue artwork fills responsive gutters without stretching geometry', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop-chromium', 'desktop responsive-art regression')
    for (const width of [960, 1440, 1920, 2560, 3440]) {
      await page.setViewportSize({ width, height: 1000 })
      await page.goto('/')
      const art = page.locator('.venue-background-art')
      await expect(art).toHaveAttribute('data-ready', 'true')
      const bounds = (await art.boundingBox())!
      expect(bounds.x).toBe(0)
      expect(bounds.y).toBe(0)
      expect(bounds.width).toBe(width)
      expect(bounds.height).toBe(1000)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
      const scales = await art.locator('.venue-preview-desktop .venue use').evaluateAll(nodes => nodes.map(node => {
        const matrix = (node as SVGGraphicsElement).getScreenCTM()!
        return [Math.hypot(matrix.a, matrix.b), Math.hypot(matrix.c, matrix.d)]
      }))
      expect(scales).toHaveLength(8)
      for (const [x, y] of scales) expect(x).toBeCloseTo(y, 5)
    }
  })

  test('desktop venue motion stays bounded and the neon sequence reaches the final venue', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop-chromium', 'desktop scroll-motion regression')
    await page.goto('/')
    await expect(page.locator('.home-hero')).toBeVisible()
    const art = page.locator('.venue-background-art')
    await expect(art).toHaveAttribute('data-ready', 'true')
    for (const fraction of [0, 1 / 3, 2 / 3, 1]) {
      await page.evaluate(part => window.scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * part), fraction)
      await expect.poll(() => art.evaluate(el => Number.parseFloat((el as HTMLElement).style.getPropertyValue('--venue-scroll')))).toBeLessThanOrEqual(20)
      expect(await art.evaluate(el => Number.parseFloat((el as HTMLElement).style.getPropertyValue('--venue-scroll')))).toBeGreaterThanOrEqual(-20)
      expect((await art.boundingBox())!.y).toBe(0)
    }
    await expect.poll(async () => {
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
      return art.getAttribute('data-lit-venue')
    }).toBe('baseball')
  })

  test('system theme changes are followed until the visitor chooses explicitly', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.goto('/')
    await expect.poll(() => page.locator('html').getAttribute('data-surface')).toBe('broadcast')

    await page.emulateMedia({ colorScheme: 'light' })
    await expect.poll(() => page.locator('html').getAttribute('data-surface')).toBe('program')

    await page.getByRole('button', { name: /switch to broadcast dark/i }).click()
    await expect(page.locator('html')).toHaveAttribute('data-surface', 'broadcast')
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-surface', 'broadcast')
  })

  test('mobile routes stay within the viewport and use proportionate venue crops', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile-chromium', 'mobile presentation regression')
    for (const path of ['/', '/sports/basketball', '/other-sports']) {
      await page.goto(path)
      const art = page.locator('.venue-background-art')
      await expect(art).toHaveAttribute('data-ready', 'true')
      await expect(art.locator('.venue-preview-mobile')).toHaveCSS('display', 'block')
      await expect(art.locator('.venue-preview-desktop')).toHaveCount(0)
      await expect(art.locator('.venue-preview-mobile svg')).toHaveAttribute('viewBox', '0 0 720 1280')
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
      await expect(page.locator('.page-signal-live,.page-signal-ghost')).toHaveCount(0)
      expect(await page.locator('.broadcast-air').evaluate(el => getComputedStyle(el).backgroundImage.includes('repeating-linear-gradient'))).toBe(true)
    }
  })
})

test('empty schedule keeps a readable title and actions on paper', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('mp.onboarded', '1'))
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/my-schedule')
  const empty = page.locator('.programme-empty').first()
  await expect(empty).toBeVisible()
  const colors = await empty.evaluate(el => ({
    text: getComputedStyle(el.querySelector('h3')!).color,
    surface: getComputedStyle(el).backgroundColor,
  }))
  expect(contrastRatio(colors.text, colors.surface)).toBeGreaterThanOrEqual(4.5)
  const action = empty.locator('.silbo-button').first()
  await expect(action).toBeVisible()
  expect(await renderedContrast(action)).toBeGreaterThanOrEqual(4.5)
})
