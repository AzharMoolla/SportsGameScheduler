// Send anonymous schedule reads to our own edge cache (worker/public-data.ts) instead of straight to
// Supabase. Signed-in requests, writes and every other table go direct, as does everything if the
// cache is unavailable. Only the live site has the cache; dev and tests talk to Supabase.
const TABLES = /^(events|event_competitors|event_bouts|broadcasts|spotlight_events|watch_links|leagues|competitors|rpc\/public_sport_coverage)$/

export function edgeCachedPath(url: string, key: string, input: string, init?: RequestInit): string | null {
  const base = `${url}/rest/v1/`
  if (!input.startsWith(base) || (init?.method ?? 'GET') !== 'GET') return null
  const auth = new Headers(init?.headers).get('authorization')
  if (auth && auth !== `Bearer ${key}`) return null
  const { pathname, search } = new URL(input)
  const table = pathname.slice('/rest/v1/'.length)
  return TABLES.test(table) ? `/api/data/${table}${search}` : null
}

export function edgeCachedFetch(url: string, key: string): typeof fetch {
  return async (input, init) => {
    const path = typeof window !== 'undefined' && window.location.hostname === 'silbosports.com' && typeof input === 'string'
      ? edgeCachedPath(url, key, input, init) : null
    if (path) {
      try {
        const accept = new Headers(init?.headers).get('accept') ?? 'application/json'
        const res = await fetch(path, { headers: { accept }, signal: init?.signal, credentials: 'omit' })
        // 4xx from the database itself (bad filter, no single row) must reach the caller unchanged.
        if (res.headers.get('content-type')?.includes('json') && res.status < 500 && res.status !== 429) return res
      } catch (error) { if (init?.signal?.aborted) throw error }
    }
    return fetch(input, init)
  }
}
