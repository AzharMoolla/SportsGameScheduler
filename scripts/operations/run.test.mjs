import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { dataHealthScope } from './data-health.mjs'

const { files, scan, crawl, render, fetchEndpoint } = vi.hoisted(() => ({
  files: new Map(),
  scan: vi.fn(),
  crawl: vi.fn(),
  render: vi.fn(),
  fetchEndpoint: vi.fn(),
}))

vi.mock('node:fs', async importOriginal => ({
  ...await importOriginal(),
  existsSync: file => files.has(file),
  mkdirSync: () => {},
  openSync: () => 1,
  closeSync: () => {},
  unlinkSync: () => {},
  readFileSync: file => file.endsWith('wrangler.jsonc')
    ? JSON.stringify({ SUPABASE_URL: 'https://bgbkqxdsjnbsizwkslsr.supabase.co', SUPABASE_PUBLISHABLE_KEY: 'fixture-key' })
    : files.get(file),
  writeFileSync: (file, contents) => files.set(file, contents),
  renameSync: (from, to) => {
    files.set(to, files.get(from))
    files.delete(from)
  },
}))
vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({}) }))
vi.mock('./data-health.mjs', async importOriginal => ({ ...await importOriginal(), runDataHealth: scan }))
vi.mock('./seo-health.mjs', () => ({ auditPublicSeo: crawl }))
vi.mock('../media-bot/cli.mjs', () => ({ runMediaBot: render }))

const checkedAt = '2026-12-27T13:04:00Z'
const state = () => JSON.parse([...files].find(([file]) => file.endsWith('state.json'))?.[1] ?? '{}')
const health = { ok: true, checkedAt, eventsChecked: 22000, counts: {}, quarantinedLeagues: [] }
let priorExitCode

beforeEach(() => {
  priorExitCode = process.exitCode
  vi.resetModules()
  vi.resetAllMocks()
  files.clear()
  vi.spyOn(process, 'chdir').mockImplementation(() => {})
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.stubGlobal('fetch', fetchEndpoint)
  crawl.mockResolvedValue({ ok: true })
  scan.mockResolvedValue(health)
})

afterEach(() => {
  process.exitCode = priorExitCode
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('keeps a healthy full fixture audit when an endpoint fails later', async () => {
  fetchEndpoint.mockResolvedValue({ ok: false, status: 503 })
  await import('./run.mjs')

  expect(process.exitCode).toBe(1)
  expect(render).not.toHaveBeenCalled()
  expect(state()).toEqual({ lastFullAuditAt: checkedAt })
  expect(dataHealthScope({ scheduled: true, ...state() }, Date.parse('2026-12-27T20:04:00Z'))).toBe('active')
})

it('leaves the full audit due when fixture validation failed', async () => {
  scan.mockResolvedValue({ ...health, ok: false })
  await import('./run.mjs')

  expect(process.exitCode).toBe(1)
  expect(fetchEndpoint).not.toHaveBeenCalled()
  expect(state()).toEqual({})
  expect(dataHealthScope({ scheduled: true, ...state() }, Date.parse('2026-12-27T20:04:00Z'))).toBe('full')
})
