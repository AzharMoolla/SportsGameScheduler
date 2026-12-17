import { eventLabels, sportLabel } from '../../design/social-templates/labels.mjs'
// Zero-LLM deterministic caption composer for X, Bluesky, Threads/Instagram, and schedule roundups.

const ORIGIN = 'https://silbosports.com'

const KIND_HEADERS = {
  fixture_confirmed: 'FIXTURE CONFIRMED',
  fight_announcement: 'FIGHT ANNOUNCED',
  tournament_draw: 'DRAW CONFIRMED',
  race_schedule: 'RACE SCHEDULE',
  time_confirmed: 'START TIME SET',
  rescheduled: 'SCHEDULE UPDATE',
  schedule_drop: 'SCHEDULE DROP',
}

const SPORT_ROUTES = {
  soccer: 'soccer',
  basketball: 'basketball',
  american_football: 'football',
  hockey: 'hockey',
  baseball: 'baseball',
  tennis: 'tennis',
  golf: 'golf',
  motorsport: 'motorsport',
  combat_sports: 'combat',
  athletics: 'track',
  olympic_sports: 'olympic',
  cricket: 'cricket',
  rugby: 'rugby',
  volleyball: 'volleyball',
  handball: 'handball',
  cycling: 'cycling',
  snooker: 'snooker',
  darts: 'darts',
  esports: 'esports',
}

export const WORLD_ZONES = [
  { label: 'ET', city: 'NEW YORK', tz: 'America/New_York' },
  { label: 'PT', city: 'LOS ANGELES', tz: 'America/Los_Angeles' },
  { label: 'UK', city: 'LONDON', tz: 'Europe/London' },
  { label: 'CET', city: 'PARIS', tz: 'Europe/Paris' },
]

export function formatZoneClock(iso, tz, dayZone = null) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'TBD'
  const clock = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: tz,
  }).format(date)
  if (dayZone && formatShortDate(iso, tz) !== formatShortDate(iso, dayZone)) {
    return `${new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: tz }).format(date)} ${clock}`
  }
  return clock
}

export function formatShortDate(iso, tz = 'America/New_York') {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'Date TBD'
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: tz,
  }).format(date)
}

export function formatZoneStrip(iso, timeTbd = false) {
  if (!iso) return 'Date & start time TBD'
  if (timeTbd) return `${formatShortDate(iso, 'UTC')} · Start time TBD`
  const day = formatShortDate(iso, 'America/New_York')
  const clocks = WORLD_ZONES.map((z) => `${formatZoneClock(iso, z.tz, 'America/New_York')} ${z.label}`).join(' · ')
  return `${day} · ${clocks}`
}

export function buildEntityUrl(candidate, platform = 'x') {
  const ev = candidate.event ?? {}
  let basePath = '/explore'
  if (candidate.isBulkDrop && ev.leagueId) {
    basePath = `/leagues/${ev.leagueId}`
  } else if (ev.id && !String(ev.id).startsWith('league-drop-')) {
    basePath = `/events/${ev.id}`
  } else if (ev.sportKey && SPORT_ROUTES[ev.sportKey]) {
    basePath = `/sports/${SPORT_ROUTES[ev.sportKey]}`
  }
  const campaign = candidate.isCorrection ? 'correction' : candidate.kind
  return `${ORIGIN}${basePath}?utm_source=${encodeURIComponent(platform)}&utm_medium=social_bot&utm_campaign=${encodeURIComponent(campaign)}`
}

// X counts any URL as 23 characters via t.co wrapping.
export function estimateXLength(text) {
  const withoutUrls = String(text).replace(/https?:\/\/\S+/g, 'X'.repeat(23))
  return [...withoutUrls].length
}

function clampToMaxChars(lines, urlLine, maxChars, xUrlCounting = false) {
  const measure = (body) => (xUrlCounting ? estimateXLength(body) : [...body].length)
  const active = [...lines.filter(Boolean)]
  let full = [...active, urlLine].filter(Boolean).join('\n')
  if (measure(full) <= maxChars) return full

  while (active.length > 2 && measure([...active, urlLine].join('\n')) > maxChars) {
    active.splice(active.length - 1, 1)
  }
  full = [...active, urlLine].filter(Boolean).join('\n')
  if (measure(full) <= maxChars) return full

  // Truncate headline line cleanly if extraordinarily long
  const budget = maxChars - measure(`\n${urlLine}`) - 2
  const joined = active.join('\n')
  const chars = [...joined]
  return `${chars.slice(0, Math.max(20, budget)).join('').trimEnd()}…\n${urlLine}`
}

export function buildAnnouncementCaptions(candidate) {
  const ev = candidate.event
  const header = candidate.isCorrection
    ? `CORRECTION · ${String(ev.status === 'cancelled' ? 'CANCELLED' : ev.status === 'postponed' ? 'POSTPONED' : 'UPDATED')}`
    : KIND_HEADERS[candidate.kind] ?? 'SCHEDULE SIGNAL'

  const context = eventLabels(ev) || sportLabel(ev.sportKey)
  const leagueTag = context ? [header, context].join(' — ') : header
  const timeLine = ev.status === 'cancelled' ? 'Event cancelled.' : ev.status === 'postponed' ? 'New date and time unconfirmed.' : formatZoneStrip(ev.startsAt, candidate.timeTbd)
  const venueLine = ev.venue ? `Venue: ${ev.venue}` : null
  const correctionLine = candidate.isCorrection && candidate.changeSummary ? `Change: ${candidate.changeSummary}` : null

  let headline = ev.title
  if (candidate.isBulkDrop && candidate.bulkCount) {
    headline = `${ev.leagueName}: ${candidate.bulkCount} upcoming fixtures added`
  }

  const xUrl = buildEntityUrl(candidate, 'x')
  const bskyUrl = buildEntityUrl(candidate, 'bluesky')
  const threadsUrl = buildEntityUrl(candidate, 'threads')

  const xText = clampToMaxChars(
    [
      leagueTag,
      headline,
      correctionLine,
      timeLine,
      venueLine,
      'Local time + calendar sync:',
    ],
    `Build your schedule. Fan adds reminders.\n${xUrl}`,
    278,
    true,
  )

  const blueskyText = clampToMaxChars(
    [
      leagueTag,
      headline,
      correctionLine,
      timeLine,
      venueLine,
      'Convert to your timezone & add to calendar:',
    ],
    `Build your schedule. Fan adds reminders.\n${bskyUrl}`,
    298,
    false,
  )

  const sampleList =
    candidate.isBulkDrop && Array.isArray(candidate.sampleEvents) && candidate.sampleEvents.length
      ? candidate.sampleEvents
          .slice(0, 4)
          .map((s) => `• ${s.title} (${formatShortDate(s.startsAt, 'UTC')})`)
          .join('\n')
      : null

  const longForm = [
    leagueTag,
    '',
    headline,
    correctionLine,
    timeLine,
    venueLine,
    sampleList ? `\nHighlights:\n${sampleList}` : null,
    '',
    `See your local start time, regional where-to-watch links, and one-tap calendar export on Silbo Sports:`,
    threadsUrl,
  ]
    .filter((line) => line !== null)
    .join('\n')

  const altText = `${leagueTag}: ${headline}. ${timeLine}${ev.venue ? ` at ${ev.venue}` : ''}. Schedule card from Silbo Sports.`

  return {
    x: xText,
    bluesky: blueskyText,
    threads: clampToMaxChars(longForm.split('\n').filter(Boolean).slice(0, -1), threadsUrl, 498),
    mastodon: clampToMaxChars(longForm.split('\n').filter(Boolean).slice(0, -1), buildEntityUrl(candidate, 'mastodon'), 498),
    instagram: longForm,
    altText,
  }
}

const PERIOD_HEADERS = {
  daily: 'NEXT 24 HOURS IN SPORTS',
  weekly: 'THIS WEEK ON THE CALENDAR',
  monthly: 'MONTHLY MAJOR SCHEDULE',
}

const SPORT_EMOJI = {
  soccer: '⚽', basketball: '🏀', american_football: '🏈', hockey: '🏒', baseball: '⚾',
  tennis: '🎾', golf: '⛳', motorsport: '🏁', combat_sports: '🥊', athletics: '🏃',
  olympic_sports: '🏅', cricket: '🏏', rugby: '🏉', volleyball: '🏐', handball: '🤾',
  cycling: '🚴', snooker: '🎱', darts: '🎯', esports: '🎮',
}

function roundupTeaser(period, events, windowLabel, url, maxChars, measure) {
  const title = { daily: 'Your next 24 hours in sports', weekly: 'This week in sports', monthly: 'This month in sports' }[period] ?? 'Your sports schedule'
  const blocks = events.slice(0, 2).map(event => {
    const dateOnly = event.timeTbd || event.startsAtTbd || event.startsAtPrecision === 'date'
    const when = event.startsAt ? `${formatShortDate(event.startsAt, dateOnly ? 'UTC' : 'America/New_York')} · ${dateOnly ? 'Time TBD' : `${formatZoneClock(event.startsAt, 'America/New_York')} ET`}` : 'Date and time TBD'
    const context = eventLabels(event, true)
    const marker = SPORT_EMOJI[event.sportKey] ?? sportLabel(event.sportKey) ?? ''
    return [marker, context ? context + ' · ' + event.title : event.title].filter(Boolean).join(' ') + '\n' + when
  })
  const cta = `Find your games in local time:\n${url}`
  const compose = (fan = false) => [title, ...blocks, ...(fan ? ['Silbo Fan adds reminders.'] : []), cta].join('\n\n')
  // Drop complete fixture blocks, never leave a name without its date or cut a link.
  while (blocks.length && measure(compose()) > maxChars) blocks.pop()
  const mentionFan = period !== 'daily' || /^Sun,/.test(windowLabel)
  return mentionFan && measure(compose(true)) <= maxChars ? compose(true) : compose()
}

export function buildRoundupCaptions(period, events, windowLabel) {
  const header = `${PERIOD_HEADERS[period] ?? 'SPORTS SCHEDULE ROUNDUP'} · ${windowLabel}`
  const xUrl = `${ORIGIN}/explore?utm_source=x&utm_medium=social_bot&utm_campaign=${encodeURIComponent(`${period}_roundup`)}`
  const bskyUrl = `${ORIGIN}/explore?utm_source=bluesky&utm_medium=social_bot&utm_campaign=${encodeURIComponent(`${period}_roundup`)}`
  const webUrl = `${ORIGIN}/explore?utm_source=social&utm_medium=social_bot&utm_campaign=${encodeURIComponent(`${period}_roundup`)}`

  const xText = roundupTeaser(period, events, windowLabel, xUrl, 278, estimateXLength)
  const blueskyText = roundupTeaser(period, events, windowLabel, bskyUrl, 298, text => [...text].length)

  const fullLines = events.slice(0, 8).map((e) => {
    const context = [sportLabel(e.sportKey),eventLabels(e)].filter(Boolean).join(' · ')
    const league = context ? '[' + context + '] ' : ''
    const when = e.startsAt
      ? e.timeTbd
        ? `${formatShortDate(e.startsAt, 'UTC')} · Time TBD`
        : `${formatShortDate(e.startsAt, 'America/New_York')} · ${formatZoneClock(e.startsAt, 'America/New_York')} ET / ${formatZoneClock(e.startsAt, 'Europe/London', 'America/New_York')} UK`
      : 'Date TBD'
    return `• ${league}${e.title} — ${when}`
  })

  const longForm = [
    header,
    '',
    ...fullLines,
    '',
    'Build your free local-time schedule. Silbo Fan adds managed reminders and live calendar sync:',
    webUrl,
  ].join('\n')

  const altText = `${header}. ${events
    .map((e) => [sportLabel(e.sportKey),eventLabels(e),e.title].filter(Boolean).join(' · '))
    .join('; ')}. Multi-sport schedule poster by Silbo Sports.`

  return {
    x: xText,
    bluesky: blueskyText,
    threads: clampToMaxChars([header, ...fullLines], `Free schedules. Fan adds reminders.\n${webUrl}`, 498),
    mastodon: clampToMaxChars([header, ...fullLines], `Free schedules. Fan adds reminders.\n${webUrl}`, 498),
    instagram: longForm,
    altText,
  }
}
