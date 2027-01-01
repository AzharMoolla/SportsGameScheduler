import type { SupabaseClient } from '@supabase/supabase-js'
import { getSignInProviders } from './authProviders'
import { edgeCachedFetch } from './publicData'

// Publishable key only; safe to ship to browsers. RLS enforces what the client can read.
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

let clientPromise: Promise<SupabaseClient | null> | null = null
let publicClientPromise: Promise<Pick<SupabaseClient, 'from' | 'rpc'> | null> | null = null

export const isSupabaseConfigured = Boolean(url && key)

export async function getAvailableSignInProviders() {
  if (!url || !key) return []
  return getSignInProviders(url, key)
}

export function getSupabaseClient() {
  if (!isSupabaseConfigured) return Promise.resolve(null)
  clientPromise ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(url as string, key as string, { global: { fetch: edgeCachedFetch(url as string, key as string) } }),
  )
  return clientPromise
}

export function getPublicScheduleClient() {
  if (!url || !key) return Promise.resolve(null)
  publicClientPromise ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(url, key, {
      accessToken: async () => null,
      global: { fetch: edgeCachedFetch(url, key) },
    }),
  )
  return publicClientPromise
}
