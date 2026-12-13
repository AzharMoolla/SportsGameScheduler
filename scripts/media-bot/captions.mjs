// Zero-LLM deterministic caption composer for X, Bluesky, Threads/Instagram, and schedule roundups.
// Matches Silbo's locked broadcast-booth voice (marketing/social-media/brand/BRAND-SNAPSHOT.md):
// concise, factual, local-time utility first, zero hype clichés, zero spam hashtag walls.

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

  // Drop optional venue/meta lines from bottom up while preserving header, title, time, and link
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

  const leagueTag = ev.leagueName ? `${header} — ${ev.leagueName}` : header
  const timeLine = formatZoneStrip(ev.startsAt, candidate.timeTbd)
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
    bskyUrl,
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

export function buildRoundupCaptions(period, events, windowLabel) {
  const header = `${PERIOD_HEADERS[period] ?? 'SPORTS SCHEDULE ROUNDUP'} · ${windowLabel}`
  const xUrl = `${ORIGIN}/explore?utm_source=x&utm_medium=social_bot&utm_campaign=${encodeURIComponent(`${period}_roundup`)}`
  const bskyUrl = `${ORIGIN}/explore?utm_source=bluesky&utm_medium=social_bot&utm_campaign=${encodeURIComponent(`${period}_roundup`)}`
  const webUrl = `${ORIGIN}/explore?utm_source=social&utm_medium=social_bot&utm_campaign=${encodeURIComponent(`${period}_roundup`)}`

  const shortLines = events.slice(0, 4).map((e) => {
    const day = e.startsAt ? formatShortDate(e.startsAt, e.timeTbd ? 'UTC' : 'America/New_York') : 'TBD'
    const clock = e.startsAt && !e.timeTbd ? ` ${formatZoneClock(e.startsAt, 'America/New_York')} ET` : ''
    return `• ${e.title} (${day}${clock})`
  })

  const xText = clampToMaxChars(
    [header, ...shortLines],
    `Your sports, local times. Fan adds reminders.\n${xUrl}`,
    278,
    true,
  )

  const blueskyText = clampToMaxChars(
    [header, ...shortLines, 'Full slate in your local timezone:'],
    bskyUrl,
    298,
    false,
  )

  const fullLines = events.slice(0, 8).map((e) => {
    const league = e.leagueName ? `[${e.leagueName}] ` : ''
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
    .map((e) => e.title)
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
