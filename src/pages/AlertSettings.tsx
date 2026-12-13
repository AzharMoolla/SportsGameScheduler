import { BellRing, Mail, Smartphone } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAppState } from '../app/state-context'
import { Badge, Button, EmptyState, Panel } from '../components/ui'
import { SignUpNudge } from '../components/SignUpNudge'
import { getSupabaseClient } from '../lib/supabase'
import { configurePush, disableBrowserPush, enableBrowserPush, pushSupported } from '../lib/push'
import {
  alertKey,
  loadAlertAvailability,
  type AlertAvailability,
  defaultAlertPref,
  deleteAlertPreference,
  loadAlertPreferences,
  resolveFollowLabels,
  saveAlertPreference,
  type AlertChannelPref,
  type FollowLabel,
} from '../data/alerts'
import { ALERT_KIND_COPY } from '../../supabase/functions/_shared/alert-copy'
import { useFanAccess } from '../lib/useFanAccess'
import { FanFeatureGate } from '../components/FanFeatureGate'

const LEAD_OPTIONS = [
  { value: 15, label: '15 min before' },
  { value: 30, label: '30 min before' },
  { value: 60, label: '1 hour before' },
  { value: 180, label: '3 hours before' },
  { value: 1440, label: '1 day before' },
]

const ALERT_OPTIONS: Array<{
  key: keyof Pick<
    AlertChannelPref,
    | 'notifyTimeChanges'
    | 'notifyCancellations'
    | 'notifyNewEvents'
    | 'notifyParticipantUpdates'
    | 'notifyVenueChanges'
    | 'notifyBroadcastUpdates'
  >
  copyKey: keyof typeof ALERT_KIND_COPY
}> = [
  { key: 'notifyTimeChanges', copyKey: 'time_change' },
  { key: 'notifyParticipantUpdates', copyKey: 'participant_update' },
  { key: 'notifyVenueChanges', copyKey: 'venue_change' },
  { key: 'notifyBroadcastUpdates', copyKey: 'broadcast_update' },
  { key: 'notifyNewEvents', copyKey: 'new_event' },
  { key: 'notifyCancellations', copyKey: 'cancellation' },
]

export function AlertSettingsPage() {
  const { auth, follows } = useAppState()
  const fanAccess = useFanAccess()
  const [labels, setLabels] = useState<FollowLabel[]>([])
  const [prefs, setPrefs] = useState<Record<string, AlertChannelPref>>({})
  const [loadedKey, setLoadedKey] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [availability, setAvailability] = useState<AlertAvailability | null>(null)
  useEffect(() => {
    loadAlertAvailability().then(status => { configurePush(status.vapidPublicKey); setAvailability(status) }).catch(() => setMessage('Delivery status is temporarily unavailable. Your saved preferences are unchanged.'))
  }, [])
  // Permission priming: explain push before triggering the browser's permission prompt, so a
  // user who isn't ready taps "Not now" instead of "Block" (which is sticky and hard to undo).
  const [pushPriming, setPushPriming] = useState<string | null>(null)

  const userId = auth.user?.id
  const followKey = useMemo(
    () => follows.map(f => alertKey(f.targetType, f.targetId)).sort().join(','),
    [follows],
  )
  const dataKey = userId ? `${userId}|${followKey}` : ''
  const loading = Boolean(userId) && loadedKey !== dataKey

  useEffect(() => {
    let cancelled = false
    getSupabaseClient().then(async (supabase) => {
      if (cancelled) return
      if (!userId || !supabase) {
        setLabels([])
        setPrefs({})
        setLoadedKey(dataKey)
        return
      }
      const [resolved, existing] = await Promise.all([
        resolveFollowLabels(supabase, follows),
        loadAlertPreferences(supabase, userId),
      ])
      if (cancelled) return
      setLabels(resolved)
      setPrefs(Object.fromEntries(existing.map((p) => [alertKey(p.targetType, p.targetId), p])))
      setLoadedKey(dataKey)
    }).catch(() => {
      if (!cancelled) {
        setMessage('Could not load alert preferences. Please reload to try again.')
        setLoadedKey(dataKey)
      }
    })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataKey])

  async function persist(pref: AlertChannelPref) {
    if (busy) return
    setBusy(true)
    try {
      const supabase = await getSupabaseClient()
      if (!supabase || !userId) throw new Error('Sign in to save alerts.')
      await saveAlertPreference(supabase, userId, pref)
      setPrefs(current => ({ ...current, [alertKey(pref.targetType, pref.targetId)]: pref }))
      setMessage('Alerts updated.')
    } catch {
      setMessage('Could not save alerts. Your previous settings are still in place. Please try again.')
    } finally { setBusy(false) }
  }

  async function disable(label: FollowLabel) {
    if (busy) return
    setBusy(true)
    try {
      const supabase = await getSupabaseClient()
      if (!supabase || !userId) throw new Error('Sign in to save alerts.')
      await deleteAlertPreference(supabase, userId, label.type, label.id)
      setPrefs(current => { const next = { ...current }; delete next[alertKey(label.type, label.id)]; return next })
      setMessage('Alerts turned off for that follow.')
    } catch { setMessage('Could not turn off alerts. Please try again.') }
    finally { setBusy(false) }
  }

  function toggleEmail(label: FollowLabel, on: boolean) {
    if (on) void persist(defaultAlertPref(label.type, label.id))
    else void disable(label)
  }

  async function togglePush(pref: AlertChannelPref, on: boolean) {
    if (!userId || busy) return
    try {
      if (on) await enableBrowserPush(userId)
      // A per-follow opt-out must preserve this device's subscription for other follows.
      await persist({ ...pref, pushEnabled: on })
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Browser push could not be updated.')
    }
  }

  async function setDevicePush(on: boolean) {
    if (!userId || busy) return
    setBusy(true)
    try {
      if (on) await enableBrowserPush(userId)
      else await disableBrowserPush()
      setMessage(on ? 'This device can now receive your enabled push alerts.' : 'Push disabled on this device. Your other devices and follow preferences are unchanged.')
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not update this device.') }
    finally { setBusy(false) }
  }

  const deliveryNotice = !availability
    ? 'Checking email and push delivery status…'
    : !availability.enabled
      ? 'Email and push delivery are not active yet. You can save your preferences now and use calendar reminders below.'
      : [availability.email ? 'Email reminders are available.' : 'Email delivery is awaiting sender setup.', availability.push ? 'Push reminders are available on supported devices.' : 'Push delivery is awaiting setup.'].join(' ')

  if (!auth.configured) {
    return <EmptyState title="Alerts unavailable" body="Alert settings will appear here once account sync is connected." />
  }

  if (!fanAccess.allowed) return <FanFeatureGate feature="alerts" ready={fanAccess.ready} signedIn={Boolean(auth.user)} />

  if (!auth.user) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <BellRing size={20} className="text-primary" />
          <div>
            <h1 className="text-[clamp(1.618rem,4vw,2.618rem)] font-extrabold leading-tight text-primary">Alerts</h1>
            <p className="text-sm text-muted">
              Get a heads-up the moment a followed event's time, venue, lineup, or status changes.
            </p>
          </div>
        </div>
        <p className="text-sm text-muted" role="status">{deliveryNotice}</p>
        <SignUpNudge trigger="alerts" />
        <Link to="/my-schedule">
          <Button variant="ghost">Back to My Schedule</Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <Panel><p className="text-sm text-muted">{deliveryNotice}</p></Panel>
      <div className="flex items-center gap-2">
        <BellRing size={20} className="text-primary" />
        <div>
          <h1 className="text-[clamp(1.618rem,4vw,2.618rem)] font-extrabold leading-tight text-primary">Alerts</h1>
          <p className="text-sm text-muted">
            Choose which schedule changes matter, and where Silbo should send them. Email goes to{' '}
            {auth.user.email ?? 'your account email'}.
          </p>
        </div>
      </div>

      <Panel className="space-y-2 border-primary/15 bg-primary/5 text-sm text-muted">
        <p className="font-semibold text-ink/85">How Silbo alerts work</p>
        <ul className="space-y-1.5">
          <li className="flex gap-2">
            <Mail size={14} className="mt-0.5 shrink-0 text-primary" />
            <span><strong className="font-semibold text-ink/85">Email</strong> goes to your account address ({auth.user.email ?? 'your account email'}). Every email has a one-tap link back here to change or stop it.</span>
          </li>
          <li className="flex gap-2">
            <Smartphone size={14} className="mt-0.5 shrink-0 text-primary" />
            <span><strong className="font-semibold text-ink/85">Browser push</strong> is opt-in per device and asks your browser's permission first. Turn it off here or in your browser any time.</span>
          </li>
          <li className="flex gap-2">
            <BellRing size={14} className="mt-0.5 shrink-0 text-primary" />
            <span>We only message you about <strong className="font-semibold text-ink/85">sports, leagues, teams and games you follow</strong> — never marketing. Nothing sends until you switch a follow on below.</span>
          </li>
        </ul>
      </Panel>

      <Panel className="space-y-2 text-sm text-muted">
        <p>Push preferences sync to your account. Register each phone or browser that should receive them. On iPhone or iPad, add Silbo to your Home Screen and open it there first.</p>
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy || !availability?.push || !pushSupported()} onClick={() => void setDevicePush(true)}>Enable push on this device</Button>
          <Button variant="ghost" disabled={busy} onClick={() => void setDevicePush(false)}>Disable push on this device</Button>
        </div>
      </Panel>
      <Panel className="space-y-2 text-sm text-muted"><p>Calendar reminders work through your calendar app. Choose reminder times when exporting or subscribing to your schedule, then allow notifications in that app. Subscription refresh and reminder support depend on your calendar provider.</p><Link className="font-semibold text-primary underline" to="/calendar">Set up calendar reminders</Link></Panel>
      {message && <p role="status" className="text-sm font-medium text-primary">{message}</p>}
      {loading ? (
        <p className="board-label py-10 text-center text-muted">Loading alerts…</p>
      ) : labels.length === 0 ? (
        <EmptyState
          title="No follows to alert on yet"
          body="Follow a sport, league, team or game, then come back to set reminders."
        >
          <Link to="/explore">
            <Button variant="ghost">Explore sports</Button>
          </Link>
        </EmptyState>
      ) : (
        <>
          {labels.map((label) => {
            const pref = prefs[alertKey(label.type, label.id)]
            const on = Boolean(pref)
            return (
              <Panel key={alertKey(label.type, label.id)} className="space-y-3" style={{ borderRadius: 20, padding: 12 }}><fieldset disabled={busy} className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold">{label.name}</h3>
                    <Badge tone="muted">{label.type}</Badge>
                  </div>
                  <label className="flex items-center gap-2 text-sm font-semibold">
                    <input type="checkbox" checked={on} onChange={(e) => toggleEmail(label, e.target.checked)} />
                    Alerts on
                  </label>
                </div>

                {on && pref && (
                  <div className="space-y-3 border-t border-primary/10 pt-3">
                    <div className="grid gap-2 sm:grid-cols-2">
                      <label className="silbo-check-row has-checked:border-primary/35 flex items-center justify-between gap-3 rounded-lg border border-primary/15 bg-page/45 px-3 py-2 text-sm text-ink/75">
                        <span className="inline-flex items-center gap-2 font-semibold">
                          <Mail size={14} className="text-primary" /> Email
                        </span>
                        <input
                          type="checkbox"
                          checked={pref.emailEnabled}
                          onChange={(e) => persist({ ...pref, emailEnabled: e.target.checked })}
                        />
                      </label>
                      <label className="silbo-check-row has-checked:border-primary/35 flex items-center justify-between gap-3 rounded-lg border border-primary/15 bg-page/45 px-3 py-2 text-sm text-ink/75">
                        <span>
                          <span className="inline-flex items-center gap-2 font-semibold">
                            <Smartphone size={14} className="text-primary" /> Browser push
                          </span>
                          <span className="mt-0.5 block text-xs text-muted">
                            {availability?.push && pushSupported()
                              ? 'Enable on each device you want alerts on.'
                              : 'On iPhone or iPad, add Silbo to your Home Screen and open it there. Push requires a supported browser and active delivery.'}
                          </span>
                        </span>
                        <input
                          type="checkbox"
                          checked={pref.pushEnabled}
                          disabled={!pref.pushEnabled && (!availability?.push || !pushSupported())}
                          onChange={(e) => {
                            const wantsOn = e.target.checked
                            const needsPermission =
                              typeof Notification !== 'undefined' && Notification.permission !== 'granted'
                            if (wantsOn && needsPermission) setPushPriming(alertKey(label.type, label.id))
                            else void togglePush(pref, wantsOn)
                          }}
                        />
                      </label>
                    </div>

                    {pushPriming === alertKey(label.type, label.id) && (
                      <div className="rounded-lg border border-primary/25 bg-primary/8 px-3 py-2.5">
                        <p className="text-sm font-semibold text-ink/85">Enable browser push on this device?</p>
                        <p className="mt-1 text-xs text-muted">
                          Your browser will ask for notification permission. You'll get a popup when{' '}
                          <strong className="font-semibold text-ink/75">{label.name}</strong> has a kickoff reminder or
                          schedule change — even when Silbo isn't open. Turn it off here or in your browser any time.
                        </p>
                        <div className="mt-2 flex gap-2">
                          <Button
                            variant="solid"
                            className="px-3 py-1 text-xs"
                            onClick={() => {
                              setPushPriming(null)
                              void togglePush(pref, true)
                            }}
                          >
                            Allow push
                          </Button>
                          <Button variant="ghost" className="px-3 py-1 text-xs" onClick={() => setPushPriming(null)}>
                            Not now
                          </Button>
                        </div>
                      </div>
                    )}

                    <label className="flex items-center justify-between gap-2 rounded-lg border border-primary/15 bg-page/45 px-3 py-2 text-sm text-ink/75">
                      <span>
                        <span className="block font-semibold">{ALERT_KIND_COPY.reminder.settingLabel}</span>
                        <span className="text-xs text-muted">{ALERT_KIND_COPY.reminder.description}</span>
                      </span>
                      <select
                        value={pref.remindMinutesBefore}
                        onChange={(e) => persist({ ...pref, remindMinutesBefore: Number(e.target.value) })}
                        className="shrink-0 rounded-lg border border-primary/20 bg-surface px-2 py-1 text-sm"
                      >
                        {LEAD_OPTIONS.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <div className="grid gap-2 md:grid-cols-2">
                      {ALERT_OPTIONS.map(({ key, copyKey }) => {
                        const copy = ALERT_KIND_COPY[copyKey]
                        return (
                          <label
                            key={key}
                            className="silbo-check-row has-checked:border-primary/35 flex items-start gap-3 rounded-lg border border-primary/15 bg-page/45 px-3 py-2 text-sm text-ink/75"
                          >
                            <input
                              className="mt-1"
                              type="checkbox"
                              checked={Boolean(pref[key])}
                              onChange={(e) => persist({ ...pref, [key]: e.target.checked })}
                            />
                            <span>
                              <span className="block font-semibold">{copy.settingLabel}</span>
                              <span className="text-xs text-muted">{copy.description}</span>
                            </span>
                          </label>
                        )
                      })}
                    </div>
                  </div>
                )}
              </fieldset></Panel>
            )
          })}

          <p className="text-xs text-muted">
            Changes save instantly to your account and apply across your devices. Alerts fire from the moment a
            followed event's time, venue, lineup, or status changes — Silbo never messages you about anything you
            don't follow.
          </p>
        </>
      )}
    </div>
  )
}
