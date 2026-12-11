import { useState } from 'react'
import { Link } from 'react-router-dom'
import { FanPlanBanner } from './FanPlanBanner'
import { Button } from './ui'
import { getSupabaseClient } from '../lib/supabase'

export function FanFeatureGate({ feature, ready, signedIn }: { feature: 'alerts' | 'calendar'; ready: boolean; signedIn: boolean }) {
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  async function stop() {
    setBusy(true)
    try {
      const client = await getSupabaseClient()
      if (!client) throw new Error('Account services unavailable')
      const { data } = await client.auth.getUser()
      if (!data.user) throw new Error('Please sign in first')
      const result = feature === 'alerts'
        ? await client.from('alert_preferences').delete().eq('user_id', data.user.id)
        : await client.from('calendar_feeds').update({ is_active: false }).eq('user_id', data.user.id)
      if (result.error) throw result.error
      setMessage(feature === 'alerts' ? 'Your managed alerts are turned off.' : 'Your live calendar feeds are paused.')
    } catch { setMessage('Could not save this change. Please try again.') }
    finally { setBusy(false) }
  }
  if (!ready) return <p role="status" className="py-8 text-ink/70">Checking your plan…</p>
  return <div className="mx-auto max-w-4xl space-y-5"><h1 className="font-display text-3xl text-ink">{feature === 'alerts' ? 'Managed reminders with Silbo Fan' : 'Live calendar sync with Silbo Fan'}</h1><FanPlanBanner title={feature === 'alerts' ? 'Get a heads-up before your team plays.' : 'Let your calendar keep up with the season.'} /><p className="text-sm text-ink/70">Your schedule and one-time calendar downloads stay free. <Link className="text-primary underline" to="/exports">Export your schedule</Link>.</p>{signedIn && <Button variant="ghost" disabled={busy} onClick={() => void stop()}>{feature === 'alerts' ? 'Turn off my managed alerts' : 'Pause my live calendar feeds'}</Button>}{message && <p role="status" className="text-sm text-ink/70">{message}</p>}</div>
}
