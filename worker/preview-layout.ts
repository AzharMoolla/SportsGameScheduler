import { escapeXml } from '../scripts/seo-policy'
import { sportPosters } from '../scripts/preview-policy'

export type PosterData = {
  sport: string
  title: string
  competition?: string | null
  game?: string
  kind: 'events' | 'leagues' | 'teams'
  start?: string | null
  tbd?: boolean | null
  status?: string | null
}
export function posterDate(data: PosterData) {
  if (data.kind !== 'events') return 'Schedule in your local time'
  if (['cancelled', 'canceled'].includes(data.status ?? '')) return 'Cancelled'
  if (data.status === 'postponed') return 'Postponed'
  if (!data.start || !Number.isFinite(Date.parse(data.start))) return 'Date to be confirmed'
  const date = new Date(data.start)
  const day = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
  if (data.status === 'finished') return 'Finished  /  ' + day
  if (data.tbd) return day + '  /  Time TBD'
  return day + '  /  ' + date.toISOString().slice(11, 16) + ' UTC'
}

const clean = (value: string) => value.normalize('NFC').slice(0, 400).replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ').trim()
export function posterText(data: PosterData, widths: Record<string, number>) {
  const [sport, color] = sportPosters[data.sport] ?? ['Silbo Sports', '#ffd074']
  const title = clean(data.title).toUpperCase()
  const game = data.sport === 'esports' ? data.game : undefined
  const kicker = clean(data.competition || sport).toUpperCase()
  const context = clean(game || sport).toUpperCase()
  const width = (s: string, size: number) => Array.from(s).reduce((n, c) => n + (widths[c] ?? 1), 0) * size
  const fit = (s: string, size: number, max: number) => {
    if (width(s, size) <= max) return s
    let out = ''
    for (const c of s) {
      if (width(out + c + '...', size) > max) break
      out += c
    }
    return out.trimEnd() + '...'
  }
  const text = (value: string, y: number, size: number, fill: string) =>
    `<text x="51" y="${y}" font-family="Archivo Black" font-size="${size}" fill="${fill}">${escapeXml(value)}</text>`
  // Wrap on complete words. A two-sided fixture starts the second side on a fresh line.
  const parts = title.split(/\s+(?:VS\.?|V\.?|VERSUS)\s+/)
  // Prefer one line per opponent when both names fit at a readable size.
  const paired = parts.length === 2 && width(parts[0], 44) <= 550 && width('VS ' + parts[1], 44) <= 550
  let size = 82
  let lines: string[] = []
  while (size >= 36) {
    lines = []
    for (const part of parts.length === 2 ? [parts[0], 'VS ' + parts[1]] : [title]) {
      let row = ''
      for (const word of part.split(' ')) {
        if (row && width(row + ' ' + word, size) > 550) { lines.push(row); row = '' }
        row = row ? row + ' ' + word : word
      }
      lines.push(row)
    }
    if (size === 36 || ((!paired || lines.length === 2) && lines.length * size <= 211 && lines.every(l => width(l, size) <= 550))) break
    size -= 2
  }
  if (lines.length > 5) lines = [...lines.slice(0, 4), lines.slice(4).join(' ')]
  const first = 302 + size * .35 - (lines.length - 1) * size / 2
  const combined = context === kicker ? kicker : context + ' · ' + kicker
  const heading = width(combined, 24) <= 570
    ? text(combined, 174, Math.min(27, Math.floor(570 / width(combined, 1))), color)
    : text(fit(context, 21, 570), 144, 21, '#fff2d7') + text(fit(kicker, 24, 570), 175, 24, color)
  return heading +
    lines.map((l, i) => text(fit(l, size, 550), Math.round(first + size * i), size, '#fff2d7')).join('') +
    text(posterDate(data), 470, 31, color)
}
