import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Button, Panel, PanelHeading } from './ui'
import { getSupabaseClient } from '../lib/supabase'

type DiscordIdentity = { discord_user_id: string; display_name: string }

export function DiscordAccountLink({ userId }: { userId: string }) {
  const code = new URLSearchParams(useLocation().hash.slice(1)).get('discord') ?? ''
  const [linked, setLinked] = useState<DiscordIdentity | null>(null)
  const [candidate, setCandidate] = useState<{ code: string; identity: DiscordIdentity } | null>(null)
  const preview = candidate?.code === code ? candidate.identity : null
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    getSupabaseClient().then(async client => {
      if (!client) return
      const result = await client.rpc('my_discord_link')
      if (!active) return
      if (result.error) { setError('Discord linking is not available right now.'); return }
      setError('')
      setLinked(result.data)
      if (code) {
        const candidate = await client.rpc('preview_discord_link', { link_code: code })
        if (!active) return
        if (candidate.error) setError('This link is invalid or expired. Run /link again in Discord.')
        else setCandidate({ code, identity: candidate.data })
      }
    }).catch(() => { if (active) setError('Discord linking is not available right now.') })
    return () => { active = false }
  }, [userId, code])

  async function update(disconnect = false) {
    setBusy(true); setError('')
    try {
      const client = await getSupabaseClient()
      if (!client) throw Error('Account services unavailable.')
      const result = disconnect ? await client.rpc('disconnect_my_discord') : await client.rpc('request_discord_link', { link_code: code })
      if (result.error) throw Error(disconnect ? 'Could not disconnect. Try again.' : 'Could not approve this link. Run /link again, or disconnect the existing account first.')
      setCandidate(null)
      if (disconnect) setLinked(null)
      setStatus(disconnect ? 'Discord disconnected. Your subscription is unchanged.' : 'Approved. Return to Discord and run /confirm within ten minutes to finish linking.')
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search + '#discord')
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not update Discord linking.') }
    finally { setBusy(false) }
  }

  return <Panel id="discord">
    <PanelHeading title="Discord" subtitle="Use your existing Silbo Fan subscription in Discord. Linking does not create another charge." />
    <p className="mb-3 text-sm"><Link className="font-semibold text-primary" to="/discord">Add Silbo to a server and view setup instructions</Link></p>
    {linked ? <div className="space-y-3"><p>Connected to <strong>{linked.display_name}</strong> <span className="text-sm text-muted">({linked.discord_user_id})</span>.</p><Button variant="subtle" disabled={busy} onClick={() => update(true)}>Disconnect Discord</Button></div>
      : preview ? <div className="space-y-3"><p>Connect this Silbo account to <strong>{preview.display_name}</strong> <span className="text-sm text-muted">({preview.discord_user_id})</span>?</p><p className="text-sm text-muted">Only approve if you ran /link from this Discord account. You must also confirm inside Discord. Your saved public fixtures will be available privately through /myschedule while Fan is active.</p><Button disabled={busy} onClick={() => update()}>Approve account link</Button></div>
      : <p className="text-sm text-muted">Run /link using the Silbo bot, open its private link here, approve it, then run /confirm in Discord. Free schedule searches do not require linking.</p>}
    {status && <p role="status" className="mt-3 text-sm text-ink">{status}</p>}
    {error && <p role="alert" className="mt-3 text-sm text-flap-chg">{error}</p>}
  </Panel>
}
