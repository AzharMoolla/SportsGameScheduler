import { expect, it } from 'vitest'
import { allowedPushEndpoint } from '../../../supabase/functions/_shared/web-push'

it('accepts documented push providers including embedded Chromium staging', () => {
  for (const host of ['fcm.googleapis.com', 'jmt17.google.com', 'updates.push.services.mozilla.com', 'web.push.apple.com', 'wns.notify.windows.com']) {
    expect(allowedPushEndpoint(`https://${host}/example`).hostname).toBe(host)
  }
})

it('rejects lookalikes, credentials, non-TLS, custom ports and arbitrary hosts', () => {
  for (const value of ['https://fcm.googleapis.com.evil.invalid/x', 'https://evil.invalid/x', 'https://google.com/x', 'https://user@fcm.googleapis.com/x', 'http://fcm.googleapis.com/x', 'https://fcm.googleapis.com:444/x', 'http://127.0.0.1/x']) {
    expect(() => allowedPushEndpoint(value)).toThrow('Unsupported push endpoint')
  }
})
