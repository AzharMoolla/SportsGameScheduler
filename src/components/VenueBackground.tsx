import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type { VenueBackgroundId } from '../lib/venueBackground'
import { venueBackgrounds } from './venueBackgrounds'

type Props = { backgroundId: VenueBackgroundId; light: boolean; paused?: boolean; strength?: number; scrollEnabled?: boolean; glowEnabled?: boolean }
const markupCache = new Map<string, string>()

export function VenueBackground({ backgroundId, light, paused = false, strength = 1, scrollEnabled = true, glowEnabled = true }: Props) {
  const version = venueBackgrounds.find(item => item.id === backgroundId)!
  const [hidden, setHidden] = useState(() => document.hidden)
  const artRef = useRef<HTMLDivElement>(null)
  const [compact, setCompact] = useState(() => window.matchMedia('(max-width: 767px)').matches)
  const cacheKey = `${backgroundId}-${compact ? 'mobile' : 'desktop'}`
  const [markup, setMarkup] = useState<string | null>(() => markupCache.get(cacheKey) ?? null)

  useEffect(() => {
    const media = window.matchMedia('(max-width: 767px)')
    const update = () => setCompact(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    let cancelled = false
    let idle: number | undefined, timer: number | undefined
    const load = () => { void version.load(compact ? 'mobile' : 'desktop').then(module => {
      const source = module.default
      markupCache.set(cacheKey, source)
      if (!cancelled) setMarkup(source)
    }).catch(() => { /* Static tube texture remains usable if an artwork chunk cannot load. */ }) }
    // Decoration must not compete with the page's text, controls and fonts on first load.
    const schedule = () => {
      if (typeof window.requestIdleCallback === 'function') idle = window.requestIdleCallback(load, { timeout: 1500 })
      else timer = window.setTimeout(load, 0)
    }
    if (document.readyState === 'complete') schedule()
    else window.addEventListener('load', schedule, { once: true })
    return () => {
      cancelled = true
      window.removeEventListener('load', schedule)
      if (idle !== undefined) window.cancelIdleCallback(idle)
      if (timer !== undefined) window.clearTimeout(timer)
    }
  }, [version, compact, cacheKey])

  useEffect(() => {
    const sync = () => setHidden(document.hidden)
    document.addEventListener('visibilitychange', sync)
    return () => document.removeEventListener('visibilitychange', sync)
  }, [])

  useEffect(() => {
    const art = artRef.current
    if (!art || !version) return
    if (!glowEnabled) {
      art.querySelectorAll<SVGElement>('.venue-scroll-plane').forEach(plane => {
        art.style.setProperty(`--venue-lit-${plane.dataset.sport}`, '0')
        plane.removeAttribute('data-energized')
      })
      art.dataset.litVenue = ''
    }
    if (paused || hidden) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const compact = window.matchMedia('(max-width: 767px)')
    const sequence = version.id === '05'
      ? ['octagon', 'boxing', 'athletics', 'soccer', 'football', 'basketball', 'racing', 'baseball']
      : ['soccer', 'football', 'athletics', 'boxing', 'basketball', 'octagon', 'racing', 'baseball']
    const planes = Array.from(art.querySelectorAll<SVGElement>('.venue-scroll-plane'))
    const previousWeights = new Map<string, number>()
    let scrollRange = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
    let frame = 0
    const paint = () => {
      frame = 0
      const enabled = scrollEnabled && !reduced.matches
      // A bounded sine phase gently reverses on long pages, with no reset/jump or cumulative travel.
      const phase = window.scrollY / Math.max(1, window.innerHeight * 1.6)
      const travel = enabled ? Math.sin(phase) * (compact.matches ? 8 : 20) : 0
      const sway = enabled ? (Math.cos(phase * .7) - 1) * (compact.matches ? 1 : 3) : 0
      art.style.setProperty('--venue-scroll', `${travel.toFixed(3)}px`)
      art.style.setProperty('--venue-pan', `${sway.toFixed(3)}px`)

      const lighting = glowEnabled && !reduced.matches
      const progress = Math.min(1, Math.max(0, window.scrollY / scrollRange)) * (sequence.length - 1)
      const current = Math.floor(progress)
      const fraction = progress - current
      const blend = fraction * fraction * (3 - 2 * fraction)
      const weights = sequence.map((_, index) => lighting ? (index === current ? 1 - blend : index === current + 1 ? blend : 0) : 0)
      sequence.forEach((sport, index) => {
        const weight = Number(weights[index].toFixed(3))
        if (previousWeights.get(sport) === weight) return
        previousWeights.set(sport, weight)
        art.style.setProperty(`--venue-lit-${sport}`, String(weight))
        planes.filter(plane => plane.dataset.sport === sport).forEach(plane => plane.toggleAttribute('data-energized', weight > .005))
      })
      art.dataset.litVenue = lighting ? sequence[blend < .5 ? current : Math.min(current + 1, sequence.length - 1)] : ''
    }
    const queue = () => { if (!frame) frame = window.requestAnimationFrame(paint) }
    const measure = () => {
      scrollRange = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
      queue()
    }
    // Content/viewport size is measured on resize, not on each scroll frame.
    const observer = new ResizeObserver(measure)
    observer.observe(document.documentElement)
    paint()
    window.addEventListener('scroll', queue, { passive: true })
    window.addEventListener('resize', measure)
    reduced.addEventListener('change', queue)
    compact.addEventListener('change', queue)
    return () => {
      if (frame) window.cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('scroll', queue)
      window.removeEventListener('resize', measure)
      reduced.removeEventListener('change', queue)
      compact.removeEventListener('change', queue)
    }
  }, [version, markup, paused, hidden, scrollEnabled, glowEnabled])

  return (
      <div ref={artRef} className="venue-background-art venue-preview-art" data-background={version.id} data-ready={Boolean(markup)} data-mode={light ? 'light' : 'dark'} data-paused={paused || hidden} aria-hidden="true" style={{ '--venue-strength': strength } as CSSProperties}>
        {/* Trusted, repository-authored SVG only. Embedded styles/scripts were removed and all IDs scoped at preparation. */}
        <div className={compact ? 'venue-preview-mobile' : 'venue-preview-desktop'} dangerouslySetInnerHTML={{ __html: markup ?? '' }} />
      </div>
  )
}
