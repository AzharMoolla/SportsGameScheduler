import { ScheduleMark } from '../components/ScheduleMark'
import {
  Bell,
  CalendarDays,
  Camera,
  ChevronRight,
  ChevronDown,
  FileText,
  ArrowRight,
  Trophy,
  Tv,
  Users,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAppState } from '../app/state-context'
import { GlobalEventBoard, PosterFeatureStrip } from '../components/PosterMotifs'
import { GlobalSearch } from '../components/GlobalSearch'
import { FanPlanBanner } from '../components/FanPlanBanner'
import { Panel, PanelHeading } from '../components/ui'
import { filterMatchesForTeams, filterUpcomingMatches, useMatches } from '../data/liveMatches'
import { dedupeSpotlightBySport, useSpotlightEvents } from '../data/spotlight'
import { getSport } from '../domain/sports'
import { useSportActivity } from '../data/sportActivity'
import { usePersonalEvents as useMyEvents } from '../data/personalSchedule'
import { brand } from '../domain/brand'
import { faqContent } from '../content/siteContent'
import { t } from '../lib/i18n'
import { formatLongDate, formatTime } from '../lib/time'
import { useNow } from '../lib/useNow'
import { effectiveTimeZone } from '../../supabase/functions/_shared/civil-time'

const exportPaths = [
  { icon: CalendarDays, titleKey: 'home.export.liveTitle', bodyKey: 'home.export.liveBody' },
  { icon: Camera, titleKey: 'home.export.photoTitle', bodyKey: 'home.export.photoBody' },
  { icon: FileText, titleKey: 'home.export.notesTitle', bodyKey: 'home.export.notesBody' },
  { icon: Bell, titleKey: 'home.export.alertsTitle', bodyKey: 'home.export.alertsBody' },
]


export function HomePage() {
  const { followedTeams, followedLeagueIds, followedCompetitorIds, followedEventIds, prefs, toggleFollow } = useAppState()
  const { matches } = useMatches()
  const personalEvents = useMyEvents(followedLeagueIds, followedCompetitorIds, followedEventIds)
  const now = useNow()
  const activity = useSportActivity()
  const spotlightEvents = useSpotlightEvents(prefs.regionCode)
  // One card per sport on the homepage board/strip — no sport (e.g. soccer) showing up twice.
  const spotlightBySport = useMemo(() => dedupeSpotlightBySport(spotlightEvents), [spotlightEvents])

  const upcomingEvents = useMemo(() => {
    const live = personalEvents.events.filter((event) => event.startsAt && event.startsAt.getTime() > now)
      .map((event) => ({ id: event.id, title: event.title, startsAt: event.startsAt!, tbd: event.startsAtTbd, to: `/events/${event.id}` }))
    const legacy = followedTeams.length ? filterUpcomingMatches(filterMatchesForTeams(matches, followedTeams))
      .map((match) => ({ id: `${match.date}-${match.team1}-${match.team2}`, title: `${match.team1} vs ${match.team2}`, startsAt: match.startsAt, tbd: false, to: '/my-schedule' })) : []
    return [...live, ...legacy].sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime()).slice(0, 3)
  }, [personalEvents.events, followedTeams, matches, now])
  const [selectedDay, setSelectedDay] = useState('')
  const [browseDays, setBrowseDays] = useState(false)
  const dateFormatters = new Map<string, Intl.DateTimeFormat>()
  const dateLabel = (date: Date) => {
    const timeZone = effectiveTimeZone(prefs.timezone, date)
    let formatter = dateFormatters.get(timeZone)
    if (!formatter) {
      formatter = new Intl.DateTimeFormat(prefs.locale || 'en', { timeZone, weekday: 'short', day: 'numeric', month: 'short' })
      dateFormatters.set(timeZone, formatter)
    }
    return formatter.format(date)
  }
  const upcoming = activity.events.filter(event => event.startsAt.getTime() > now)
  const dates = [...new Set(upcoming.map(event => dateLabel(event.startsAt)))].slice(0, 3)
  const selected = dates.includes(selectedDay) ? selectedDay : dates[0]
  const featured = upcoming.filter(event => dateLabel(event.startsAt) === selected).slice(0, 2)
  const showPersonal = upcomingEvents.length > 0 && (!browseDays || !featured.length)
  const quickSports = activity.ranked.slice(0,6).flatMap(item => { const sport = getSport(item.sportKey); return sport ? [sport] : [] })
  return (
    <div className="programme-home space-y-6">
      <section className="grid items-center gap-6 lg:grid-cols-[1.15fr_1fr] lg:gap-16" data-home-section="hero">
        <div className="home-hero rounded-card border border-primary/15 bg-surface p-5 sm:p-8">
          <h1 className="home-headline whitespace-pre-line font-head text-primary">{t('home.headline', undefined, prefs.locale)}</h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-ink/75">{t('home.body', undefined, prefs.locale)}</p>
          <div className="home-search mt-5">
            <GlobalSearch actionLabel="Search" placeholder={t('home.searchPlaceholder', undefined, prefs.locale)} />
            <Link to="/explore" className="browse-link my-2 inline-flex min-h-11 items-center gap-2 font-bold text-primary">{t('home.exploreSports', undefined, prefs.locale)} <ArrowRight size={17} aria-hidden="true" /></Link>
            <nav className="flex flex-wrap gap-2" aria-label="Popular sports">
              {quickSports.map((sport) => <Link key={sport.key} to={`/sports/${sport.key}`} className="home-sport-link">{sport.label}</Link>)}
            </nav>
          </div>
        </div>

        <Panel className="home-next-panel flex flex-col">
          <PanelHeading
            title={!showPersonal && featured.length ? 'Coming up' : t('home.nextEvents', undefined, prefs.locale)}
            subtitle={t('home.localTime', { timezone: prefs.timezone }, prefs.locale)}
          />
          {showPersonal ? (
            <div className="space-y-2">
              {upcomingEvents.map((event) => (
                <Link
                  key={event.id}
                  to={event.to}
                  className="block rounded-lg bg-page/70 px-3 py-2 hover:bg-primary/10"
                >
                  <p className="text-sm font-bold">
                    {event.title}
                  </p>
                  <p className="text-xs text-muted">
                    {formatLongDate(event.startsAt, event.tbd ? 'UTC' : prefs.timezone, { locale: prefs.locale, hour12: prefs.hour12 ?? undefined })} · {' '}
                    {event.tbd ? 'Time TBD' : formatTime(event.startsAt, prefs.timezone, { locale: prefs.locale, hour12: prefs.hour12 ?? undefined })}
                  </p>
                </Link>
              ))}
            </div>
          ) : featured.length ? (
            <>
              <div className="programme-days">
                {dates.map(date => <button key={date} aria-pressed={date === selected} onClick={() => setSelectedDay(date)}>{date}</button>)}
              </div>
              <div className="programme-fixtures" key={selected}>
                {featured.map(event => {
                  const saved = followedEventIds.includes(event.id)
                  return <div key={event.id}>
                    <Link to={`/events/${event.id}`}><strong>{event.title}</strong><small>{event.leagueName}</small></Link>
                    <time dateTime={event.startsAt.toISOString()}>{formatTime(event.startsAt, prefs.timezone, { locale: prefs.locale, hour12: prefs.hour12 ?? undefined })}</time>
                    <button title={saved ? "Remove from My Schedule" : "Add to My Schedule"} aria-label={`${saved ? 'Remove' : 'Save'} ${event.title}`} aria-pressed={saved}
                      onClick={() => { setBrowseDays(true); toggleFollow({ targetType: 'event', targetId: event.id, intent: 'watch' }) }}>
                      <ScheduleMark saved={saved} />
                    </button>
                  </div>
                })}
              </div>
            </>
          ) : (
            <div className="flex flex-col rounded-xl bg-page/70 p-5">
              <Trophy size={26} className="text-primary" />
              <p className="mt-3 text-sm text-muted">
                {personalEvents.loading ? t('schedule.loadingLive', undefined, prefs.locale) : t('home.pickPrompt', { module: brand.modules.schedule.toLowerCase() }, prefs.locale)}
              </p>
            </div>
          )}
          <div className="fixture-footer">
            <Link to="/my-schedule" className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-primary">
              {t('home.continueSchedule', undefined, prefs.locale)} <ChevronRight size={15} />
            </Link>
            {featured.length > 0 && upcomingEvents.length > 0 && (
              <button className="min-h-11 text-sm font-bold text-primary" onClick={() => setBrowseDays(!browseDays)}
                aria-label={showPersonal ? 'Browse upcoming events' : 'Show saved events'}>
                {showPersonal ? 'Upcoming' : 'Saved'}
              </button>
            )}
          </div>
        </Panel>
      </section>

      <div className="home-board" data-home-section="world-board">
        <GlobalEventBoard key={spotlightBySport.length ? "fixtures" : "fallback"} events={spotlightBySport} />
      </div>

      <FanPlanBanner />


      <section className="programme-tools" data-home-section="tools">
        <h2>Build your sports calendar</h2>
        <PosterFeatureStrip />
        <div className="programme-help">
          {[
            ...exportPaths,
            { icon: Tv, titleKey: 'home.watchTitle', bodyKey: 'home.watchBody' },
            { icon: Users, titleKey: 'home.customTitle', bodyKey: 'home.customSubtitle' },
          ].map(({ icon: Icon, titleKey, bodyKey }) => (
            <details key={titleKey} name="programme-tools">
              <summary><Icon size={18} />{t(titleKey, undefined, prefs.locale)}<ChevronDown size={17} /></summary>
              <p>{t(bodyKey, undefined, prefs.locale)}</p>
              {titleKey === 'home.customTitle' && <Link to="/custom-leagues">{t('home.customCta', undefined, prefs.locale)} <ArrowRight size={16} /></Link>}
            </details>
          ))}
        </div>
      </section>
      <HomeExplainer />
    </div>
  )
}

// Keep the homepage concise; full explanations remain on the dedicated guide pages.
function HomeExplainer() {
  const steps = [
    { title: 'Follow your favourites', body: 'Pick teams, leagues and events across sports. Your choices come together in My Schedule.' },
    { title: 'See your local start times', body: 'Check confirmed times in your chosen timezone. Unconfirmed starts stay clearly marked.' },
    { title: 'Take your schedule with you', body: 'Download a calendar for free, or use Silbo Fan for managed reminders and live calendar sync.' },
  ]
  return (
    <section aria-labelledby="home-explainer-heading" className="mt-2 space-y-5 border-t border-primary/15 pt-6" data-home-section="explainer">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl space-y-2">
          <h2 id="home-explainer-heading" className="font-display text-2xl tracking-wide text-ink">Your sports, in one schedule</h2>
          <p className="text-sm leading-relaxed text-muted">Follow the teams and events you care about. See when they start where you are, then save them to your calendar.</p>
        </div>
        <Link to="/about" className="inline-flex items-center gap-1 text-sm font-bold text-primary">About Silbo <ChevronRight size={15} /></Link>
      </div>
      <div className="grid items-stretch gap-3 sm:grid-cols-3" aria-label="How Silbo works">
        {steps.map(step => <div key={step.title} className="border-l-2 border-primary/25 pl-4">
          <h3 className="font-bold text-ink">{step.title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted">{step.body}</p>
        </div>)}
      </div>
      <Link to="/how-it-works" className="inline-flex items-center gap-1 text-sm font-bold text-primary">Read the full guide <ChevronRight size={15} /></Link>
      <div className="space-y-3">
        <h3 className="font-display text-lg tracking-wide text-ink">Common questions</h3>
        <div className="grid items-start gap-2 lg:grid-cols-2">
          {faqContent.faqs.slice(0, 4).map(faq => (
            <details key={faq.q} className="silbo-accordion group rounded-xl border border-primary/15 bg-surface">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 rounded-xl p-4 text-sm font-semibold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
                {faq.q}<ChevronDown size={16} className="shrink-0 text-primary transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none" />
              </summary>
              <div className="px-4 pb-4 text-sm leading-relaxed text-muted">{faq.a}</div>
            </details>
          ))}
        </div>
        <Link to="/faq" className="inline-flex items-center gap-1 text-sm font-bold text-primary">See all FAQs <ChevronRight size={15} /></Link>
      </div>
    </section>
  )
}
