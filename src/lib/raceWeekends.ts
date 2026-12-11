// Derive race-weekend structure from flat motorsport events.
//
// The F1 provider stores each session as its own event titled "<Weekend> - <Session>", e.g.
// "Monaco Grand Prix - Practice 1", "Monaco Grand Prix - Qualifying", "Monaco Grand Prix - Race"
// (see supabase/functions/provider-hydrate-apisports-f1 titleFor). Rendered flat, a weekend looks
// like five unrelated rows. This groups them back into the weekend the user thinks in, and labels
// each session, with no provider/schema change required — a pure transform over what's already there.

export type RaceSessionKind = 'practice' | 'qualifying' | 'sprint_qualifying' | 'sprint' | 'race' | 'session'

// Minimal shape so this stays UI- and data-source-agnostic (LiveEvent satisfies it).
export type RaceEventInput = {
  id: string
  title: string
  startsAt: Date | null
  startsAtTbd: boolean
  leagueName: string
  venue: string | null
}

export type RaceSession<E extends RaceEventInput = RaceEventInput> = {
  event: E
  kind: RaceSessionKind
  label: string
  /** True when the start clock time is unconfirmed (e.g. startsAtTbd or date-only 00:00Z cluster). */
  timeTbd?: boolean
}

export type RaceWeekend<E extends RaceEventInput = RaceEventInput> = {
  key: string
  name: string
  leagueName: string
  venue: string | null
  sessions: RaceSession<E>[]
  start: Date | null
  end: Date | null
  /** The headline session (the Grand Prix itself), if present. */
  race: RaceSession<E> | null
}

const SESSION_ORDER: Record<RaceSessionKind, number> = {
  practice: 0,
  sprint_qualifying: 1,
  sprint: 2,
  qualifying: 3,
  race: 4,
  session: 5,
}

export function classifyRaceSession(label: string): RaceSessionKind {
  const l = label.toLowerCase()
  if (/sprint\s*(qual|shootout)/.test(l)) return 'sprint_qualifying'
  if (/\bsprint\b/.test(l)) return 'sprint'
  if (/qualif/.test(l)) return 'qualifying'
  if (/practice|^fp\d|\bfp\d\b|free practice|warm/.test(l)) return 'practice'
  if (/race|grand prix|\bgp\b|feature|main/.test(l)) return 'race'
  return 'session'
}

// Split "<Weekend> - <Session>" on the LAST " - " so weekend names that themselves contain a
// hyphenated word stay intact. A title with no separator is treated as the race itself.
export function parseRaceWeekendTitle(title: string): { weekend: string; label: string } {
  const idx = title.lastIndexOf(' - ')
  if (idx !== -1) {
    return { weekend: title.slice(0, idx).trim(), label: title.slice(idx + 3).trim() }
  }
  const trailingMatch = title
    .trim()
    .match(/^(.*?)\s+(Free Practice\s*\d*|Practice\s*\d*|FP\d+|Sprint Qualifying|Sprint Shootout|Sprint|Qualifying|Warm[\s-]*Up)$/i)
  if (trailingMatch && trailingMatch[1].trim()) {
    return { weekend: trailingMatch[1].trim(), label: trailingMatch[2].trim() }
  }
  return { weekend: title.trim(), label: 'Race' }
}

function timeOf(date: Date | null): number {
  return date ? date.getTime() : Number.POSITIVE_INFINITY
}

const MAX_WEEKEND_SPAN_MS = 14 * 86_400_000

function isUtcMidnight(date: Date | null): boolean {
  return Boolean(
    date &&
      date.getUTCHours() === 0 &&
      date.getUTCMinutes() === 0 &&
      date.getUTCSeconds() === 0 &&
      date.getUTCMilliseconds() === 0,
  )
}

export function groupRaceWeekends<E extends RaceEventInput>(events: E[]): RaceWeekend<E>[] {
  const byTitle = new Map<string, { weekend: string; leagueName: string; sessions: RaceSession<E>[] }>()

  for (const event of events) {
    const { weekend, label } = parseRaceWeekendTitle(event.title)
    const baseKey = `${event.leagueName}::${weekend}`.toLowerCase()
    const kind = classifyRaceSession(label)
    const session: RaceSession<E> = { event, kind, label }

    let bucket = byTitle.get(baseKey)
    if (!bucket) {
      bucket = { weekend, leagueName: event.leagueName, sessions: [] }
      byTitle.set(baseKey, bucket)
    }
    bucket.sessions.push(session)
  }

  const weekends: RaceWeekend<E>[] = []

  for (const [baseKey, bucket] of byTitle.entries()) {
    const sorted = [...bucket.sessions].sort((a, b) => {
      const ta = timeOf(a.event.startsAt)
      const tb = timeOf(b.event.startsAt)
      if (ta !== tb) return ta - tb
      return SESSION_ORDER[a.kind] - SESSION_ORDER[b.kind]
    })

    // Split identically named weekends from different seasons/months (e.g. Dec 2026 vs Dec 2027
    // Abu Dhabi GP) whenever dated sessions are separated by more than 14 days.
    const clusters: RaceSession<E>[][] = []
    for (const session of sorted) {
      const ts = session.event.startsAt?.getTime() ?? null
      const current = clusters[clusters.length - 1]
      if (!current) {
        clusters.push([session])
        continue
      }
      const prevDated = [...current].reverse().find((s) => s.event.startsAt)?.event.startsAt?.getTime() ?? null
      if (ts !== null && prevDated !== null && ts - prevDated > MAX_WEEKEND_SPAN_MS) {
        clusters.push([session])
      } else if (ts === null && prevDated !== null) {
        clusters.push([session])
      } else {
        current.push(session)
      }
    }

    clusters.forEach((sessions, idx) => {
      // Detect date-only midnight-UTC placeholder timestamps (e.g. TheSportsDB stamping Practice,
      // Qualifying, and Race on the exact same 00:00:00Z timestamp when clock times aren't set).
      const midnightCounts = new Map<number, number>()
      for (const s of sessions) {
        if (!s.event.startsAtTbd && isUtcMidnight(s.event.startsAt)) {
          const t = s.event.startsAt!.getTime()
          midnightCounts.set(t, (midnightCounts.get(t) ?? 0) + 1)
        }
      }
      const normalizedSessions = sessions.map((s) => {
        const duplicateMidnight =
          !s.event.startsAtTbd &&
          isUtcMidnight(s.event.startsAt) &&
          (midnightCounts.get(s.event.startsAt!.getTime()) ?? 0) > 1
        return {
          ...s,
          timeTbd: Boolean(s.event.startsAtTbd || !s.event.startsAt || duplicateMidnight),
        }
      })

      const dated = normalizedSessions.map((s) => s.event.startsAt).filter((d): d is Date => Boolean(d))
      const start = dated.length ? dated[0] : null
      const end = dated.length ? dated[dated.length - 1] : null
      const venue = normalizedSessions.map((s) => s.event.venue).find((v): v is string => Boolean(v)) ?? null
      const suffix = clusters.length > 1 ? `::${start ? start.toISOString().slice(0, 10) : `undated-${idx}`}` : ''

      weekends.push({
        key: `${baseKey}${suffix}`,
        name: bucket.weekend,
        leagueName: bucket.leagueName,
        venue,
        sessions: normalizedSessions,
        start,
        end,
        race: normalizedSessions.find((s) => s.kind === 'race') ?? null,
      })
    })
  }

  // Weekends in chronological order; undated weekends sink to the bottom.
  return weekends.sort((a, b) => timeOf(a.start) - timeOf(b.start))
}

export const RACE_SESSION_LABELS: Record<RaceSessionKind, string> = {
  practice: 'Practice',
  qualifying: 'Qualifying',
  sprint_qualifying: 'Sprint Qualifying',
  sprint: 'Sprint',
  race: 'Race',
  session: 'Session',
}
