import { WatchTerritoryPicker } from '../components/WatchTerritoryPicker'
import { coversViewer, listingLabel, useWatchTerritory } from '../lib/watchTerritory'
import { ScheduleMark } from '../components/ScheduleMark'
import { ProgrammeArt } from '../components/ProgrammeArt'
import { FightTimingPanel } from '../components/FightTimingPanel'
import { FinalResult } from '../components/FinalResult'
import { ArrowLeft, Bell, CalendarDays, Download, MapPin, Star, Tv } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { useAppState } from '../app/state-context'
import { WatchOptionsPanel } from '../components/WatchOptionsPanel'
import { LinkButton, Badge, Button, EmptyState, Panel, PanelHeading } from '../components/ui'
import { useEvent } from '../data/liveSport'
import { matchWatchProvider, safeWatchUrl, watchLinkFor } from '../lib/watchProviders'
import { exportFilename } from '../domain/brand'
import { downloadBlob } from '../lib/clipboard'
import { createMultiSportIcsBlob } from '../lib/ics'
import { t } from '../lib/i18n'
import { useDocumentMeta, useJsonLd } from '../lib/seo'
import { eventStructuredData } from '../lib/eventStructuredData'
import { displayedEventStatus } from '../lib/eventLifecycle'
import { eventWhen } from '../lib/eventWhen'
import { useNow } from '../lib/useNow'

// A fixture is perishable once finished, or once its start is comfortably past (covers events whose
// status never flips). 6h grace matches the Worker's window for long formats.
function isPerishableEvent(status: string | null, startsAt: Date | null): boolean {
  if (status === 'finished') return true
  if (!startsAt) return false
  const t = startsAt.getTime()
  return Number.isFinite(t) && t < Date.now() - 6 * 3600_000
}

const STATUS_TONE: Record<string, 'secondary' | 'muted' | 'warning'> = {
  scheduled: 'secondary',
  live: 'secondary',
  finished: 'muted',
  postponed: 'warning',
  cancelled: 'warning',
}

export function EventDetailPage() {
  const { eventId } = useParams()
  const { prefs, toggleFollow, followedLeagueIds, followedCompetitorIds, followedEventIds } = useAppState()
  const defaultRegion = prefs.broadcastRegion || prefs.regionCode
  const { country: regionCode, territory } = useWatchTerritory(defaultRegion)
  const { event, loading, configured, error } = useEvent(eventId, true)
  const now = useNow()

  useDocumentMeta({
    title: event ? `${event.title} — when & where to watch | Silbo Sports` : 'Event — Silbo Sports',
    description: event
      ? `${event.title}${event.leagueName ? ` · ${event.leagueName}` : ''} — start time in your local timezone, where to watch, and add to your schedule.`
      : undefined,
    canonicalPath: event?.id ? `/events/${event.id}` : eventId ? `/events/${eventId}` : undefined,
    // A finished/past fixture is perishable: noindex,follow so dead fixtures don't rot in the index
    // while humans deep-linking from a calendar entry still see the page. Mirrors the Worker's
    // isPerishable so JS-rendering crawlers get the same directive on hydration.
    robots: !loading && (!event || isPerishableEvent(event.status, event.startsAt)) ? 'noindex, follow' : undefined,
  })
  useJsonLd(
    'event',
    event && event.startsAt
      ? eventStructuredData({
          id: event.id,
          title: event.title,
          startsAt: event.startsAt,
          startsAtTbd: event.startsAtTbd,
          status: event.status,
          sportKey: event.sportKey,
          leagueId: event.leagueId,
          leagueName: event.leagueName,
          venue: event.venue,
          venueCity: event.venueCity,
          venueCountry: event.venueCountry,
          competitors: event.competitors,
        })
      : null,
  )

  if (loading) {
    return <p className="board-label py-10 text-center text-muted">{t('event.loading', undefined, prefs.locale)}</p>
  }

  if (!configured) {
    return <EmptyState title={t('event.liveNotConfiguredTitle', undefined, prefs.locale)} body={t('event.liveNotConfiguredBody', undefined, prefs.locale)} />
  }

  if (!event) {
    if (error) return <EmptyState title="Could not refresh this event" body={error} />
    return (
      <EmptyState title={t('event.notFoundTitle', undefined, prefs.locale)} body={t('event.notFoundBody', undefined, prefs.locale)}>
        <LinkButton to="/my-schedule" variant="ghost">{t('event.backSchedule', undefined, prefs.locale)}</LinkButton>
      </EmptyState>
    )
  }

  const timeOpts = { locale: prefs.locale, hour12: prefs.hour12 ?? undefined }
  const when = eventWhen(event, prefs.timezone, timeOpts, t('event.timeTbd', undefined, prefs.locale))
  const venue = [event.venue, event.venueCity, event.venueCountry].filter(Boolean).join(', ')
  const leagueFollowed = event.leagueId ? followedLeagueIds.includes(event.leagueId) : false
  const listings = event.broadcasts.filter(b => coversViewer(territory, [b.country.toUpperCase()]))

  function exportIcs() {
    downloadBlob(createMultiSportIcsBlob([event!], { reminderMinutes: [60] }), exportFilename('event', 'ics'))
  }

  return (
    <div className="space-y-4">
      <Link to="/my-schedule" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-primary">
        <ArrowLeft size={15} /> {t('event.backSchedule', undefined, prefs.locale)}
      </Link>

      <section className="programme-cover programme-event event-bumper">
        <div className="space-y-4">

        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-wide text-muted">

              {event.leagueId && event.leagueName ? (
                <Link to={`/leagues/${event.leagueId}`} className="hover:text-primary hover:underline">
                  {event.leagueName}
                </Link>
              ) : (
                event.leagueName || t('event.generic', undefined, prefs.locale)
              )}
            </p>
            <h1 className="text-2xl font-extrabold text-primary">{event.title}</h1>
          </div>
          <Badge className="shrink-0 whitespace-nowrap" tone={STATUS_TONE[event.status] ?? 'muted'}>{displayedEventStatus(event.status, event.startsAt, now, event.metadata, event.liveObservedAt)}</Badge>
        </div>

        <FinalResult status={event.status} metadata={event.metadata} />
        <dl className="grid gap-3 sm:grid-cols-2">
          <div className="flex items-center gap-2 text-sm">
            <CalendarDays size={16} className="shrink-0 text-primary" />
            <span>{when} {!event.startsAtTbd && <span className="text-muted">({prefs.timezone})</span>}</span>
          </div>
          {venue && (
            <div className="flex items-center gap-2 text-sm">
              <MapPin size={16} className="shrink-0 text-primary" />
              <span>{venue}</span>
            </div>
          )}
        </dl>

        <div className="flex flex-wrap gap-2 pt-1">
          <Button variant="subtle" aria-pressed={followedEventIds.includes(event.id)} onClick={()=>toggleFollow({targetType:'event',targetId:event.id,intent:'watch'})}><ScheduleMark saved={followedEventIds.includes(event.id)} />{followedEventIds.includes(event.id) ? 'Saved to My Schedule' : 'Save to My Schedule'}</Button>
          {event.leagueId && (
            <Button
              variant={leagueFollowed ? 'subtle' : 'solid'}
              className="event-bumper-action"
              onClick={() => toggleFollow({ targetType: 'league', targetId: event.leagueId!, intent: 'watch' })}
            >
              <Star size={15} className={leagueFollowed ? 'fill-current' : ''} />
              {leagueFollowed ? t('event.followingLeague', undefined, prefs.locale) : t('event.followLeague', undefined, prefs.locale)}
            </Button>
          )}
          <button
            type="button"
            onClick={exportIcs}
            className="event-bumper-action inline-flex items-center justify-center gap-1.5 rounded-lg border border-primary/25 px-3 py-2 text-xs font-bold text-ink transition-colors hover:bg-primary/10"
          >
            <Download size={15} /> Download calendar ICS
          </button>
          <Link
            to="/settings/alerts"
            className="event-bumper-action inline-flex items-center justify-center gap-1.5 rounded-lg border border-primary/25 px-3 py-2 text-xs font-bold text-ink transition-colors hover:bg-primary/10"
          >
            <Bell size={15} /> {t('event.getReminders', undefined, prefs.locale)}
          </Link>
        </div>
        </div>
        <ProgrammeArt sportKey={event.sportKey ?? "custom"} eager />
      </section>

      {event.bouts.length > 0 && <FightTimingPanel event={event} locale={prefs.locale} hour12={prefs.hour12} timezone={prefs.timezone} />}

      <EventNotes event={event} />

      {event.competitors.length > 0 && (
        <Panel>
          <PanelHeading
            title={t('event.competitors', undefined, prefs.locale)}
            subtitle={t('event.competitorsSubtitle', { count: event.competitors.length }, prefs.locale)}
          />
          <ul className="space-y-1">
            {event.competitors.map((c) => {
              const following = followedCompetitorIds.includes(c.id)
              return (
                <li key={c.id} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-primary/8">
                  {c.logoUrl && <img src={c.logoUrl} alt="" loading="lazy" className="h-12 w-12 rounded-lg object-cover" />}
                  <span className="min-w-0 flex-1 truncate font-medium">
                    <Link to={`/teams/${c.id}`} className="hover:text-primary hover:underline">
                      {c.name}
                    </Link>
                    {c.role && c.role !== 'participant' && (
                      <span className="ml-2 font-mono text-[10px] uppercase text-muted">{c.role}</span>
                    )}
                  </span>
                  {c.country && <span className="shrink-0 font-mono text-[10px] uppercase text-muted">{c.country}</span>}
                  <button
                    type="button"
                    onClick={() => toggleFollow({ targetType: 'competitor', targetId: c.id, intent: 'watch' })}
                    aria-pressed={following}
                    title={following ? `Following ${c.name}` : `Follow ${c.name}`}
                    className={`shrink-0 rounded-full p-1 transition-colors ${following ? 'text-primary' : 'text-muted hover:text-primary'}`}
                  >
                    <Star size={14} className={following ? 'fill-primary' : ''} />
                  </button>
                </li>
              )
            })}
          </ul>
        </Panel>
      )}

      <Panel>
        <PanelHeading title={t('home.watchTitle', undefined, prefs.locale)}>
          <Tv size={18} className="text-primary" />
        </PanelHeading>
        <WatchTerritoryPicker defaultRegion={defaultRegion} />
        {listings.length ? (
          <div className="space-y-2">
          <p className="text-xs text-muted">{territory} channel listings · playback depends on your package and local restrictions.</p>
          <ul className="space-y-1 text-sm">
            {listings.map((b, i) => {
              const provider = matchWatchProvider(b.channel, regionCode)
              const link = provider ? watchLinkFor(provider.key) : null
              const href = safeWatchUrl(b.streamUrl) ?? link?.href
              return (
                <li key={`${b.country}-${b.channel}-${i}`} className="flex items-center gap-2">
                  <span className="font-mono text-[10px] uppercase text-muted">{b.country}</span>
                  {href ? (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-primary hover:underline"
                    >
                      {b.channel}
                    </a>
                  ) : (
                    <span className="font-medium">{b.channel}</span>
                  )}
                  <span className="text-muted">· {listingLabel(b.kind)}{!safeWatchUrl(b.streamUrl) && link ? ' · Provider directory' : ''}</span>
                </li>
              )
            })}
          </ul>
          </div>
        ) : (
          <WatchOptionsPanel
            eventId={event.id}
            exactEventRows={event.exactWatchRows}
            leagueId={event.leagueId}
            leagueName={event.leagueName}
            sportKey={event.sportKey}
            regionCode={regionCode}
            locale={prefs.locale}
          />
        )}
      </Panel>

    </div>
  )
}

function EventNotes({ event }: { event: NonNullable<ReturnType<typeof useEvent>['event']> }) {
  const facts = [
    // An all-day source calendar does not establish an individual match format.
    event.kind && event.metadata.all_day !== true ? ['Format', readableFact(event.kind)] : null,
    factFromMetadata(event.metadata, 'season', 'Season'),
    factFromMetadata(event.metadata, 'round', 'Round'),
  ].filter((fact): fact is [string, string] => Boolean(fact && fact[1]))

  if (!facts.length) return null

  return (
    <Panel>
      <PanelHeading title="Event details" />
      <dl className="grid gap-2 sm:grid-cols-4">
        {facts.map(([label, value]) => (
          <div key={label} className="rounded-lg border border-primary/15 bg-page/45 px-3 py-2">
            <dt className="font-mono text-[10px] uppercase tracking-wide text-muted">{label}</dt>
            <dd className="text-sm font-semibold text-ink">{value}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  )
}

function factFromMetadata(metadata: Record<string, unknown>, key: string, label: string): [string, string] | null {
  const value = metadata[key]
  return typeof value === 'string' && value.trim() ? [label, readableFact(value)] : null
}

function readableFact(value: string) {
  if (value.toLowerCase() === 'thesportsdb') return 'TheSportsDB'
  return value.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
}


// disclosure. Useful even unmonetized — it answers "where could I watch this?".
