import { effectiveTimeZone } from '../../supabase/functions/_shared/civil-time'
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  CalendarCheck,
  Clock3,
  Globe2,
  ShieldCheck,
  Trophy,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import type { CSSProperties } from 'react'
import { useEffect, useRef, useState } from 'react'
import { ProgrammeArt, ProgrammeGlobe } from './ProgrammeArt'
import type { SpotlightEvent } from '../data/spotlight'
import { Link } from 'react-router-dom'
import { useAppState } from '../app/state-context'
import { getSport } from '../domain/sports'
import { getTheme } from '../theme/themes'
import { SportAssetIcon } from './SportAssetIcon'
import { LinkButton } from './ui'

export type PosterEvent = {
  title: string
  sportKey: string
  label: string
  detail: string
  href?: string
}

type CapsuleStat = {
  icon?: LucideIcon
  value: string
  label: string
}

const defaultStats: CapsuleStat[] = [
  { icon: Trophy, value: '32', label: 'Teams' },
  { icon: CalendarCheck, value: '64', label: 'Matches' },
  { icon: Clock3, value: '16', label: 'Days' },
  { icon: Trophy, value: '1', label: 'Trophy' },
]

const featureItems = [
  {
    icon: Trophy,
    title: 'Browse coverage',
    body: 'Find every sport, league, card, race, and tournament we support.',
    href: '/explore',
  },
  {
    icon: CalendarCheck,
    title: 'Add events',
    body: 'Save one-off games and cards straight into your calendar.',
    href: '/my-schedule',
  },
  {
    icon: Globe2,
    title: 'Sync anywhere',
    body: 'Keep your schedule portable with feeds, exports, and shares.',
    href: '/calendar',
  },
  {
    icon: Zap,
    title: 'Get alerts',
    body: 'Set reminders around starts, changes, and the moments you care about.',
    href: '/settings/alerts',
  },
]

// landmarks — not a random rainbow bar chart.
function WorldRouteMap({ color = 'var(--mp-primary)' }: { color?: string }) {
  return (
    <div className="world-route-map" aria-hidden="true">
      <svg viewBox="0 0 360 190">
        <path className="route-land" d="M31 68c23-25 58-30 91-18 21 8 38 2 55-6 22-10 48-6 64 13 14 17 38 19 72 12" />
        <path className="route-land route-land-two" d="M61 112c36-12 58-8 84 7 23 13 46 12 67-1 28-17 53-17 87-1" />
        <path className="route-arc route-a" d="M86 125C124 78 168 62 244 75" />
        <path className="route-arc route-b" d="M142 132c38-16 72-18 129-68" />
        <path className="route-arc route-c" d="M218 134c-32-41-54-72-118-84" />
        <path className="route-arc route-d" d="M251 75c25 28 42 44 73 52" />
        <circle className="route-host" cx="254" cy="75" r="28" />
        <circle className="route-dot" cx="86" cy="125" r="4" style={{ fill: color }} />
        <circle className="route-dot" cx="142" cy="132" r="4" />
        <circle className="route-dot" cx="218" cy="134" r="4" />
        <circle className="route-dot" cx="324" cy="127" r="4" />
      </svg>
    </div>
  )
}

// Banner art panel: every sport uses the SAME composition — diagonal stripe field with the
// Silbo channel badge (whistle + sport glyph) centered. One badge system, no stray objects.
function PosterGlyph({ sportKey }: { sportKey: string }) {
  const sport = getSport(sportKey) ?? getSport('soccer')
  const theme = getTheme(sportKey)
  const { surfaceMode } = useAppState()
  const iconVariant = surfaceMode === 'program' ? 'brush' : 'neon3d'

  if (!sport) return null

  return (
    <div className="poster-glyph poster-glyph-badge" style={{ color: theme.colors.ticketStub }}>
      <div className="poster-glyph-stripes" aria-hidden="true" />
      <SportAssetIcon sportKey={sport.key} size="hero" variant={iconVariant} className="poster-glyph-asset" label={`${sport.label} icon`} />
    </div>
  )
}

function sportObjectKind(sportKey: string) {
  const sport = getSport(sportKey)
  return sport?.badgeKey ?? sportKey
}

export function SportObjectIcon({
  sportKey,
  size = 'lg',
  className = '',
}: {
  sportKey: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  const theme = getTheme(sportKey)
  const kind = sportObjectKind(sportKey)

  return (
    <span
      className={`sport-object sport-object-${kind} sport-object-${size} ${className}`}
      style={{ '--sport-object-primary': theme.colors.primary, '--sport-object-accent': theme.colors.accent } as CSSProperties}
      aria-hidden="true"
    >
      <span className="sport-object-core" />
      <span className="sport-object-detail detail-one" />
      <span className="sport-object-detail detail-two" />
    </span>
  )
}

export function TournamentCapsule({
  title,
  kicker = 'Global tournament capsule',
  body = 'The world comes together. You stay one step ahead. Follow what matters, get alerts, sync your calendar, never miss a moment.',
  ctaLabel = 'How it works',
  ctaTo = '/calendar',
  sportKey = 'soccer',
  stats = defaultStats,
}: {
  title: string
  kicker?: string
  body?: string
  ctaLabel?: string
  ctaTo?: string
  sportKey?: string
  stats?: CapsuleStat[]
}) {
  const theme = getTheme(sportKey)

  return (
    <section className="art-capsule paper-grain">
      <div className="art-capsule-panel">
        <PosterGlyph sportKey={sportKey} />
      </div>

      <div className="art-capsule-copy">
        <p className="art-kicker">{kicker}</p>
        <h1>{title}</h1>
        <div className="art-stat-row">
          {stats.map(({ icon: Icon, value, label }) => (
            <span key={`${value}-${label}`}>
              {Icon && <Icon size={17} />}
              <strong>{value}</strong>
              <em>{label}</em>
            </span>
          ))}
        </div>
      </div>

      <div className="art-capsule-side">
        <p>{body}</p>
        <LinkButton to={ctaTo} variant="ghost" className="border-paper-ink/35 text-paper-ink hover:bg-paper-ink/10">
            {ctaLabel} <ArrowRight size={15} />
          </LinkButton>
      </div>

      <div className="art-capsule-city">
        <WorldRouteMap color={theme.colors.ticketStub} />
      </div>
    </section>
  )
}

export function SpotlightRail({ events }: { events: PosterEvent[] }) {
  const visibleEvents = events.slice(0, 6)

  if (!visibleEvents.length) return null

  return (
    <section className="programme-rail" aria-labelledby="site-spotlight-title">
      <header>
        <h2 id="site-spotlight-title">Big games coming up</h2>
        <Link to="/explore">Explore all <ArrowRight size={16} /></Link>
      </header>
      <div>
        {visibleEvents.map(event => (
          <Link key={event.sportKey + event.title} to={event.href ?? '/explore'}>
            <ProgrammeArt sportKey={event.sportKey} />
            <div>
              <strong>{event.title}</strong>
              <span>{event.detail}</span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}

export function GlobalEventBoard({ events }: { events: SpotlightEvent[] }) {
  const { prefs } = useAppState()
  const [selection, select] = useState(0)
  const [expanded, expand] = useState(false)
  const rail = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; left: number; index: number } | null>(null)
  const [compact, setCompact] = useState(() => window.matchMedia('(max-width:820px)').matches)
  useEffect(() => {
    const mobile = window.matchMedia('(max-width:820px)')
    const resize = () => setCompact(mobile.matches)
    mobile.addEventListener('change', resize)
    return () => mobile.removeEventListener('change', resize)
  }, [])
  const cards = events.length ? events : ['soccer', 'basketball', 'hockey', 'motorsport'].map(sportKey => ({
    sportKey, href: `/sports/${sportKey}`, detail: getSport(sportKey)!.label, startsAt: null,
  }))
  const index = selection < cards.length ? selection : 0
  useEffect(() => {
    const list = rail.current
    if (!compact || !list) return
    const target = list.querySelector<HTMLElement>('[data-selected=true]')
    if (target) list.scrollTo({ left: target.offsetLeft - (list.children[0] as HTMLElement).offsetLeft, behavior: 'instant' })
  }, [compact])
  const active = cards[index]
  const start = expanded || compact ? 0 : Math.floor(index / 4) * 4
  const visible = expanded || compact ? cards : cards.slice(start, start + 4)
  function moveTo(next: number) {
    select(next)
    const list = rail.current
    if (!compact || !list) return
    const target = list.children[next] as HTMLElement
    if (target) list.scrollTo({ left: target.offsetLeft - (list.children[0] as HTMLElement).offsetLeft, behavior: Math.abs(next - index) > 1 ? "instant" : "auto" })
  }
  function when(value?: string | null) {
    if (!value) return 'Browse fixtures'
    const fixture = new Date(value)
    return new Intl.DateTimeFormat(prefs.locale || 'en', {
      timeZone: effectiveTimeZone(prefs.timezone, fixture), weekday: 'short', day: 'numeric', month: 'short',
      hour: 'numeric', minute: '2-digit', hour12: prefs.hour12 ?? undefined,
    }).format(fixture)
  }
  return <section aria-label="Featured sports">
    <div className="programme-world">
      <ProgrammeGlobe active={index} />
      <p>Around the sports world</p>
      <h2>Find your next fixture.</h2>
      <div className="programme-chooser">
        {cards.length > 1 && <button aria-label="Previous sport" onClick={() => moveTo((index + cards.length - 1) % cards.length)}><ChevronLeft /></button>}
        <Link to={active.href} aria-live="polite">
          {/* Share a grid cell so the longest localised fixture sets the height. */}
          {cards.map((card, i) => (
            <span key={card.sportKey} aria-hidden={i !== index} className="fixture-preview">
              <strong>{card.detail}</strong>
              <span>{when(card.startsAt)}</span>
            </span>
          ))}
        </Link>
        {cards.length > 1 && <button aria-label="Next sport" onClick={() => moveTo((index + 1) % cards.length)}><ChevronRight /></button>}
      </div>
    </div>
    <div className="programme-grid" ref={rail}
      onDragStart={event => { if (compact) event.preventDefault() }}
      onPointerDown={event => {
        if (!compact || event.pointerType !== 'mouse' || event.button !== 0) return
        drag.current = { x: event.clientX, left: event.currentTarget.scrollLeft, index }
      }}
      onPointerMove={event => {
        const origin = drag.current
        if (!origin || event.pointerType !== 'mouse') return
        const list = event.currentTarget
        const distance = origin.x - event.clientX
        if (!list.hasPointerCapture(event.pointerId)) {
          if (Math.abs(distance) < 6) return
          list.setPointerCapture(event.pointerId)
          list.dataset.dragging = 'true'
        }
        list.scrollLeft = origin.left + distance
      }}
      onPointerUp={event => {
        const origin = drag.current
        drag.current = null
        if (!origin || !event.currentTarget.dataset.dragging) return
        delete event.currentTarget.dataset.dragging
        const delta = origin.x - event.clientX
        moveTo(Math.max(0, Math.min(cards.length - 1, origin.index + (Math.abs(delta) > 38 ? Math.sign(delta) : 0))))
      }}
      onPointerLeave={event => { if (!event.currentTarget.dataset.dragging) drag.current = null }}
      onPointerCancel={event => { delete event.currentTarget.dataset.dragging; drag.current = null }}
      onScroll={event => {
        if (!compact) return
        const list = event.currentTarget
        const [first, second] = Array.from(list.children) as HTMLElement[]
        if (!second) return
        const step = second.offsetLeft - first.offsetLeft
        if (step > 0) select(Math.max(0, Math.min(cards.length - 1, Math.round(list.scrollLeft / step))))
      }}>
      {visible.map((card, i) => <Link key={card.sportKey} to={card.href}
        onFocus={() => moveTo(start + i)} onMouseEnter={() => { if (!compact) select(start + i) }}
        className="programme-poster" data-selected={start + i === index}>
        <ProgrammeArt sportKey={card.sportKey} />
        <strong>{getSport(card.sportKey)?.label ?? card.sportKey}<ArrowRight size={18} /></strong>
        <span>{when(card.startsAt)}</span>
      </Link>)}
    </div>
    <div className="flex flex-wrap items-center justify-between gap-3 px-3 pt-4 text-sm">
      <span className="text-muted">{prefs.timezone}</span>
      {compact && <span className="text-muted tabular-nums">{index + 1} / {cards.length}</span>}
      {!compact && cards.length > 4 && <button className="min-h-11 font-semibold text-primary" aria-expanded={expanded} onClick={() => expand(!expanded)}>
        {expanded ? 'Show fewer' : 'Show all featured sports'}
      </button>}
      <Link className="inline-flex min-h-11 items-center gap-2 font-bold text-primary" to="/explore">All sports <ArrowRight size={16} /></Link>
    </div>
  </section>
}

export function PosterFeatureStrip() {
  return (
    <nav className="programme-shortcuts" aria-label="Schedule tools">
      {featureItems.map(({ icon: Icon, title, body, href }) => (
        <Link key={title} to={href} title={body}>
          <Icon size={17} />{title}<ArrowRight size={15} />
        </Link>
      ))}
    </nav>
  )
}

export function ManifestoPoster() {
  return (
    <section className="manifesto-poster">
      <div className="manifesto-bars" aria-hidden="true">
        {['#54ff9f', '#46e8ff', '#ffd34d', '#ff4fd8', '#ff5247'].map((color) => (
          <span key={color} style={{ backgroundColor: color }} />
        ))}
      </div>
      <div>
        <h2>
          Every game, match, race, and card <em>in your calendar</em>
        </h2>
        <p>Follow what you love across every sport and league. Sync, export, get alerted, and stay in the game.</p>
      </div>
    </section>
  )
}

export function SportIdentityTile({ sportKey }: { sportKey: string }) {
  const sport = getSport(sportKey) ?? getSport('soccer')
  const { surfaceMode } = useAppState()
  const iconVariant = surfaceMode === 'program' ? 'brush' : 'neon3d'

  if (!sport) return null

  return (
    <div className="sport-identity-tile paper-grain">
      <SportAssetIcon sportKey={sport.key} size="hero" variant={iconVariant} className="sport-identity-icon" label={`${sport.label} icon`} />
      <div>
        <p className="art-kicker">{sport.flagshipLeague}</p>
        <h2>{sport.label}</h2>
        <p>{sport.tagline}</p>
      </div>
      <ShieldCheck size={24} className="text-paper-muted" />
    </div>
  )
}
