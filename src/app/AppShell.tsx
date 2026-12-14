import '../styles/programme.css'
import { MediaCredits } from '../components/MediaCredits'
import { CRTGlass } from '../components/CRTGlass'
import { VenueBackground } from '../components/VenueBackground'
import { venueBackgroundForPath } from '../lib/venueBackground'
import { HomeBackgroundPreview } from '../components/HomeBackgroundPreview'
import { Home, ListChecks, Moon, PlusCircle, Sun, Trophy, Pause, Play } from 'lucide-react'
import { useReducedEffects } from '../lib/useReducedEffects'
import { Link, NavLink, Outlet, useLocation, useParams } from 'react-router-dom'
import { useEffect, useMemo, useState } from 'react'
import { AuthButton } from '../components/AuthButton'
import { InstallAppPrompt } from '../components/InstallAppPrompt'
import { LanguageMenu } from '../components/LanguageMenu'
import { LiveTicker } from '../components/LiveTicker'
import { Onboarding } from '../components/Onboarding'
import { SpotlightRail } from '../components/PosterMotifs'
import { SilboBrandMark } from '../components/SilboMark'
import { SportSwitcher } from '../components/SportSwitcher'
import { GlobalScheduleSearch } from '../components/GlobalScheduleSearch'
import { dedupeSpotlightBySport, useSpotlightEvents } from '../data/spotlight'
import { hasOnboarded } from '../lib/onboarding'
import { useAppState } from './state-context'
import { brand } from '../domain/brand'
import { getSport } from '../domain/sports'
import { t } from '../lib/i18n'
import { getTheme, withSurfaceMode } from '../theme/themes'
import { SportThemeProvider } from '../theme/SportThemeProvider'
import { useDocumentMeta } from '../lib/seo'
import { PRIVATE_PATH } from '../../scripts/seo-policy'

const staticPageMeta: Record<string, { title: string; description: string }> = {
  '/': { title: 'Sports schedules in your local time | Silbo Sports', description: 'Follow teams and leagues across sports. Find upcoming fixtures, local start times and where to watch, then build your personal sports calendar.' },
  '/explore': { title: 'Explore sports schedules - Silbo Sports', description: 'Browse upcoming games, races, tournaments and fight cards in your local time.' },
  '/other-sports': { title: 'More sports schedules | Silbo Sports', description: 'Browse more sports and competitions, with local start times and calendar tools.' },
  '/discord': { title: 'Silbo for Discord — sports schedules for your server', description: 'Add Silbo Sports to Discord. Search fixtures in your local time and link your existing Silbo Fan account for private saved schedules.' },
}
function StaticRouteMeta({ pathname }: { pathname: string }) {
  const meta = staticPageMeta[pathname]
  useDocumentMeta({ ...meta, title: meta?.title ?? 'Your schedule and account | Silbo Sports', canonicalPath: PRIVATE_PATH.test(pathname) ? undefined : pathname, robots: PRIVATE_PATH.test(pathname) ? 'noindex, nofollow' : undefined })
  return null
}

const desktopNavItems = [
  { to: '/my-schedule', labelKey: 'nav.mySchedule', mobileLabelKey: 'nav.mobile.schedule', icon: ListChecks },
  { to: '/custom-leagues', labelKey: 'nav.customLeagues', mobileLabelKey: 'nav.mobile.create', icon: PlusCircle },
]

type PageScene = 'home' | 'schedule' | 'discovery' | 'sport' | 'tools' | 'community' | 'editorial' | 'account'

function pageSceneForPath(pathname: string): PageScene {
  if (pathname === '/') return 'home'
  if (pathname === '/my-schedule') return 'schedule'
  if (pathname === '/explore' || pathname === '/other-sports') return 'discovery'
  if (/^\/(sports|leagues|teams|events)\//.test(pathname)) return 'sport'
  if (pathname === '/calendar' || pathname === '/exports' || pathname.startsWith('/settings/')) return 'tools'
  if (pathname.startsWith('/custom-leagues') || pathname.startsWith('/s/')) return 'community'
  if (pathname === '/account' || pathname === '/admin') return 'account'
  return 'editorial'
}

const mobileNavItems = [
  { to: '/', labelKey: 'nav.home', mobileLabelKey: 'nav.mobile.home', icon: Home },
  { to: '/explore', labelKey: 'nav.sports', mobileLabelKey: 'nav.mobile.sports', icon: Trophy },
  { to: '/my-schedule', labelKey: 'nav.mySchedule', mobileLabelKey: 'nav.mobile.schedule', icon: ListChecks },
  { to: '/custom-leagues', labelKey: 'nav.customLeagues', mobileLabelKey: 'nav.mobile.create', icon: PlusCircle },
]

// Brand glyphs from Simple Icons (CC0), https://simpleicons.org/
const socialProfiles = [
  {
    name: 'X',
    href: 'https://x.com/SilboSports',
    label: '@SilboSports',
    path: 'M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z',
  },
  {
    name: 'Bluesky',
    href: 'https://bsky.app/profile/silbosports.bsky.social',
    label: 'Bluesky',
    path: 'M5.202 2.857C7.954 4.922 10.913 9.11 12 11.358c1.087-2.247 4.046-6.436 6.798-8.501C20.783 1.366 24 .213 24 3.883c0 .732-.42 6.156-.667 7.037-.856 3.061-3.978 3.842-6.755 3.37 4.854.826 6.089 3.562 3.422 6.299-5.065 5.196-7.28-1.304-7.847-2.97-.104-.305-.152-.448-.153-.327 0-.121-.05.022-.153.327-.568 1.666-2.782 8.166-7.847 2.97-2.667-2.737-1.432-5.473 3.422-6.3-2.777.473-5.899-.308-6.755-3.369C.42 10.04 0 4.615 0 3.883c0-3.67 3.217-2.517 5.202-1.026',
  },
]

const footerGroups = [
  { label: 'Your schedule', links: [
    { to: '/explore', label: 'Explore sports' },
    { to: '/my-schedule', label: 'My schedule' },
    { to: '/exports', label: 'Calendar & exports' },
    { to: '/settings/alerts', label: 'Reminders' },
    { to: '/custom-leagues', label: 'Create a league' },
    { to: '/discord', label: 'Silbo for Discord' },
  ] },
  { label: 'Your account', links: [
    { to: '/account', label: 'Account' },
    { to: '/pricing', label: 'Plans' },
    { to: '/how-it-works', label: 'How it works' },
    { to: '/faq', label: 'Help & FAQ' },
  ] },
  { label: 'Silbo Sports', links: [
    { to: '/about', label: 'About' },
    { to: '/blog', label: 'Blog' },
    { to: '/privacy', label: 'Privacy' },
    { to: '/terms', label: 'Terms' },
  ] },
]

function ScheduleBadge() {
  const { followedEventIds, sessionSaves } = useAppState()
  const saved = new Set(followedEventIds)
  const count = sessionSaves.ids.filter(id => saved.has(id)).length
  return <span aria-live="polite" aria-atomic="true" className="schedule-counter">
    <span className="sr-only">{count} {count === 1 ? 'event' : 'events'} added this session</span>
    <span aria-hidden="true" key={sessionSaves.revision} className="schedule-badge"
      data-change={!sessionSaves.revision ? 'initial' : sessionSaves.added ? 'add' : 'remove'} data-empty={count === 0}>
      {count > 99 ? '99+' : count}
    </span>
  </span>
}

function DesktopNav({ locale }: { locale?: string | null }) {
  return (
    <nav aria-label="Main navigation" className="hidden items-center gap-1 justify-self-center lg:flex">
      <SportSwitcher />
      {desktopNavItems.map(({ to, labelKey, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          aria-label={t(labelKey, undefined, locale)}
          className={({ isActive }) =>
            `relative flex h-11 items-center gap-2 whitespace-nowrap rounded-lg px-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
              isActive ? 'bg-primary text-void' : 'text-muted hover:bg-primary/10 hover:text-primary'
            }`
          }
        >
          <Icon size={16} />
          <span>{t(labelKey, undefined, locale)}</span>
          {to === '/my-schedule' && <ScheduleBadge />}
        </NavLink>
      ))}
    </nav>
  )
}

function MobileNav({ locale }: { locale?: string | null }) {
  return (
    <nav
      aria-label="Primary mobile navigation"
      className="programme-dock fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+0.65rem)] z-40 rounded-2xl border border-primary/15 bg-surface/98 px-2 py-2 shadow-[0_-8px_22px_rgba(0,0,0,0.24)] lg:hidden"
    >
      <div className="mx-auto flex max-w-[21.5rem] items-center justify-between gap-1">
        {mobileNavItems.map(({ to, labelKey, mobileLabelKey, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            aria-label={t(labelKey, undefined, locale)}
            className={({ isActive }) =>
              `group relative flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl px-2 text-[10px] font-bold leading-none transition-colors ${
                isActive
                  ? 'min-w-[4.85rem] text-primary'
                  : 'text-muted hover:bg-primary/10 hover:text-primary'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {to === '/my-schedule' && <ScheduleBadge />}
                <Icon size={19} strokeWidth={2.25} className="shrink-0" />
                <span className={`${isActive ? 'block max-w-[4rem]' : 'sr-only'} truncate`}>
                  {t(mobileLabelKey, undefined, locale)}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

function BrandBlock() {
  return (
    <Link
      to="/"
      aria-label={brand.appName}
      className="group flex min-w-0 justify-self-start items-center gap-2 rounded-xl px-1 py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:gap-3"
    >
      <span className="flex h-10 w-12 shrink-0 items-center justify-center sm:h-14 sm:w-[4.75rem]">
        <SilboBrandMark size={56} />
      </span>
      <span className="min-w-0 max-[519px]:hidden">
        <span className="neon-text block whitespace-nowrap font-display text-[1rem] leading-none tracking-wide min-[390px]:text-lg sm:text-2xl">
          Silbo Sports
        </span>
        <span className="hidden whitespace-nowrap text-[11px] text-muted min-[1400px]:block">
          {brand.tagline}
        </span>
      </span>
    </Link>
  )
}

export function AppShell() {
  const effects = useReducedEffects()
  // Theme follows the sport in the URL where there is one; the root uses a neutral all-sports mood.
  const { sportKey } = useParams()
  const location = useLocation()
  const { prefs, surfaceMode, setPrefs, follows, syncError } = useAppState()
  const spotlightEvents = useSpotlightEvents(prefs.regionCode)
  const footerSpotlightEvents = useMemo(() => dedupeSpotlightBySport(spotlightEvents), [spotlightEvents])
  // First-run onboarding: only for a brand-new visitor (no prior pass, nothing followed yet).
  // Decided once at mount from the synchronously-loaded follows/flag — no effect needed.
  const [showOnboarding, setShowOnboarding] = useState(() => !hasOnboarded() && follows.length === 0)
  const onboardingEligible =
    location.pathname === '/' || location.pathname === '/explore' || location.pathname === '/my-schedule'
  const baseTheme = getTheme(
    location.pathname === '/'
      ? 'neutral'
      : location.pathname === '/other-sports'
        ? 'custom'
        : sportKey && getSport(sportKey)
          ? sportKey
          : 'neutral',
  )
  const theme = withSurfaceMode(baseTheme, surfaceMode)
  const programMode = surfaceMode === 'program'
  const pageScene = pageSceneForPath(location.pathname)
  const backgroundId = venueBackgroundForPath(location.pathname, sportKey ?? baseTheme.key)
  const previewBackground = import.meta.env.DEV && pageScene === 'home' && ['02', '04', '05', '06'].includes(new URLSearchParams(location.search).get('bg') ?? '')
  function toggleSurfaceMode() {
    const root = document.documentElement
    root.dataset.themeSwitching = 'true'
    setPrefs({ ...prefs, themeMode: programMode ? 'broadcast' : 'program' })
    requestAnimationFrame(() => requestAnimationFrame(() => { delete root.dataset.themeSwitching }))
  }

  useEffect(() => {
    const root = document.documentElement
    root.dataset.surface = surfaceMode
    root.style.colorScheme = programMode ? 'light' : 'dark'
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', programMode ? '#f4ead8' : '#171b18')
  }, [programMode, surfaceMode])

  useEffect(() => {
    if (typeof window === 'undefined') return
    window.scrollTo(0, 0)
  }, [location.pathname])

  return (
    <SportThemeProvider theme={theme}>
      {(staticPageMeta[location.pathname] || PRIVATE_PATH.test(location.pathname)) && <StaticRouteMeta key={location.pathname} pathname={location.pathname} />}
      <div className={`app-scene-${pageScene} has-venue-background ${previewBackground ? 'has-venue-preview' : ''} min-h-svh bg-page text-ink motif-${theme.motifs.background}`}>
        <div className="broadcast-air" aria-hidden="true" />
        {/* PERF: no backdrop-blur on the sticky header — blur over a fixed gradient forces a
            full-viewport recomposite on every scroll frame. Near-opaque surface instead. */}
        <a href="#main-content" className="silbo-skip-link">Skip to content</a>
        <header className="sticky top-0 z-40 border-b border-primary/15 bg-surface/95">
          <div className="mx-auto grid w-full max-w-[1460px] grid-cols-[minmax(0,1fr)_auto] items-center gap-1.5 px-2.5 py-2.5 sm:gap-4 sm:px-4 lg:grid-cols-[auto_minmax(0,1fr)_auto]">
            <BrandBlock />

            <DesktopNav locale={prefs.locale} />

            <div className="programme-utilities flex items-center justify-self-end gap-1 sm:gap-2">
              <GlobalScheduleSearch reducedEffects={effects.reduced} theme={theme} />
              <AuthButton />
              <button type="button" onClick={effects.toggle} aria-pressed={effects.reduced}
                aria-label={t('app.effects.toggle', undefined, prefs.locale)} disabled={effects.system}
                title={t(effects.system ? 'app.effects.system' : effects.reduced ? 'app.effects.reduced' : 'app.effects.full', undefined, prefs.locale)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-primary/30 text-primary transition-colors hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
                {effects.reduced ? <Play size={16} /> : <Pause size={16} />}
              </button>
              <button
                type="button"
                onClick={toggleSurfaceMode}
                title={t(programMode ? 'app.theme.toBroadcast' : 'app.theme.toProgram', undefined, prefs.locale)}
                aria-label={t(programMode ? 'app.theme.toBroadcast' : 'app.theme.toProgram', undefined, prefs.locale)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-primary/30 text-primary transition-colors hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                {programMode ? <Moon size={17} /> : <Sun size={17} />}
              </button>
              <LanguageMenu />
            </div>
          </div>
        </header>

        {previewBackground
          ? <HomeBackgroundPreview light={programMode} onToggleTheme={toggleSurfaceMode} />
          : <VenueBackground key={location.pathname} backgroundId={backgroundId} light={programMode} paused={effects.reduced} scrollEnabled={!effects.reduced} glowEnabled={!effects.reduced} />}

        <CRTGlass reducedEffects={effects.reduced} />

        <main id="main-content" tabIndex={-1} className={`page-scene page-scene-${pageScene} relative z-[1] isolate mx-auto w-full max-w-[1460px] px-4 pb-28 pt-5 lg:py-6`}>
          {syncError && <p role="alert" className="mb-4 rounded-lg border border-amber-600/40 bg-surface p-3 text-sm text-ink">{syncError}</p>}
          <div className="page-scene-content relative z-[1]">
            {pageScene === 'home' && <LiveTicker reduced={effects.reduced} />}
            <Outlet />
          </div>
        </main>

        <div className="relative z-[1] mx-auto hidden w-full max-w-[1232px] px-4 pb-3 md:block">
          <SpotlightRail events={footerSpotlightEvents} />
        </div>

        <footer className="relative z-[1] mx-auto w-full max-w-[1460px] px-4 pb-40 pt-4 lg:pb-8">
          <div className="border-t border-primary/15 pt-5">
            <div className="color-bars mb-4 h-1.5 w-28 opacity-70" aria-hidden="true" />
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div className="max-w-2xl">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted">
                  {t('app.footerDisclaimer', undefined, prefs.locale)}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {socialProfiles.map(profile => (
                    <a
                      key={profile.name}
                      href={profile.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={profile.name === 'X' ? '@SilboSports on X' : 'Bluesky @silbosports.bsky.social'}
                      className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-ink/15 bg-ink/5 px-3 text-sm font-semibold text-ink transition-colors hover:border-primary/50 hover:bg-primary/10 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary active:bg-primary/20"
                    >
                      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                        <path d={profile.path} />
                      </svg>
                      {profile.label}
                    </a>
                  ))}
                </div>
              </div>
              <nav aria-label="Footer navigation" className="grid grid-cols-2 gap-x-8 gap-y-5 text-sm sm:grid-cols-3">
                {footerGroups.map(group => <div key={group.label}>
                  <p className="mb-2 font-semibold text-ink">{group.label}</p>
                  <ul className="space-y-2">{group.links.map(item => <li key={item.to}>
                    <Link to={item.to} className="inline-block rounded-sm text-muted transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">{item.label}</Link>
                  </li>)}</ul>
                </div>)}
              </nav>
            </div>
          </div>
          <MediaCredits />
          <p className="mt-3 text-xs text-muted">Public beta: coverage varies by sport and country. Set up email and push in Reminders, or take your schedule to your calendar in Calendar & exports.</p>
        </footer>

        <MobileNav locale={prefs.locale} />
        <InstallAppPrompt />
        {showOnboarding && onboardingEligible && <Onboarding onClose={() => setShowOnboarding(false)} />}
      </div>
    </SportThemeProvider>
  )
}
