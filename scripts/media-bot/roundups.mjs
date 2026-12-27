import {
  hasPlaceholderParticipants,
  isUtcMidnightIso,
  normalizeEntityToken,
  scoreNewsworthiness,
} from './detector.mjs'

const PERIOD_CONFIG = {
  daily: { horizonDays: 1, maxItems: 7, maxPerSport: 2 },
  weekly: { horizonDays: 7, maxItems: 8, maxPerSport: 2 },
  monthly: { horizonDays: 31, maxItems: 10, maxPerSport: 2 },
}
export const DAILY_AUDIT_CONFIG = 'daily-portrait-v1'

// Captions, alt text and renderer must describe the same visible fixtures.
export function roundupRows(events, format = 'portrait') {
  return events.slice(0, ({ landscape: 4, portrait: 7, story: 10 })[format] ?? 7)
}

export function roundupFingerprint(period, now = new Date()) {
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto' }).format(now)
  return `roundup:${period}:${day}`
}

export function formatRoundupWindowLabel(period, now = new Date()) {
  const end = new Date(now.getTime() + (PERIOD_CONFIG[period]?.horizonDays ?? 7) * 86_400_000)
  const fmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'America/New_York' })
  if (period === 'daily') {
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'America/New_York',
    }).format(now)
  }
  const year = new Intl.DateTimeFormat('en-US', { year: 'numeric', timeZone: 'America/New_York' }).format(end)
  return `${fmt.format(now)} - ${fmt.format(end)}, ${year}`
}

export function rankRoundupCandidates(rawEvents, period = 'weekly') {
  const midnightCounts = new Map()
  for (const ev of rawEvents) {
    if (!ev.startsAtTbd && isUtcMidnightIso(ev.startsAt)) {
      const k = `${normalizeEntityToken(ev.leagueName)}|${new Date(ev.startsAt).toISOString().slice(0, 10)}`
      midnightCounts.set(k, (midnightCounts.get(k) ?? 0) + 1)
    }
  }

  const seenEntities = new Set()
  const scored = []

  for (const ev of rawEvents) {
    if (hasPlaceholderParticipants(ev)) continue
    if (ev.sportKey === 'motorsport' && /\b(free practice|practice\s*[123]|\bfp[123]\b|warm[\s-]*up)\b/i.test(ev.title)) {
      continue
    }

    // Display identity distinguishes real rematches; announcement correction windows do not.
    const participants = (ev.participants ?? []).map(p => normalizeEntityToken(p.name ?? p)).filter(Boolean).sort()
    const start = Date.parse(ev.startsAt ?? '')
    const entityKey = [normalizeEntityToken(ev.sportKey), normalizeEntityToken(ev.leagueName),
      participants.length >= 2 ? participants.join('::') : normalizeEntityToken(ev.title),
      Number.isFinite(start) ? new Date(start).toISOString() : ev.id].join('|')
    if (seenEntities.has(entityKey)) continue
    seenEntities.add(entityKey)

    const mKey =
      ev.startsAt && !ev.startsAtTbd && ev.startsAtPrecision !== 'exact' && isUtcMidnightIso(ev.startsAt)
        ? `${normalizeEntityToken(ev.leagueName)}|${new Date(ev.startsAt).toISOString().slice(0, 10)}`
        : null
    const timeTbd = Boolean(ev.startsAtTbd || (mKey && (midnightCounts.get(mKey) ?? 0) > 1))
    // A date-only event cannot be promised to start within the next 24 hours.
    if (period === 'daily' && (timeTbd || ev.startsAtPrecision === 'date')) continue
    const kind = ev.sportKey === 'combat_sports' ? 'fight_announcement' : ev.sportKey === 'motorsport' ? 'race_schedule' : 'fixture_confirmed'
    const score = scoreNewsworthiness(ev, kind)

    scored.push({
      ...ev,
      timeTbd,
      score,
    })
  }

  scored.sort((a, b) => b.score - a.score || new Date(a.startsAt ?? 0).getTime() - new Date(b.startsAt ?? 0).getTime())
  return scored
}

export function selectRoundupEvents(rawEvents, period = 'weekly') {
  const cfg = PERIOD_CONFIG[period] ?? PERIOD_CONFIG.weekly
  const bySportCount = new Map()
  const picked = []
  for (const item of rankRoundupCandidates(rawEvents, period)) {
    if (picked.length >= cfg.maxItems) break
    const sport = item.sportKey ?? 'other'
    const currentCount = bySportCount.get(sport) ?? 0
    if (currentCount >= cfg.maxPerSport) continue
    bySportCount.set(sport, currentCount + 1)
    picked.push(item)
  }

  return picked.sort((a, b) => new Date(a.startsAt ?? 0).getTime() - new Date(b.startsAt ?? 0).getTime())
}
