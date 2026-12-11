import { getSupabaseClient } from './supabase'

export let vapidPublicKey = (import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined) || ''
export function configurePush(publicKey: string) { vapidPublicKey = publicKey }

export function pushSupported() {
  return Boolean(vapidPublicKey && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window)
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
  if (!pushSupported()) throw new Error('Browser push is not configured for this build.')
  const permission = await within(Notification.requestPermission(), 30000, 'Notification permission is still pending. Check your browser’s permission prompt, then try again.')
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
