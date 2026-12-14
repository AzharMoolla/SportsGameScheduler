import { coverageForSport, useSportCoverage } from '../data/sportCoverage'
import { ProgrammeArt } from '../components/ProgrammeArt'
import { ArrowRight, CalendarClock, LayoutGrid, PlusCircle, Check } from 'lucide-react'
import { useMemo } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { useAppState } from '../app/state-context'
import { GlobalSearch } from '../components/GlobalSearch'
import { SportAssetIcon } from '../components/SportAssetIcon'
import { Badge, LinkButton, Panel, PanelHeading } from '../components/ui'
import { useSportSchedule } from '../data/liveSport'
import { displaySportLabel } from '../lib/i18n'
import { secondarySports, sports, type SportInfo } from '../domain/sports'
import { getTheme, withSurfaceMode } from '../theme/themes'

const coreSports = sports.filter((sport) => sport.key !== 'custom')

function LiveRouteCard({ coverage, sport }: { coverage: ReturnType<typeof useSportCoverage>; sport: SportInfo }) {
  const { prefs, surfaceMode } = useAppState()
  const schedule = useSportSchedule(sport.canonicalSportKey)
  const theme = withSurfaceMode(getTheme(sport.key), surfaceMode)
  const iconVariant = surfaceMode === 'program' ? 'brush' : 'neon3d'
  const published = coverageForSport(coverage.rows, sport.canonicalSportKey)
  const localCount = useMemo(
    () => schedule.events.filter((event) => event.status !== 'finished').length,
    [schedule.events],
  )
  const upcomingCount = published?.upcoming_count ?? localCount
  const liveReady = upcomingCount > 0
  const route = sport.key === 'custom' ? '/other-sports' : `/sports/${sport.key}`

  return (
    <Link
      to={route}
      className="programme-directory group grid h-full min-h-[178px] rounded-card border bg-surface/72 p-4 transition-colors hover:bg-primary/6"
      style={{ borderColor: `${theme.colors.primary}33` }}
    >
      <ProgrammeArt sportKey={sport.key} />
      <div className="flex min-w-0 flex-col items-start gap-3">
        <div className="flex w-full min-w-0 items-center gap-3">
          <SportAssetIcon
            sportKey={sport.key}
            size="channel"
            variant={iconVariant}
            label={`${sport.label} icon`}
          />
          <div className="min-w-0 flex-1">
            <h2 className={`text-lg font-black uppercase leading-tight text-primary`}>
              {displaySportLabel(sport.canonicalSportKey, sport.label, prefs.locale, prefs.regionCode)}
            </h2>
            <p className="mt-1 truncate font-mono text-[10px] uppercase tracking-wide text-muted">
              {sport.flagshipLeague}
            </p>
          </div>
        </div>
        <Badge tone={liveReady ? 'secondary' : 'muted'} className="shrink-0 whitespace-nowrap">
          {published ? liveReady ? published.timed_count ? 'Upcoming' : 'Dates listed' : 'Not published' : schedule.loading ? 'Checking' : liveReady ? 'Fixtures available' : 'Explore leagues'}
        </Badge>
      </div>

      <p className={`mt-3 text-sm line-clamp-2 leading-relaxed text-muted`}>
        {sport.tagline}
      </p>

      <div className="mt-4 flex items-center gap-3 self-end border-t border-primary/12 pt-3">
        <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
          {schedule.loading ? '...' : `${schedule.leagues.length} ${schedule.leagues.length === 1 ? 'league' : 'leagues'}`}
        </span>
        <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
          {!published && schedule.loading ? '...' : `${upcomingCount} upcoming`}
        </span>
        <span className="ml-auto inline-flex items-center gap-1 text-sm font-bold text-primary">
          Open <ArrowRight size={14} />
        </span>
      </div>
    </Link>
  )
}

export function ExplorePage() {
  const { surfaceMode } = useAppState()
  const coverage = useSportCoverage()
  const [searchParams] = useSearchParams()
  if (searchParams.get('q')) return <Navigate replace to={'/other-sports?' + searchParams} />

  return (
    <div className="space-y-6">
      <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Panel className="relative p-0">
          <div className="color-bars h-2 w-full" aria-hidden="true" />
          <div className="space-y-5 p-5 sm:p-6">
            <div className="max-w-3xl">
              <p className="board-label text-muted">Sports hub</p>
              <h1 className="mt-2 font-display text-3xl font-black uppercase leading-none text-primary sm:text-5xl">
                Find your sport.
              </h1>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
                Race weekends, weeknight games and everything in between. Browse a sport, find your teams, and build a schedule that fits your life.
              </p>
              <div className="mt-4 max-w-xl">
                <GlobalSearch placeholder="Search any sport, league, team, or player" />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <LinkButton to="/my-schedule"><CalendarClock size={16} /> My schedule</LinkButton>
              <LinkButton to="/other-sports" variant="ghost"><LayoutGrid size={16} /> More sports</LinkButton>
              <LinkButton to="/custom-leagues" variant="ghost"><PlusCircle size={16} /> Create league</LinkButton>
            </div>
          </div>
        </Panel>

        <Panel className="hidden h-fit lg:block">
          <PanelHeading title="Make it yours" subtitle="One place for the sports you follow." />
          <ul className="space-y-5 text-sm leading-relaxed text-ink/75">
            {['Follow a team, league or athlete.', 'See every start in your local time.', 'Save your schedule to a calendar or share it.'].map((step) =>
              <li key={step} className="flex gap-3"><Check size={18} className="shrink-0 text-primary" aria-hidden="true" /> {step}</li>)}
          </ul>
          <p className="mt-6 border-t border-primary/15 pt-4 text-sm text-muted">No account needed to explore. Your follows stay saved in this browser.</p>
        </Panel>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-primary">Pick a sport</h2>
            <p className="text-sm text-muted">Open a sport to find leagues, teams and upcoming events.</p>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">Your starting lineup</span>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {coreSports.map((sport) => (
            <LiveRouteCard coverage={coverage} key={sport.key} sport={sport} />
          ))}
          <Link className="programme-directory more-gate group grid h-full p-4" to="/other-sports">
            <ProgrammeArt sportKey="custom" />
            <div className="flex items-center gap-3">
              <SportAssetIcon sportKey="custom" size="channel" variant={surfaceMode === 'program' ? 'brush' : 'neon3d'} label="More sports icon" />
              <h2 className="text-2xl">More sports</h2>
            </div>
            <p className="mt-2 text-sm leading-relaxed">{secondarySports.map(sport => sport.label).join(' · ')}</p>
            <div className="mt-4 flex items-center justify-between self-end border-t border-current/25 pt-3 text-sm font-bold">
              See all sports and community options <ArrowRight size={18} />
            </div>
          </Link>
        </div>
      </section>
    </div>
  )
}
