import { ALERT_KIND_COPY, normalizeAlertKind, type AlertCopy, type AlertCopyEvent, type AlertKind } from './alert-copy.ts'
import { emailButton, escapeEmailHtml as escapeHtml, renderEmailShell, safeEmailUrl } from './email-shell.ts'

export type WatchOption = { name: string; url: string; providerKey?: string | null }
type RenderAlertEmailOptions = {
  appUrl: string
  brandName?: string
  copy: AlertCopy
  event: AlertCopyEvent
  manageUrl: string
  eventUrl?: string
  kind?: string
  displayTimezone?: string | null
  hour12?: boolean | null
  region?: string | null
  watch?: WatchOption[]
  calendarUrl?: string | null
  nowMs?: number
}
const UPCOMING_KINDS = new Set(['reminder', 'time_change', 'time_set', 'new_event', 'participant_update', 'venue_change'])

type AlertVisualTheme = {
  flapClass: 'flap-ok' | 'flap-amber' | 'flap-alert' | 'flap-cyan'
  flapBg: string
  flapBorder: string
  flapText: string
  headerAccent: string
  stubBg: string
  stubKicker: string
  stubMeta: string
  ticketNote: string
}

const ALERT_THEMES: Record<AlertKind, AlertVisualTheme> = {
  reminder: {
    flapClass: 'flap-ok',
    flapBg: '#e5eee3',
    flapBorder: '#0b6f44',
    flapText: '#155433',
    headerAccent: '#54ff9f',
    stubBg: '#e5eee3',
    stubKicker: '#24583c',
    stubMeta: '#355947',
    ticketNote: 'Start shown in your selected timezone.',
  },
  time_set: {
    flapClass: 'flap-ok',
    flapBg: '#e5eee3',
    flapBorder: '#0b6f44',
    flapText: '#155433',
    headerAccent: '#54ff9f',
    stubBg: '#e5eee3',
    stubKicker: '#24583c',
    stubMeta: '#355947',
    ticketNote: 'Confirmed kickoff shown in your selected timezone.',
  },
  time_change: {
    flapClass: 'flap-amber',
    flapBg: '#f5ecdf',
    flapBorder: '#9b6532',
    flapText: '#764819',
    headerAccent: '#f0b93f',
    stubBg: '#e5eee3',
    stubKicker: '#764819',
    stubMeta: '#355947',
    ticketNote: 'Updated start shown in your selected timezone.',
  },
  venue_change: {
    flapClass: 'flap-amber',
    flapBg: '#f5ecdf',
    flapBorder: '#9b6532',
    flapText: '#764819',
    headerAccent: '#f0b93f',
    stubBg: '#e5eee3',
    stubKicker: '#764819',
    stubMeta: '#355947',
    ticketNote: 'Updated venue · start shown in your selected timezone.',
  },
  cancellation: {
    flapClass: 'flap-alert',
    flapBg: '#f7e7e1',
    flapBorder: '#9b372c',
    flapText: '#8b3028',
    headerAccent: '#ff6a55',
    stubBg: '#f7e7e1',
    stubKicker: '#8b3028',
    stubMeta: '#723f39',
    ticketNote: 'Cancelled or postponed — check the event page before making plans.',
  },
  new_event: {
    flapClass: 'flap-cyan',
    flapBg: '#e5eff0',
    flapBorder: '#28616a',
    flapText: '#245b65',
    headerAccent: '#45c7d4',
    stubBg: '#e5eff0',
    stubKicker: '#245b65',
    stubMeta: '#35575b',
    ticketNote: 'Added to your followed board · shown in your selected timezone.',
  },
  participant_update: {
    flapClass: 'flap-cyan',
    flapBg: '#e5eff0',
    flapBorder: '#28616a',
    flapText: '#245b65',
    headerAccent: '#45c7d4',
    stubBg: '#e5eff0',
    stubKicker: '#245b65',
    stubMeta: '#35575b',
    ticketNote: 'Updated matchup · start shown in your selected timezone.',
  },
  broadcast_update: {
    flapClass: 'flap-cyan',
    flapBg: '#e5eff0',
    flapBorder: '#28616a',
    flapText: '#245b65',
    headerAccent: '#45c7d4',
    stubBg: '#e5eff0',
    stubKicker: '#245b65',
    stubMeta: '#35575b',
    ticketNote: 'Viewing guide updated · start shown in your selected timezone.',
  },
}

export function formatAlertStart(startsAt: string | null | undefined, timezone: string, hour12?: boolean | null, dateOnly = false) {
  if (!startsAt || !Number.isFinite(new Date(startsAt).getTime())) return null
  const date = new Date(startsAt)
  if (dateOnly) {
    const day = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(date)
    return { day, time: 'Time TBD', zone: '', timezone: 'Date only', full: `${day}, time to be confirmed` }
  }
  try {
    const day = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: timezone }).format(date)
    const time = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hour12: hour12 ?? undefined, timeZone: timezone }).format(date)
    const zone = new Intl.DateTimeFormat('en-US', { timeZoneName: 'short', timeZone: timezone }).formatToParts(date).find(part => part.type === 'timeZoneName')?.value ?? timezone
    return { day, time, zone, timezone, full: `${day}, ${time} ${zone}` }
  } catch {
    return { day: 'UTC', time: date.toUTCString(), zone: 'UTC', timezone: 'UTC', full: date.toUTCString() }
  }
}

function countdownLabel(startsAt?: string | null, nowMs = Date.now()) {
  const minutes = startsAt ? Math.ceil((new Date(startsAt).getTime() - nowMs) / 60000) : NaN
  if (!Number.isFinite(minutes) || minutes <= 0) return null
  if (minutes < 90) return `Starts in about ${minutes} minute${minutes === 1 ? '' : 's'}`
  const hours = Math.round(minutes / 60)
  if (hours < 36) return `Starts in about ${hours} hour${hours === 1 ? '' : 's'}`
  const days = Math.round(hours / 24)
  return `Starts in about ${days} day${days === 1 ? '' : 's'}`
}

export function renderSilboAlertEmail(options: RenderAlertEmailOptions) {
  const appUrl = safeEmailUrl(options.appUrl).replace(/\/$/, '')
  const eventUrl = safeEmailUrl(options.eventUrl, appUrl)
  const manageUrl = safeEmailUrl(options.manageUrl, `${appUrl}/settings/alerts`)
  const start = formatAlertStart(options.event.starts_at, options.displayTimezone || options.event.timezone || 'UTC', options.hour12, options.event.starts_at_tbd)
  const kind = normalizeAlertKind(options.kind ?? 'reminder')
  const kindLabel = ALERT_KIND_COPY[kind].label
  const visual = ALERT_THEMES[kind]
  const countdown = !options.event.starts_at_tbd && UPCOMING_KINDS.has(kind) ? countdownLabel(options.event.starts_at, options.nowMs) : null
  const watch = (options.watch ?? []).filter(item => safeEmailUrl(item.url, '')).slice(0, 4)
  const calendarUrl = kind === 'cancellation' || options.event.starts_at_tbd ? '' : safeEmailUrl(options.calendarUrl, '')

  const text = [
    kindLabel,
    options.event.title,
    options.copy.lead,
    countdown,
    options.event.league_name ? `League: ${options.event.league_name}` : '',
    start ? `Start: ${start.full} (${start.timezone})` : 'Start: Time to be confirmed',
    options.event.venue_name ? `Venue: ${options.event.venue_name}` : '',
    ...watch.map(item => `Check coverage${options.region ? ` (${options.region})` : ''}: ${item.name} — ${safeEmailUrl(item.url)}`),
    watch.length ? 'Confirm coverage with the broadcaster. Location, subscription and blackout restrictions can apply.' : '',
    `View event: ${eventUrl}`,
    calendarUrl ? `Add to calendar: ${calendarUrl}` : '',
    `My schedule: ${appUrl}/my-schedule`,
    `Manage alerts: ${manageUrl}`,
  ].filter(Boolean).join('\n')

  const statusHtml = `<div style="margin:0 0 16px"><span class="${visual.flapClass}" style="display:inline-block;margin:0 8px 6px 0;padding:5px 10px;border:1px solid ${visual.flapBorder};border-radius:4px;background:${visual.flapBg};color:${visual.flapText};font:700 11px/1.3 'IBM Plex Mono','SF Mono',Consolas,'Courier New',monospace;letter-spacing:1.8px;text-transform:uppercase">${escapeHtml(kindLabel.toUpperCase())}</span>${countdown ? `<span class="countdown-pill tabular" style="display:inline-block;margin:0 0 6px;padding:5px 10px;border:1px solid #bdcdbc;border-radius:999px;background:#edf1e6;color:#385044;font:600 12px/1.3 'Segoe UI',-apple-system,BlinkMacSystemFont,Roboto,Helvetica,Arial,sans-serif">${escapeHtml(countdown)} &middot; at send time</span>` : ''}</div>`

  const watchHtml = watch.length
    ? `<div style="margin-top:24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:10px"><tr><td valign="middle"><span class="ticket-label" style="color:#53675f;font:700 11px/1.4 'IBM Plex Mono','SF Mono',Consolas,'Courier New',monospace;letter-spacing:1.8px;text-transform:uppercase">Where to watch</span></td>${options.region ? `<td valign="middle" align="right"><span class="region-pill" style="display:inline-block;padding:2px 8px;border:1px solid #bdcdbc;border-radius:999px;background:#edf1e6;color:#385044;font:700 10px/1.4 'IBM Plex Mono','SF Mono',Consolas,'Courier New',monospace;letter-spacing:1.4px">${escapeHtml(options.region)}</span></td>` : ''}</tr></table><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${watch
        .map(
          item =>
            `<tr><td style="padding:0 0 8px"><a class="watch-card email-link" href="${escapeHtml(safeEmailUrl(item.url))}" style="display:block;padding:12px 14px;border:1px solid #c8d1c3;border-left:4px solid #0b6f44;border-radius:8px;background:#f3f2e8;color:#17352d;text-decoration:none"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td valign="middle" class="email-copy" style="color:#17352d;font:700 14px/1.4 'Segoe UI',-apple-system,BlinkMacSystemFont,Roboto,Helvetica,Arial,sans-serif">${escapeHtml(item.name)}</td><td valign="middle" align="right" style="padding-left:10px;white-space:nowrap"><span class="watch-cta" style="display:inline-block;padding:4px 9px;border:1px solid #abc4ad;border-radius:6px;background:#e5eee3;color:#0b6f44;font:700 11px/1.2 'IBM Plex Mono','SF Mono',Consolas,'Courier New',monospace;letter-spacing:0.6px;text-transform:uppercase">Official &rarr;</span></td></tr></table></a></td></tr>`,
        )
        .join('')}</table><p class="email-muted" style="margin:4px 0 0;color:#53675f;font:400 12px/1.6 'Segoe UI',-apple-system,BlinkMacSystemFont,Roboto,Helvetica,Arial,sans-serif">Confirm event coverage with the broadcaster. Location, subscription and blackout restrictions can apply.</p></div>`
    : ''

  const actionsHtml = calendarUrl
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:26px"><tr><td class="cta-cell" width="52%" valign="top" style="padding-right:6px">${emailButton('View event', eventUrl)}</td><td class="cta-cell cta-cell-last" width="48%" valign="top" style="padding-left:6px">${emailButton('Add to calendar', calendarUrl, true)}</td></tr></table>`
    : `<div style="margin-top:26px">${emailButton('View event', eventUrl)}</div>`

  const body = `${statusHtml}
<h1 class="title email-copy" style="margin:0;color:#17352d;font:900 31px/1.14 'Segoe UI',-apple-system,BlinkMacSystemFont,Roboto,Helvetica,Arial,sans-serif;letter-spacing:-0.6px">${escapeHtml(options.event.title)}</h1>
<p class="email-muted" style="margin:12px 0 22px;color:#53675f;font:400 16px/1.58 'Segoe UI',-apple-system,BlinkMacSystemFont,Roboto,Helvetica,Arial,sans-serif">${escapeHtml(options.copy.lead)}</p>
<table class="event-ticket" role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #b9cdbd;border-radius:12px;overflow:hidden;background:#f3f2e8"><tr>
<td class="time-cell" width="41%" valign="top" style="width:41%;padding:20px;background-color:${visual.stubBg};color:#17352d;border-right:2px dashed rgba(36,88,60,0.24)">
<p class="time-kicker" style="margin:0;color:${visual.stubKicker};font:700 11px/1.4 'IBM Plex Mono','SF Mono',Consolas,'Courier New',monospace;letter-spacing:1.6px;text-transform:uppercase">${escapeHtml(kind === 'cancellation' ? `${start?.day ?? 'Schedule'} · Off board` : (start?.day ?? 'Start time'))}</p>
<p class="time-value tabular" style="margin:8px 0;color:#17352d;font:900 26px/1.12 'Segoe UI',-apple-system,BlinkMacSystemFont,Roboto,Helvetica,Arial,sans-serif;letter-spacing:-0.4px;font-variant-numeric:tabular-nums">${escapeHtml(kind === 'cancellation' ? (start?.time ?? 'OFF BOARD') : (start?.time ?? 'TBD'))}</p>
<p class="time-meta tabular" style="margin:0;color:${visual.stubMeta};font:600 12px/1.5 'IBM Plex Mono','SF Mono',Consolas,'Courier New',monospace">${escapeHtml(start?.zone ?? 'TBD')}<br><span style="font-weight:400;opacity:0.92">${escapeHtml(start?.timezone ?? 'Time to be confirmed')}</span></p>
</td>
<td class="details-cell" valign="top" style="padding:20px;background-color:#f3f2e8">
<p class="ticket-label" style="margin:0;color:#53675f;font:700 10px/1.4 'IBM Plex Mono','SF Mono',Consolas,'Courier New',monospace;letter-spacing:1.6px;text-transform:uppercase">Competition</p>
<p class="email-copy" style="margin:4px 0 0;color:#17352d;font:800 16px/1.38 'Segoe UI',-apple-system,BlinkMacSystemFont,Roboto,Helvetica,Arial,sans-serif">${escapeHtml(options.event.league_name ?? 'Scheduled event')}</p>
${options.event.venue_name ? `<p class="ticket-label" style="margin:12px 0 0;color:#53675f;font:700 10px/1.4 'IBM Plex Mono','SF Mono',Consolas,'Courier New',monospace;letter-spacing:1.6px;text-transform:uppercase">Venue</p><p class="email-copy" style="margin:3px 0 0;color:#17352d;font:600 14px/1.4 'Segoe UI',-apple-system,BlinkMacSystemFont,Roboto,Helvetica,Arial,sans-serif">${escapeHtml(options.event.venue_name)}</p>` : ''}
<p class="email-muted" style="margin:14px 0 0;padding-top:10px;border-top:1px solid rgba(11,111,68,0.14);color:#53675f;font:400 12px/1.5 'Segoe UI',-apple-system,BlinkMacSystemFont,Roboto,Helvetica,Arial,sans-serif">${escapeHtml(visual.ticketNote)}</p>
</td></tr></table>
${watchHtml}${actionsHtml}`

  const html = renderEmailShell({
    title: options.copy.subject,
    preheader: options.copy.lead,
    eyebrow: 'Live schedule signal / your local time',
    body,
    appUrl,
    appearance: 'program',
    accentColor: visual.headerAccent,
    footer: `You enabled event alerts for your follows. <a class="email-link" href="${escapeHtml(manageUrl)}" style="color:#0b6f44;font-weight:700">Manage or stop alerts</a> at any time. Schedule and viewing details may change; open the event for the latest information.`,
  })
  return { subject: options.copy.subject, text, html }
}
