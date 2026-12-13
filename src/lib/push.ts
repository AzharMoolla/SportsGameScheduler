import { getSupabaseClient } from './supabase'

export let vapidPublicKey = (import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined) || ''
export function configurePush(publicKey: string) { vapidPublicKey = publicKey }

export function pushSupported() {
  return Boolean(vapidPublicKey && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && !pushInstallRequired())
}

export function pushInstallRequired() {
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent ?? '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone
  return Boolean(ios && !standalone)
}

export type DevicePushState = 'install-required' | 'unsupported' | 'blocked' | 'not-enabled' | 'enabled' | 'staging'

// A synced follow preference is not proof that this browser has registered an endpoint.
export async function readDevicePushState(userId: string): Promise<DevicePushState> {
  if (pushInstallRequired()) return 'install-required'
  if (!pushSupported()) return 'unsupported'
  if (Notification.permission === 'denied') return 'blocked'
  if (Notification.permission !== 'granted') return 'not-enabled'
  const registration = await within(navigator.serviceWorker.getRegistration('/sw.js'), 15000, 'Device registration check timed out.')
  const subscription = await within(registration?.pushManager.getSubscription() ?? Promise.resolve(null), 15000, 'Device registration check timed out.')
  if (!subscription) return 'not-enabled'
  const db = await getSupabaseClient()
  if (!db) return 'not-enabled'
  const { data, error } = await db.from('push_subscriptions').select('endpoint').eq('user_id', userId).eq('endpoint', subscription.endpoint).abortSignal(AbortSignal.timeout(15000)).maybeSingle()
  if (error) throw error
  if (!data) return 'not-enabled'
  const endpoint = new URL(subscription.endpoint)
  return endpoint.hostname === 'jmt17.google.com' || (endpoint.hostname === 'fcm.googleapis.com' && endpoint.pathname.startsWith('/preprod/')) ? 'staging' : 'enabled'
}

export async function showLocalPushTest() {
  if (Notification.permission !== 'granted') throw new Error('Enable notifications on this device first.')
  const registration = await readyRegistration()
  await registration.showNotification('Silbo Sports — device test', {
    body: 'This device can display notifications. Scheduled delivery is tested separately.',
    icon: '/assets/brand/notification-icon.png', tag: 'silbo-device-test', data: { url: '/settings/alerts' },
  })
}

// Read only Silbo's still-active match notifications on this device. This is not
// a server delivery receipt or a claim that an OS banner was visibly presented.
export async function readActiveMatchAlerts(): Promise<Array<{ title: string; url: string }>> {
  const registration = await navigator.serviceWorker.getRegistration('/sw.js')
  const notifications = await registration?.getNotifications() ?? []
  return notifications.filter(item => /^silbo-[0-9a-f-]{36}-/i.test(item.tag)).flatMap(item => {
    try {
      const url = new URL(item.data?.url, location.origin)
      if (url.origin !== location.origin || !/^\/(events\/[0-9a-f-]{36}|custom-leagues\/[0-9a-f-]{36}\/admin)$/i.test(url.pathname)) return []
      return [{ title: item.title, url: url.pathname }]
    } catch { return [] }
  }).slice(-5).reverse()
}

function base64UrlToUint8Array(value: string) {
  const padded = `${value}${'='.repeat((4 - (value.length % 4)) % 4)}`
  const base64 = padded.replace(/-/g, '+').replace(/_/g, '/')
  const raw = window.atob(base64)
  const out = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i += 1) out[i] = raw.charCodeAt(i)
  return out
}

async function readyRegistration() {
  await within(navigator.serviceWorker.register('/sw.js'), 15000, 'Service worker setup timed out. Reload and try again.')
  return within(navigator.serviceWorker.ready, 15000, 'Service worker activation timed out. Reload and try again.')
}

async function within<T>(operation: Promise<T>, milliseconds: number, message: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([operation, new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error(message)), milliseconds) })])
  } finally { clearTimeout(timer) }
}

export async function enableBrowserPush(userId: string) {
  if (pushInstallRequired()) throw new Error('On iPhone or iPad, add Silbo to your Home Screen, open it there, then enable push.')
  if (!pushSupported()) throw new Error('Browser push is not configured for this build.')
  if (Notification.permission === 'denied') throw new Error('Notifications are blocked for Silbo. Allow them in this browser’s site settings, then return here and enable this device.')
  const permission = Notification.permission === 'granted' ? 'granted' : await within(Notification.requestPermission(), 30000, 'Notification permission is still pending. Check your browser’s permission prompt, then try again.')
  if (permission !== 'granted') throw new Error('Notification permission was not granted.')

  const registration = await readyRegistration()
  const subscription = await within(registration.pushManager.getSubscription(), 15000, 'Push setup timed out. Please try again.') ?? await within(registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: base64UrlToUint8Array(vapidPublicKey),
  }), 15000, 'Push registration timed out. Please try again in a supported browser.')
  const json = subscription.toJSON()
  const endpoint = json.endpoint
  const p256dh = json.keys?.p256dh
  const auth = json.keys?.auth
  if (!endpoint || !p256dh || !auth) throw new Error('Browser returned an incomplete push subscription.')

  const supabase = await getSupabaseClient()
  if (!supabase) throw new Error('Supabase is not configured.')
  const { error } = await supabase
    .from('push_subscriptions')
    .upsert({ user_id: userId, endpoint, p256dh, auth }, { onConflict: 'endpoint' })
    .abortSignal(AbortSignal.timeout(15000))
  if (error) throw error
}

export async function disableBrowserPush() {
  if (!('serviceWorker' in navigator)) return
  const registration = await navigator.serviceWorker.getRegistration('/sw.js')
  const subscription = await registration?.pushManager.getSubscription()
  const endpoint = subscription?.endpoint
  if (subscription) await subscription.unsubscribe()
  if (!endpoint) return

  const supabase = await getSupabaseClient()
  if (supabase) {
    const { error } = await supabase.from('push_subscriptions').delete().eq('endpoint', endpoint)
    if (error) throw error
  }
}
