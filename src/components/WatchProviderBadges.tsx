import { ExternalLink, Tv } from 'lucide-react'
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
  const region = (regionCode ?? 'US').toUpperCase()
  const { links } = useWatchOptions({ eventId, leagueId, leagueName, sportKey, regionCode: region, limit })
  const visible = links.slice(0, maxVisible)
  const hidden = links.slice(visible.length)
  const extra = hidden.length
  const iconClass = variant === 'paper' ? 'text-paper-muted' : 'text-muted'
  const extraClass = variant === 'paper'
    ? 'border-paper-ink/15 bg-paper-ink/5 text-paper-muted'
    : 'border-primary/20 bg-primary/8 text-muted'

  if (!visible.length) return null

  return (
    <div className={`flex min-w-0 items-center gap-1.5 ${className}`} aria-label={`Where to watch in ${region}`}>
      <Tv size={13} className={`shrink-0 ${iconClass}`} aria-hidden="true" />
      {/* nowrap: these are at most two badges plus a "+N", and wrapping dropped the "+N" onto a
          second row, leaving it misaligned under the TV icon. */}
      <div className="flex min-w-0 flex-nowrap items-center gap-1.5">
        {visible.map((link) => {
          const style = watchBrandStyle(link)
          return (
            <a
              key={`${link.name}-${link.href}`}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              title={`${link.scope === 'event' ? 'Event listing' : 'Check coverage'} on ${link.name} for ${region}; local restrictions may apply`}
              onClick={(event) => event.stopPropagation()}
              className={`watch-provider-badge watch-link-motion inline-flex h-7 min-w-10 shrink-0 items-center justify-center rounded-md border px-2 font-mono text-[10px] font-black uppercase leading-none tracking-wide shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${style.className}`}
            >
              <span>{style.label}</span>
              <ExternalLink size={10} className="ml-1 opacity-70" aria-hidden="true" />
            </a>
          )
        })}
        {extra > 0 && (
          <span
            title={`Also on ${hidden.map((link) => link.name).join(', ')} — expand the event for all options`}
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
