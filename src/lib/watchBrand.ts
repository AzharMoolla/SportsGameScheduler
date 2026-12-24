import type { WatchOption } from '../data/watchLinks'

// Brand colour + short mark per broadcaster, shared by the compact badges on event rows and the
// expanded "Where to watch" panel so the same provider looks the same in both places.
export type BadgeStyle = {
  label: string
  className: string
}

const STYLE_RULES: Array<{ pattern: RegExp; style: BadgeStyle }> = [
  { pattern: /fox/i, style: { label: 'FOX', className: 'border-[#244a8f]/35 bg-[#244a8f] text-white' } },
  { pattern: /telemundo/i, style: { label: 'TEL', className: 'border-[#ce192e]/35 bg-[#ce192e] text-white' } },
  { pattern: /tsn|ctv|rds/i, style: { label: 'TSN', className: 'border-[#d71920]/35 bg-[#d71920] text-white' } },
  { pattern: /espn/i, style: { label: 'ESPN', className: 'border-[#cc0000]/35 bg-[#cc0000] text-white' } },
  { pattern: /dazn/i, style: { label: 'DAZN', className: 'border-paper-ink/35 bg-paper-ink text-paper' } },
  { pattern: /fubo/i, style: { label: 'FUBO', className: 'border-[#fb5a1d]/35 bg-[#fb5a1d] text-void' } },
  { pattern: /sling/i, style: { label: 'SLING', className: 'border-[#00a7e1]/35 bg-[#00a7e1] text-void' } },
  { pattern: /peacock/i, style: { label: 'PEA', className: 'border-[#5b2d90]/35 bg-[#5b2d90] text-white' } },
  { pattern: /paramount/i, style: { label: 'P+', className: 'border-[#0064ff]/35 bg-[#0064ff] text-white' } },
  { pattern: /prime/i, style: { label: 'PRIME', className: 'border-[#00a8e1]/35 bg-[#00a8e1] text-void' } },
  { pattern: /sky/i, style: { label: 'SKY', className: 'border-[#0072ce]/35 bg-[#0072ce] text-white' } },
  { pattern: /nbc/i, style: { label: 'NBC', className: 'border-[#4b4bb7]/35 bg-[#4b4bb7] text-white' } },
  { pattern: /tnt|max/i, style: { label: 'TNT', className: 'border-[#111827]/35 bg-[#111827] text-white' } },
  { pattern: /sportsnet/i, style: { label: 'SN+', className: 'border-[#005dab]/35 bg-[#005dab] text-white' } },
  { pattern: /bbc/i, style: { label: 'BBC', className: 'border-paper-ink/35 bg-paper-ink text-paper' } },
  { pattern: /itv/i, style: { label: 'ITV', className: 'border-[#00a6a6]/35 bg-[#00a6a6] text-void' } },
  { pattern: /nba/i, style: { label: 'NBA', className: 'border-[#17408b]/35 bg-[#17408b] text-white' } },
  { pattern: /mlb/i, style: { label: 'MLB', className: 'border-[#002d72]/35 bg-[#002d72] text-white' } },
  { pattern: /\bmls\b/i, style: { label: 'MLS', className: 'border-paper-ink/35 bg-paper-ink text-paper' } },
  { pattern: /apple/i, style: { label: 'ATV', className: 'border-paper-ink/35 bg-paper-ink text-paper' } },
  { pattern: /formula|f1/i, style: { label: 'F1', className: 'border-[#e10600]/35 bg-[#e10600] text-white' } },
  { pattern: /wimbledon/i, style: { label: 'WIM', className: 'border-[#006b54]/35 bg-[#006b54] text-white' } },
]

const FALLBACK_STYLE: BadgeStyle = {
  label: 'WATCH',
  className: 'border-ticket-stub/40 bg-ticket-stub text-ticket-stub-text',
}

// Exported so the expanded "Where to watch" panel can show the same brand colour and short mark
// per provider, instead of giving every row an identical themed TV glyph.
export function watchBrandStyle(link: WatchOption): BadgeStyle {
  const haystack = `${link.key} ${link.name}`
  const match = STYLE_RULES.find((rule) => rule.pattern.test(haystack))
  if (match) return match.style

  const words = link.name
    .replace(/\([^)]*\)/g, '')
    .split(/[\s/+.-]+/)
    .filter(Boolean)
  const label = words.length === 1
    ? words[0].slice(0, 5).toUpperCase()
    : words.slice(0, 2).map((word) => word[0]).join('').slice(0, 4).toUpperCase()
  return { ...FALLBACK_STYLE, label: label || FALLBACK_STYLE.label }
}
