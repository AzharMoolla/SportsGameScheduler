import { useEffect, useState } from 'react'
import { useAppState } from '../app/state-context'
import { getSupabaseClient } from './supabase'

export function useFanAccess() {
  const { auth } = useAppState()
  const userId = auth.user?.id
  const [state, setState] = useState<{ userId?: string; allowed: boolean; ready: boolean }>({ allowed: false, ready: false })
  useEffect(() => {
    let stopped = false
    async function refresh() {
      if (!userId) { if (!stopped) setState({ userId, allowed: false, ready: true }); return }
      const client = await getSupabaseClient()
      const result = client ? await client.rpc('my_fan_access') : null
      if (!stopped) setState({ userId, allowed: result?.data === true && !result.error, ready: true })
    }
    void refresh()
    const onFocus = () => { void refresh() }
    window.addEventListener('focus', onFocus)
    const returning = new URLSearchParams(window.location.search).get('checkout') === 'success'
    let attempts = 0
    const timer = window.setInterval(() => { if (!returning || attempts++ < 30) onFocus() }, returning ? 2000 : 60_000)
    return () => { stopped = true; clearInterval(timer); window.removeEventListener('focus', onFocus) }
  }, [userId])
  return { allowed: state.userId === userId && state.allowed, ready: auth.ready && state.userId === userId && state.ready }
}
