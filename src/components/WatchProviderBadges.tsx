import { useWatchTerritory } from '../lib/watchTerritory'
import { ExternalLink } from 'lucide-react'
import { useWatchOptions } from '../data/watchLinks'
import { watchBrandStyle } from '../lib/watchBrand'

type WatchProviderBadgesProps = {
  eventId?: string | null
  leagueId?: string | null
  leagueName?: string | null
  sportKey?: string | null
  regionCode?: string | null
  limit?: number
  maxVisible?: number
  variant?: 'paper' | 'dark'
  className?: string
}


export function WatchProviderBadges({
  eventId,
  leagueId,
  leagueName,
  sportKey,
  regionCode,
  limit = 4,
  maxVisible = 2,
  variant = 'paper',
  className = '',
}: WatchProviderBadgesProps) {
  const { territory: region } = useWatchTerritory(regionCode)
  const { links } = useWatchOptions({ eventId, leagueId, leagueName, sportKey, regionCode: region, limit })
  const visible = links.slice(0, maxVisible)
  const hidden = links.slice(visible.length)
  const extra = hidden.length
  const extraClass = variant === 'paper'
    ? 'border-paper-ink/15 bg-paper-ink/5 text-paper-muted'
    : 'border-primary/20 bg-primary/8 text-muted'

  if (!visible.length) return null

  // The row sits in a tight action bar that caps this group's width. The leading TV glyph cost
  // ~19px (icon plus gap) and said nothing the coloured badges and the aria-label don't already
  // say, so dropping it is what makes the set fit instead of the "+N" spilling into the parent's
  // gap and touching the Add to schedule button.
  return (
    <div
      className={`flex shrink-0 items-center gap-1.5 ${className}`}
      style={{ flexShrink: 0 }}
      aria-label={`Where to watch in ${region}`}
    >
      <div className="flex shrink-0 flex-nowrap items-center gap-1.5">
        {visible.map((link) => {
          const style = watchBrandStyle(link)
          const description = link.countryMatched
            ? `${link.scope === 'event' ? 'Event listing' : 'Check coverage'} on ${link.name} for ${region}; local restrictions may apply`
            : `Check coverage on ${link.name} · general guide · country unverified`
          return (
            <a
              key={`${link.name}-${link.href}`}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              title={description}
              aria-label={link.countryMatched ? undefined : style.label + ' · ' + description}
              onClick={(event) => event.stopPropagation()}
              className={`watch-provider-badge watch-link-motion inline-flex h-7 min-w-10 shrink-0 items-center justify-center rounded-md border px-2 font-mono text-[10px] font-black uppercase leading-none tracking-wide shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${style.className}`}
            >
              <span className="text-center">{style.label}{!link.countryMatched && <span className="mt-0.5 block">Guide</span>}</span>
              <ExternalLink size={10} className="ml-1 opacity-70" aria-hidden="true" />
            </a>
          )
        })}
        {extra > 0 && (
          <span
            title={`More links: ${hidden.map(link => link.countryMatched ? link.name : link.name + ' (country unverified)').join(', ')} — expand the event for all options`}
            aria-label={`${extra} more: ${hidden.map((link) => link.name).join(', ')}`}
            className={`inline-flex h-7 shrink-0 cursor-help items-center rounded-md border px-2 font-mono text-[10px] font-black ${extraClass}`}
          >
            +{extra}
          </span>
        )}
      </div>
    </div>
  )
}
