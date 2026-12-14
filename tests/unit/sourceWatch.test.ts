import { expect, it } from 'vitest'
import { robotsAllows, validateRegistry, watchSources } from '../../scripts/operations/source-watch.mjs'

const source = { id: 'one', name: 'League', url: 'https://example.org/schedule', sports: ['hockey'], evidence: 'Official calendar', monitor: { enabled: true, cadenceHours: 168 }, ingestionStatus: 'review_required' }
const registry = { sources: [source], supportedOrPlannedSports: ['hockey', 'tennis'] }
const now = Date.parse('2026-12-14T00:00:00Z')

it('honors robots groups, wildcard paths, allow exceptions and crawl delays', () => {
  expect(robotsAllows('User-agent: *\nDisallow: /private\nAllow: /private/schedule', 'https://example.org/private/schedule')).toBe(true)
  expect(robotsAllows('User-agent: *\nDisallow: /*?secret=*', 'https://example.org/schedule?secret=yes')).toBe(false)
  expect(robotsAllows('User-agent: *\nDisallow: /\nUser-agent: SilboScheduleWatch\nAllow: /schedule$', source.url)).toBe(true)
  expect(robotsAllows('User-agent: *\nCrawl-delay: 30', source.url)).toBe(false)
  expect(robotsAllows('User-agent: *\nDisallow: /\nUser-agent:\nAllow: /', source.url)).toBe(false)
  expect(robotsAllows('User-agent: Silbo\nAllow: /schedule\nUser-agent: SilboScheduleWatch\nDisallow: /', source.url)).toBe(false)
})

it('rejects private URLs, duplicate entries and excessive frequency', () => {
  expect(() => validateRegistry({ sources: [{ ...source, url: 'https://127.0.0.1/' }] })).toThrow('HTTPS')
  expect(() => validateRegistry({ sources: [{ ...source, url: 'https://localhost/' }] })).toThrow('HTTPS')
  expect(() => validateRegistry({ sources: [source, source] })).toThrow('Duplicate')
  expect(() => validateRegistry({ sources: [{ ...source, monitor: { cadenceHours: 1 } }] })).toThrow('weekly')
  expect(() => validateRegistry({ sources: [{ ...source, monitor: { cadenceHours: 'weekly' } }] })).toThrow('weekly')
})

it('retains conditional validators and does not recheck before its interval', async () => {
  const state = { version: 1, sources: {}, hosts: {} }
  const fetcher = async (url: string, init: RequestInit) => {
    expect(init.redirect).toBe('manual')
    return url.endsWith('robots.txt') ? new Response('User-agent: *\nAllow: /') : new Response('Fixtures', { headers: { 'content-type': 'text/html', etag: 'v1' } })
  }
  const first = await watchSources(registry, state, { now, fetcher })
  expect(first.requests).toBe(2)
  expect(first.checks[0].status).toBe('baseline')
  expect((await watchSources(registry, state, { now: now + 3600_000, fetcher })).requests).toBe(0)
  const second = await watchSources(registry, state, { now: now + 168 * 3600_000, fetcher: async (url: string, init: RequestInit) => {
    if (url.endsWith('robots.txt')) return new Response('User-agent: *\nAllow: /')
    expect(init.headers).toMatchObject({ 'If-None-Match': 'v1' })
    return new Response(null, { status: 304 })
  } })
  expect(second.checks[0].status).toBe('unchanged')
})

it('caps work, checks one URL per origin and never fetches robots-blocked destinations', async () => {
  const report = await watchSources({ ...registry, sources: [source, { ...source, id: 'two', url: 'https://example.org/other' }] }, { version: 1 }, { now, fetcher: async () => new Response('User-agent: *\nDisallow: /') })
  expect(report.requests).toBe(1)
  expect(report.checks).toHaveLength(1)
  expect(report.checks[0].status).toBe('review_required')
  expect(report.checks[0].failures).toBe(1)
})

it('respects rate-limit retry dates and refuses to run without retained state', async () => {
  await expect(watchSources(registry, {}, { now })).rejects.toThrow('retained')
  const report = await watchSources(registry, { version: 1 }, { now, fetcher: async (url: string) => url.endsWith('robots.txt') ? new Response(null, { status: 404 }) : new Response(null, { status: 429, headers: { 'retry-after': '1209600' } }) })
  expect(Date.parse(report.checks[0].nextCheckAt)).toBeGreaterThanOrEqual(now + 14 * 86400_000)
  expect(report.checks[0].status).toBe('review_required')
})

it('enforces the daily request cap across repeated runs and resets on the next UTC day', async () => {
  const many = { ...registry, sources: Array.from({ length: 15 }, (_, i) => ({ ...source, id: `s${i}`, url: `https://league${i}.example.org/schedule` })) }
  const state = { version: 1 }
  const fetcher = async (url: string) => url.endsWith('robots.txt') ? new Response(null, { status: 404 }) : new Response('Fixtures')
  expect((await watchSources(many, state, { now, fetcher })).requests).toBe(24)
  expect((await watchSources(many, state, { now: now + 3600_000, fetcher })).requests).toBe(0)
  expect((await watchSources(many, state, { now: now + 86400_000, fetcher })).requests).toBe(6)
})

it('applies robots Retry-After to the host and rejects a corrupt retained budget before HTTP', async () => {
  let calls = 0
  const fetcher = async () => { calls++; return new Response(null, { status: 429, headers: { 'retry-after': '1814400' } }) }
  const state = { version: 1 }
  const report = await watchSources(registry, state, { now, fetcher })
  expect(report.requests).toBe(1)
  expect(Date.parse(report.checks[0].nextCheckAt)).toBe(now + 21 * 86400_000)
  await expect(watchSources(registry, { version: 1, daily: { day: 'invalid', requests: -1 } }, { now, fetcher })).rejects.toThrow('retained request counter')
  expect(calls).toBe(1)
})
