import { afterEach, describe, expect, it, vi } from 'vitest'
import { configurePush, enableBrowserPush, readDevicePushState, pushInstallRequired } from '../push'

const db = vi.hoisted(() => ({ from: vi.fn() }))
vi.mock('../supabase', () => ({ getSupabaseClient: async () => db }))
afterEach(() => { configurePush(''); vi.unstubAllGlobals(); vi.clearAllMocks() })
function browser(permission = 'default', subscription: { endpoint: string } | null = null) {
  const requestPermission = vi.fn(async () => permission)
  const getRegistration = vi.fn(async () => ({ pushManager: { getSubscription: async () => subscription } }))
  const notification = { permission, requestPermission }
  vi.stubGlobal('navigator', { userAgent: 'Test desktop', serviceWorker: { getRegistration } })
  vi.stubGlobal('window', { Notification: notification, PushManager: {}, matchMedia: () => ({ matches: false }) })
  vi.stubGlobal('Notification', notification)
  configurePush('test-key')
  return { requestPermission, getRegistration }
}
describe('device push readiness', () => {
  it('does not prompt or query the account when permission is blocked', async () => {
    const { requestPermission } = browser('denied')
    expect(await readDevicePushState('owner')).toBe('blocked')
    await expect(enableBrowserPush('owner')).rejects.toThrow('site settings')
    expect(requestPermission).not.toHaveBeenCalled()
    expect(db.from).not.toHaveBeenCalled()
  })
  it('does not confuse granted permission with an actual subscription', async () => {
    browser('granted')
    expect(await readDevicePushState('owner')).toBe('not-enabled')
    expect(db.from).not.toHaveBeenCalled()
  })
  it('requires both the device endpoint and the owner row', async () => {
    browser('granted', { endpoint: 'https://push.example.test/private' })
    const query = { select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), abortSignal: vi.fn().mockReturnThis(), maybeSingle: vi.fn().mockResolvedValue({ data: { endpoint: 'present' }, error: null }) }
    db.from.mockReturnValue(query)
    expect(await readDevicePushState('owner')).toBe('enabled')
    expect(query.eq).toHaveBeenCalledWith('user_id', 'owner')
    expect(query.eq).toHaveBeenCalledWith('endpoint', 'https://push.example.test/private')
    query.maybeSingle.mockResolvedValue({ data: null, error: null })
    expect(await readDevicePushState('owner')).toBe('not-enabled')
  })
  it('explains installation on iOS/iPadOS before requesting permission', async () => {
    const { requestPermission } = browser()
    vi.stubGlobal('navigator', { userAgent: 'Macintosh', platform: 'MacIntel', maxTouchPoints: 5 })
    expect(pushInstallRequired()).toBe(true)
    expect(await readDevicePushState('owner')).toBe('install-required')
    await expect(enableBrowserPush('owner')).rejects.toThrow('Home Screen')
    expect(requestPermission).not.toHaveBeenCalled()
  })
})
