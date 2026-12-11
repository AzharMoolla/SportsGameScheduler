import { afterEach, expect, it, vi } from 'vitest'
import { configurePush, enableBrowserPush } from '../push'

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); configurePush('') })

it('releases alert settings when a browser never answers its permission request', async () => {
  vi.useFakeTimers()
  const notification = { requestPermission: vi.fn(() => new Promise<NotificationPermission>(() => {})) }
  vi.stubGlobal('navigator', { serviceWorker: {} })
  vi.stubGlobal('window', { PushManager: {}, Notification: notification })
  vi.stubGlobal('Notification', notification)
  configurePush('test-key')
  const result = expect(enableBrowserPush('test-user')).rejects.toThrow('Notification permission is still pending')
  await vi.advanceTimersByTimeAsync(30000)
  await result
})
