import { useWatchTerritory } from '../lib/watchTerritory'
import { ExternalLink } from 'lucide-react'
import { useWatchOptions, type WatchLinkRow } from '../data/watchLinks'
import { watchBrandStyle } from '../lib/watchBrand'
import { t } from '../lib/i18n'

type WatchOptionsPanelProps = {
  eventId?: string | null
  exactEventRows?: WatchLinkRow[]
  leagueId?: string | null
  leagueName?: string | null
  sportKey?: string | null
  regionCode?: string | null
  locale?: string | null
  limit?: number
  compact?: boolean
  /** 'paper' recolors links for cream ticket surfaces (MatchCard) where the neon primary is illegible. */
  variant?: 'default' | 'paper'
}

// Theme-token classes per surface. The default sits on the dark broadcast surface; 'paper' sits on
// the cream ticket and uses ink colors so links stay legible.
const VARIANTS = {
  default: {
    link: 'border-primary/25 bg-primary/8 text-primary hover:border-primary/45 hover:bg-primary/15',
    icon: 'bg-primary text-void',
    note: 'text-muted',
  },
  paper: {
    link: 'border-paper-ink/20 bg-paper-ink/[0.06] text-paper-ink hover:border-paper-ink/35 hover:bg-paper-ink/10',
    icon: 'bg-ticket-stub text-ticket-stub-text',
    note: 'text-paper-muted',
  },
} as const

export function WatchOptionsPanel({
  eventId,
  exactEventRows,
  leagueId,
  leagueName,
  sportKey,
  regionCode,
  locale,
  limit = 5,
  compact = false,
  variant = 'default',
}: WatchOptionsPanelProps) {
  const { territory: region } = useWatchTerritory(regionCode)
  const { links, loading } = useWatchOptions({ eventId, exactEventRows, leagueId, leagueName, sportKey, regionCode: region, limit })
  const styles = VARIANTS[variant]

  return (
    <div className={compact ? 'space-y-2' : 'space-y-2.5'}>
      {!compact && links.some(link => link.countryMatched) && !links.some(link => link.scope === 'event') && (
        <p className={`text-sm ${variant === 'paper' ? 'text-paper-muted' : 'text-muted'}`}>
          {t('event.watchNoBroadcast', undefined, locale)}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {links.map((link) => (
          <a
            key={`${link.name}-${link.href}`}
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            className={`watch-link-motion group inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-extrabold shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${styles.link}`}
          >
            {/* A brand-coloured swatch, deliberately with no text inside it. Every row used to
                carry the same themed TV glyph, so the list read as one undifferentiated block.
                Putting the brand's short mark in here instead failed the colour-contrast gate:
                white on saturated brand reds (TSN #d71920, F1 #e10600) lands just under 4.5:1.
                A swatch carries the same colour cue with no text to fail, for every brand, and
                the provider's real name sits beside it in accessible type. */}
            <span
              className={`h-6 w-1.5 shrink-0 rounded-full ${watchBrandStyle(link).className}`}
              aria-hidden="true"
            />
            <span className="grid min-w-0 text-left">
              <span className="max-w-[190px] truncate">{link.name}</span>
              <span className="text-xs font-medium">
                {!link.countryMatched ? 'Guide · country unverified' : link.scope === 'event' ? 'Event listing' : 'Provider directory'}
              </span>
            </span>
            <ExternalLink size={13} className="shrink-0 opacity-55 transition-opacity group-hover:opacity-90" />
          </a>
        ))}
      </div>
      <p className={`font-mono text-[10px] uppercase tracking-wide ${styles.note}`}>
        {region} · {loading ? 'Checking listings…' : !links.some(link => link.countryMatched)
          ? 'Coverage unknown for this area' : links.some(link => link.scope === 'event')
            ? 'Check subscriptions and local restrictions' : 'Provider directory · event coverage unconfirmed'}
      </p>
    </div>
  )
}
