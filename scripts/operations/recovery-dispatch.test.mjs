import { createHash, generateKeyPairSync, verify } from 'node:crypto'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { dispatchRecovery } from './recovery-dispatch.mjs'
import gateway from './recovery-gateway.mjs'

const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
const credentials = {
  RECOVERY_GITHUB_CLIENT_ID: 'test-client',
  RECOVERY_GITHUB_INSTALLATION_ID: '42',
  RECOVERY_GITHUB_PRIVATE_KEY: privateKey.export({ type: 'pkcs8', format: 'pem' }),
}
const now = Date.parse('2026-12-30T04:47:00Z')
const older = { key: 'daily/2026-12-29.slb', uploaded: new Date('2026-12-29T04:00:00Z') }

function bucket(initial = null) {
  let saved = initial
  return {
    head: vi.fn(async () => saved),
    put: vi.fn(async (_key, body, { onlyIf, customMetadata }) => {
      if (saved ? onlyIf.etagMatches !== saved.etag : onlyIf.etagDoesNotMatch !== '*') return null
      saved = { etag: createHash('md5').update(body).digest('hex'), customMetadata }
      return saved
    }),
  }
}

function github({ runs = [], dispatchStatus = 200 } = {}) {
  const request = vi.fn(async (url, options) => {
    if (url.includes('/functions/v1/recovery-alert')) return new Response(null, { status: 503 })
    if (url.endsWith('/access_tokens')) {
      expect(JSON.parse(options.body)).toEqual({ repositories: ['silbo-recovery'], permissions: { actions: 'write' } })
      const [header, payload, signature] = options.headers.Authorization.slice(7).split('.')
      expect(verify('RSA-SHA256', Buffer.from(header + '.' + payload), publicKey, Buffer.from(signature, 'base64url'))).toBe(true)
      expect(JSON.parse(Buffer.from(payload, 'base64url'))).toMatchObject({ iss: 'test-client' })
      return Response.json({ token: 'short-lived', permissions: { actions: 'write' } })
    }
    expect(options.headers.Authorization).toBe('Bearer short-lived')
    if (url.endsWith('/runs?per_page=10')) return Response.json({ workflow_runs: runs })
    expect(url).toBe('https://api.github.com/repos/AzharMoolla/silbo-recovery/actions/workflows/backup.yml/dispatches')
    expect(JSON.parse(options.body)).toEqual({ ref: 'main' })
    if (dispatchStatus === 204) return new Response(null, { status: 204 })
    return Response.json({ workflow_run_id: 321 }, { status: dispatchStatus })
  })
  vi.stubGlobal('fetch', request)
  return request
}

afterEach(() => vi.unstubAllGlobals())

describe('independent backup dispatch', () => {
  it('does not contact GitHub for a fresh archive or an archive from the execution date', async () => {
    const request = github(), RECOVERY = bucket()
    const fresh = { key: older.key, uploaded: new Date('2026-12-29T10:00:00Z') }
    await expect(dispatchRecovery({ ...credentials, RECOVERY }, fresh, now)).resolves.toMatchObject({ state: 'fresh' })
    await expect(dispatchRecovery({ ...credentials, RECOVERY }, { ...older, key: 'daily/2026-12-30.slb' }, now)).resolves.toMatchObject({ state: 'fresh' })
    expect(request).not.toHaveBeenCalled()
    expect(RECOVERY.head).not.toHaveBeenCalled()
  })

  it('can be deployed before its credentials and rejects a partial configuration', async () => {
    const request = github()
    await expect(dispatchRecovery({ RECOVERY: bucket() }, older, now)).resolves.toMatchObject({ state: 'unconfigured' })
    await expect(dispatchRecovery({ RECOVERY: bucket(), RECOVERY_GITHUB_CLIENT_ID: 'test-client' }, older, now))
      .rejects.toThrow('incomplete')
    expect(request).not.toHaveBeenCalled()
  })

  it('leaves an existing scheduled or manual backup in control', async () => {
    const RECOVERY = bucket()
    const request = github({ runs: [{ status: 'queued' }] })
    await expect(dispatchRecovery({ ...credentials, RECOVERY }, older, now)).resolves.toMatchObject({ state: 'already_running' })
    expect(request).toHaveBeenCalledTimes(2)
    expect(RECOVERY.put).not.toHaveBeenCalled()
  })

  it('allows only one simultaneous claim and returns the accepted run ID', async () => {
    const RECOVERY = bucket(), request = github()
    const results = await Promise.all([
      dispatchRecovery({ ...credentials, RECOVERY }, older, now),
      dispatchRecovery({ ...credentials, RECOVERY }, older, now),
    ])
    expect(results).toContainEqual({ state: 'dispatched', runId: 321 })
    expect(results).toContainEqual({ state: 'already_claimed' })
    expect(request.mock.calls.filter(([url]) => url.endsWith('/dispatches'))).toHaveLength(1)

    const retry = now + 2 * 60 * 60_000
    const retries = await Promise.all([
      dispatchRecovery({ ...credentials, RECOVERY }, older, retry),
      dispatchRecovery({ ...credentials, RECOVERY }, older, retry),
    ])
    expect(retries).toContainEqual({ state: 'dispatched', runId: 321 })
    expect(retries).toContainEqual({ state: 'already_claimed' })
    expect(request.mock.calls.filter(([url]) => url.endsWith('/dispatches'))).toHaveLength(2)
  })

  it('bounds failed requests as well as successful ones and accepts an empty legacy acknowledgement', async () => {
    const RECOVERY = bucket(), env = { ...credentials, RECOVERY }
    github({ dispatchStatus: 503 })
    await expect(dispatchRecovery(env, older, now)).rejects.toThrow('(503)')
    const request = github({ dispatchStatus: 204 })
    await expect(dispatchRecovery(env, older, now + 60 * 60_000)).resolves.toMatchObject({ state: 'cooldown' })
    await expect(dispatchRecovery(env, older, now + 2 * 60 * 60_000)).resolves.toEqual({ state: 'dispatched', runId: null })
    await expect(dispatchRecovery(env, older, now + 5 * 60 * 60_000)).resolves.toMatchObject({ state: 'cooldown' })
    expect(request.mock.calls.filter(([url]) => url.endsWith('/dispatches'))).toHaveLength(1)
  })

  it('still requests a backup when the alert service is unavailable', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(now)
    try {
      const request = github(), waitUntil = vi.fn()
      const RECOVERY = { ...bucket(), list: vi.fn(async () => ({ objects: [older] })) }
      await gateway.scheduled({}, { ...credentials, RECOVERY, ALERT_TOKEN: 'fixture-alert' }, { waitUntil })
      const work = waitUntil.mock.calls[0][0]
      await expect(work).rejects.toThrow('health notification failed')
      expect(request.mock.calls.filter(([url]) => url.endsWith('/dispatches'))).toHaveLength(1)
      expect(RECOVERY.list).toHaveBeenCalledTimes(1)
    } finally {
      vi.useRealTimers()
    }
  })
})
