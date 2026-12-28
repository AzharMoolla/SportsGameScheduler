import { useCallback, useEffect, useMemo, useState, type PropsWithChildren } from 'react'
import type { User } from '@supabase/supabase-js'
import { AppStateContext } from './state-context'
import {
  getFollows,
  getPreferences,
  getSystemSurfaceMode,
  saveFollows,
  savePreferences,
  toggleFollow as storeToggleFollow,
  type Follow,
  type Preferences,
  type SurfaceMode,
} from '../lib/store'
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase'
import { SIGN_IN_PROVIDERS, type SignInProvider } from '../lib/authProviders'
import { canonicalFollow } from '../lib/leagueIdentity'
import { loadEventIdentities } from '../lib/eventIdentity'
import {
  isDbFollow,
  mergeFollowsOnSignIn,
  loadRemotePrefs,
  pushFollow,
  removeFollow,
  saveRemotePrefs,
} from '../data/userData'

// App-wide state: follows + display preferences, persisted through src/lib/store.ts (localStorage)
// and mirrored to Supabase (user_follows + profiles) once the user signs in. DB-eligible follows
// (sport/league/competitor/custom_league with uuid ids) sync; World Cup "team" follows stay local.

export function AppStateProvider({ children }: PropsWithChildren) {
  const [sessionSaves, setSessionSaves] = useState(() => {
    let ids: string[] = []
    try {
      const stored: unknown = JSON.parse(sessionStorage.getItem('mp.sessionEvents') ?? '[]')
      if (Array.isArray(stored)) ids = stored.filter(id => typeof id === 'string')
    } catch { /* Storage can be disabled in private browsing. */ }
    return { ids, revision: 0, added: false }
  })
  useEffect(() => {
    try {
      sessionStorage.setItem('mp.sessionEvents', JSON.stringify(sessionSaves.ids))
    } catch { /* The in-memory count still works. */ }
  }, [sessionSaves])
  const [follows, setFollows] = useState<Follow[]>(() => getFollows())
  const [prefs, setPrefsState] = useState<Preferences>(() => getPreferences())
  const [systemSurfaceMode, setSystemSurfaceMode] = useState<SurfaceMode>(() => getSystemSurfaceMode())
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured)
  const [user, setUser] = useState<User | null>(null)
  const [syncError, setSyncError] = useState('')

  useEffect(() => {
    let cancelled = false
    getSupabaseClient().then(async db => {
      if (!db) return
      if (getFollows().some(follow => follow.targetType === 'event')) await loadEventIdentities(db)
      if (!cancelled) setFollows(current => {
        const normalized = [...new Map(current.map(canonicalFollow).map(f => [`${f.targetType}:${f.targetId}:${f.intent}`, f])).values()]
        saveFollows(normalized)
        return normalized
      })
    }).catch(() => { if (!cancelled) setSyncError('Could not refresh saved-game identities. Your device copy is preserved; reload to retry.') })
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    let mounted = true
    let cleanup: (() => void) | undefined

    getSupabaseClient().then((supabase) => {
      if (!mounted || !supabase) return

      supabase.auth.getSession().then(({ data }) => {
        if (!mounted) return
        setUser(data.session?.user ?? null)
        setAuthReady(true)
      })

      const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
        setUser(session?.user ?? null)
        setAuthReady(true)
      })
      cleanup = () => listener.subscription.unsubscribe()
    })

    return () => {
      mounted = false
      cleanup?.()
    }
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const syncSystemTheme = () => setSystemSurfaceMode(media.matches ? 'broadcast' : 'program')
    syncSystemTheme()
    media.addEventListener('change', syncSystemTheme)
    return () => media.removeEventListener('change', syncSystemTheme)
  }, [])

  // On sign-in: merge local follows into the account and adopt server preferences.
  useEffect(() => {
    if (!user) return
    let cancelled = false
    getSupabaseClient().then(async (supabase) => {
      if (!supabase || cancelled) return
      const merged = await mergeFollowsOnSignIn(supabase, user.id, getFollows())
      if (cancelled) return
      saveFollows(merged)
      setFollows(merged)

      const remotePrefs = await loadRemotePrefs(supabase, user.id)
      if (cancelled) return
      if (remotePrefs && Object.keys(remotePrefs).length) {
        setPrefsState((current) => {
          const next = { ...current, ...remotePrefs }
          savePreferences(next)
          return next
        })
      } else {
        // First sign-in with no server profile yet: seed it from local prefs.
        await saveRemotePrefs(supabase, user.id, getPreferences())
      }
    }).catch(() => { if (!cancelled) setSyncError('Account sync failed. Your device copy is saved, but reminders may not reflect these changes. Reload to retry.') })
    return () => {
      cancelled = true
    }
  }, [user])

  const toggleFollow = useCallback(
    (follow: Follow) => {
      follow = canonicalFollow(follow)
      const next = storeToggleFollow(follow)
      setFollows(next)
      const nowFollowing = next.some(
        (f) => f.targetType === follow.targetType && f.targetId === follow.targetId && f.intent === follow.intent,
      )
      if (follow.targetType === 'event') {
        setSessionSaves(previous => {
          const id = follow.targetId
          if (previous.ids.includes(id) === nowFollowing) return previous
          return {
            ids: nowFollowing ? [...previous.ids, id] : previous.ids.filter(item => item !== id),
            revision: previous.revision + 1,
            added: nowFollowing,
          }
        })
      }
      if (user && isDbFollow(follow)) {
        getSupabaseClient().then(async (supabase) => {
          if (!supabase) return
          if (nowFollowing) await pushFollow(supabase, user.id, follow)
          else await removeFollow(supabase, user.id, follow)
        }).catch(() => setSyncError('Account sync failed. Your device copy is saved, but reminders may not reflect these changes. Reload to retry.'))
      }
    },
    [user],
  )

  const setPrefs = useCallback(
    (next: Preferences) => {
      savePreferences(next)
      setPrefsState(next)
      if (user) {
        getSupabaseClient().then(async (supabase) => {
          if (supabase) await saveRemotePrefs(supabase, user.id, next)
        }).catch(() => setSyncError('Account settings could not sync. Your device copy is saved; reload to retry.'))
      }
    },
    [user],
  )

  const followedTeams = useMemo(
    () => follows.filter((f) => f.targetType === 'team').map((f) => f.targetId),
    [follows],
  )
  const followedEventIds = useMemo(() => follows.filter(f => f.targetType === 'event').map(f => f.targetId), [follows])
  const followedLeagueIds = useMemo(
    () => follows.filter((f) => f.targetType === 'league').map((f) => f.targetId),
    [follows],
  )
  const followedCompetitorIds = useMemo(
    () => follows.filter((f) => f.targetType === 'competitor').map((f) => f.targetId),
    [follows],
  )

  const signInWithMagicLink = useCallback(async (email: string) => {
    const supabase = await getSupabaseClient()
    if (!supabase) throw new Error('Supabase is not configured')
    const { error } = await supabase.auth.signInWithOtp({
      email,
        options: { emailRedirectTo: ['/pricing','/store'].includes(window.location.pathname.replace(/\/+$/, '')) ? `${window.location.origin}/pricing?interval=${new URLSearchParams(window.location.search).get('interval') === 'month' ? 'month' : 'year'}` : window.location.origin },
    })
    if (error) throw error
  }, [])

  const signInWithProvider = useCallback(async (provider: SignInProvider) => {
    if (!SIGN_IN_PROVIDERS.some((option) => option.id === provider)) throw new Error('Unsupported sign-in provider')
    const supabase = await getSupabaseClient()
    if (!supabase) throw new Error('Supabase is not configured')
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: window.location.origin, ...(provider === 'azure' ? { scopes: 'email' } : {}) },
    })
    if (error) throw error
  }, [])

  const signOut = useCallback(async () => {
    const supabase = await getSupabaseClient()
    if (!supabase) return
    const { error } = await supabase.auth.signOut()
    if (error) throw error
  }, [])

  const value = useMemo(
    () => ({
      follows,
        syncError,
      toggleFollow,
      followedTeams,
      followedEventIds,
      sessionSaves,
      followedLeagueIds,
      followedCompetitorIds,
      prefs,
      surfaceMode: prefs.themeMode === 'system' ? systemSurfaceMode : prefs.themeMode,
      setPrefs,
      auth: {
        ready: authReady,
        user,
        configured: isSupabaseConfigured,
        signInWithMagicLink,
        signInWithProvider,
        signOut,
      },
    }),
    [
      authReady,
      follows,
        syncError,
      followedTeams,
      followedEventIds,
      sessionSaves,
      followedLeagueIds,
      followedCompetitorIds,
      prefs,
      systemSurfaceMode,
      setPrefs,
      signInWithProvider,
      signInWithMagicLink,
      signOut,
      toggleFollow,
      user,
    ],
  )

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>
}
