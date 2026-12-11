import type { SupabaseClient } from '@supabase/supabase-js'
import type { Follow } from '../lib/store'
import { isDbFollow } from './userData'

// Alert preferences live server-side (alert_preferences) because the notifications worker
// materializes reminders from user_follows × alert_preferences. They require an account.

export type AlertChannelPref = {
  targetType: Follow['targetType']
  targetId: string
  emailEnabled: boolean
  pushEnabled: boolean
  remindMinutesBefore: number
  notifyTimeChanges: boolean
  notifyCancellations: boolean
  notifyNewEvents: boolean
  notifyParticipantUpdates: boolean
  notifyVenueChanges: boolean
  notifyBroadcastUpdates: boolean
}

export type FollowLabel = { id: string; name: string; type: Follow['targetType'] }
export const alertKey = (type: string, id: string) => `${type}:${id}`

export function defaultAlertPref(targetType: Follow['targetType'], targetId: string, lead = 60): AlertChannelPref {
  return {
    targetType,
    targetId,
    emailEnabled: true,
    pushEnabled: false,
    remindMinutesBefore: lead,
    notifyTimeChanges: true,
    notifyCancellations: true,
    notifyNewEvents: true,
    notifyParticipantUpdates: true,
    notifyVenueChanges: true,
    notifyBroadcastUpdates: true,
  }
}

export async function loadAlertPreferences(supabase: SupabaseClient, userId: string): Promise<AlertChannelPref[]> {
  const { data, error } = await supabase
    .from('alert_preferences')
    .select(
      'target_type, target_id, email_enabled, push_enabled, remind_minutes_before, notify_time_changes, notify_cancellations, notify_new_events, notify_participant_updates, notify_venue_changes, notify_broadcast_updates',
    )
    .eq('user_id', userId)
  if (error) throw error
  return (data ?? []).map((r) => ({
    targetType: r.target_type as Follow['targetType'],
    targetId: r.target_id as string,
    emailEnabled: r.email_enabled as boolean,
    pushEnabled: r.push_enabled as boolean,
    remindMinutesBefore: r.remind_minutes_before as number,
    notifyTimeChanges: r.notify_time_changes as boolean,
    notifyCancellations: r.notify_cancellations as boolean,
    notifyNewEvents: (r.notify_new_events ?? true) as boolean,
    notifyParticipantUpdates: (r.notify_participant_updates ?? true) as boolean,
    notifyVenueChanges: (r.notify_venue_changes ?? true) as boolean,
    notifyBroadcastUpdates: (r.notify_broadcast_updates ?? true) as boolean,
  }))
}

export async function saveAlertPreference(supabase: SupabaseClient, userId: string, pref: AlertChannelPref): Promise<void> {
  const { error } = await supabase.from('alert_preferences').upsert(
    {
      user_id: userId,
      target_type: pref.targetType,
      target_id: pref.targetId,
      email_enabled: pref.emailEnabled,
      push_enabled: pref.pushEnabled,
      remind_minutes_before: pref.remindMinutesBefore,
      notify_time_changes: pref.notifyTimeChanges,
      notify_cancellations: pref.notifyCancellations,
      notify_new_events: pref.notifyNewEvents,
      notify_participant_updates: pref.notifyParticipantUpdates,
      notify_venue_changes: pref.notifyVenueChanges,
      notify_broadcast_updates: pref.notifyBroadcastUpdates,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,target_type,target_id' },
  )
  if (error) throw error
}

export async function deleteAlertPreference(
  supabase: SupabaseClient,
  userId: string,
  targetType: string,
  targetId: string,
): Promise<void> {
  const { error } = await supabase
    .from('alert_preferences')
    .delete()
    .eq('user_id', userId)
    .eq('target_type', targetType)
    .eq('target_id', targetId)
  if (error) throw error
}

// Resolve human names for the user's followed leagues + competitors so the alerts list is readable.
export async function resolveFollowLabels(
  supabase: SupabaseClient,
  follows: Follow[],
): Promise<FollowLabel[]> {
  const labels: FollowLabel[] = []
  const tables = { sport: 'sports', league: 'leagues', competitor: 'competitors', team: 'competitors', event: 'events', custom_league: 'custom_leagues' } as const
  for (const [type, table] of Object.entries(tables)) {
    const ids = [...new Set(follows.filter(f => f.targetType === type && isDbFollow(f)).map(f => f.targetId))]
    for (let offset = 0; offset < ids.length; offset += 100) {
      const field = type === 'event' ? 'title' : 'name'
      const { data, error } = await supabase.from(table).select(`id, ${field}`).in('id', ids.slice(offset, offset + 100))
      if (error) throw error
      for (const row of (data ?? []) as unknown as Array<{ id: string; name?: string; title?: string }>) {
        labels.push({ id: row.id, name: row.name ?? row.title ?? 'Followed event', type: type as Follow['targetType'] })
      }
    }
  }
  return labels
}

export type AlertAvailability = { enabled: boolean; email: boolean; push: boolean; vapidPublicKey: string }
export async function loadAlertAvailability(): Promise<AlertAvailability> {
  const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/notifications`, { signal: AbortSignal.timeout(10000) })
  if (!response.ok) throw new Error('Alert delivery status is temporarily unavailable.')
  return response.json()
}
