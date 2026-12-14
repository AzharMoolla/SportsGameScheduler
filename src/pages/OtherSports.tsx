import { ProgrammeArt } from '../components/ProgrammeArt'
import { coverageForSport, useSportCoverage } from '../data/sportCoverage'
import { SecondarySportIcon } from '../components/SecondarySportIcon'
import { ArrowRight, Search, PlusCircle } from 'lucide-react'
import type { CSSProperties } from 'react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAppState } from '../app/state-context'
import { SportChannelBanner } from '../components/SportChannelBanner'
import { useSportSchedule } from '../data/liveSport'
import { secondarySports, type SportInfo } from '../domain/sports'
import { getTheme, withSurfaceMode } from '../theme/themes'

type CommunitySport = {
  name: string
  note: string
  lane: 'import' | 'provider-review' | 'community'
  sport: string
}

const providerBackedSports = secondarySports

const communitySports: CommunitySport[] = [
  { name: 'Badminton', note: 'BWF calendars and federation feeds', lane: 'provider-review', sport: 'badminton' },
  { name: 'Table Tennis', note: 'ITTF tour, national leagues, and Olympics', lane: 'provider-review', sport: 'table_tennis' },
  { name: 'Squash', note: 'PSA World Tour and club calendars', lane: 'provider-review', sport: 'squash' },
  { name: 'Lacrosse', note: 'PLL, World Lacrosse, school and club seasons', lane: 'community', sport: 'lacrosse' },
  { name: 'Pickleball', note: 'PPA Tour, MLP, and local ladders', lane: 'provider-review', sport: 'pickleball' },
  { name: 'Netball', note: 'Domestic leagues and Commonwealth windows', lane: 'provider-review', sport: 'netball' },
  { name: 'Field Hockey', note: 'FIH, NCAA, club, and school fixtures', lane: 'provider-review', sport: 'field_hockey' },
  { name: 'Water Polo', note: 'World Aquatics and college seasons', lane: 'provider-review', sport: 'water_polo' },
  { name: 'Softball', note: 'College, pro, and tournament imports', lane: 'import', sport: 'softball' },
]


function laneLabel(lane: CommunitySport['lane']) {
  if (lane === 'import') return 'Import'
  if (lane === 'provider-review') return 'Under review'
  return 'Community'
}

function SportGlyph({
  sport,
  label,
  color,
  accent,
  size = 'md',
}: {
  sport: string
  label: string
  color: string
  accent: string
  size?: 'sm' | 'md'
}) {
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-primary/20 ${
        size === 'sm' ? 'h-11 w-11' : 'h-12 w-12'
      }`}
      style={
        {
          '--glyph-color': color,
          '--glyph-accent': accent,
          color,
          background:
            'radial-gradient(circle at 35% 25%, color-mix(in srgb, var(--glyph-accent) 30%, transparent), transparent 46%), color-mix(in srgb, var(--glyph-color) 11%, var(--mp-surface))',
          boxShadow: 'inset 0 0 0 1px color-mix(in srgb, var(--glyph-color) 18%, transparent)',
        } as CSSProperties
      }
      role="img"
      aria-label={label}
    >
      <span
        className="absolute -bottom-5 -right-5 h-14 w-14 rounded-full opacity-35"
        style={{ background: 'color-mix(in srgb, var(--glyph-color) 34%, transparent)' }}
        aria-hidden="true"
      />
      <SecondarySportIcon sport={sport} size={size === 'sm' ? 36 : 40} className="relative z-10" />
    </span>
  )
}

function OtherSportRouteCard({ sport, coverage }: { sport: SportInfo; coverage: ReturnType<typeof useSportCoverage> }) {
  const schedule = useSportSchedule(sport.canonicalSportKey)
  const published = coverageForSport(coverage.rows, sport.canonicalSportKey)
  const count = published?.upcoming_count ?? schedule.events.filter(event => event.status !== 'finished').length
  const summary = !published && schedule.loading ? 'Checking dates' : count ? (published?.timed_count === 0 ? 'Dates listed · ' : 'Upcoming · ') + count : 'No upcoming dates'
  const leagues = schedule.leagues.length

  return (
    <Link to={'/sports/' + sport.key} className="programme-directory more-cover">
      <ProgrammeArt sportKey={sport.key} />
      <div className="flex items-center gap-2">
        <span role="img" aria-label={sport.label + ' icon'}><SecondarySportIcon sport={sport.key} size={26} /></span>
        <h3>{sport.label}</h3>
        <ArrowRight className="ml-auto" size={18} />
      </div>
      <p className="mt-2 text-sm leading-relaxed text-muted">{sport.tagline}</p>
      <div className="more-counts">
        <span>{schedule.loading ? '…' : leagues + (leagues === 1 ? ' league' : ' leagues')}</span>
        <span>{summary}</span>
      </div>
    </Link>
  )
}

export function OtherSportsPage() {
  const coverage = useSportCoverage()
  const { surfaceMode } = useAppState()
  const [params] = useSearchParams()
  const [query, setQuery] = useState(params.get('q') ?? '')
  const [lane, setLane] = useState<'all' | CommunitySport['lane']>('all')
  const theme = withSurfaceMode(getTheme('custom'), surfaceMode)
  const q = query.trim().toLowerCase()
  const schedules = providerBackedSports.filter(sport =>
    [sport.label, sport.flagshipLeague, sport.tagline].some(text => text.toLowerCase().includes(q)))
  const options = communitySports.filter(sport =>
    (lane === 'all' || sport.lane === lane) && [sport.name, sport.note].some(text => text.toLowerCase().includes(q)))

  return (
    <div className="more-directory space-y-6">
      <SportChannelBanner
        sportKey="custom"
        kicker="Silbo Sports / 12"
        title="More sports"
        body="Browse upcoming events or build a calendar for your own league."
        ctaLabel="Create a league"
        ctaTo="/custom-leagues"
        stats={[
          { value: String(providerBackedSports.length), label: 'Sport schedules' },
          { value: String(communitySports.length), label: 'Community options' },
        ]}
      />
      <div className="more-toolbar">
        <h2>Find a sport</h2>
        <label className="flex min-h-12 items-center gap-2 rounded-xl border border-primary/30 bg-surface/80 px-4 focus-within:ring-2 focus-within:ring-primary">
          <Search size={18} />
          <input type="search" value={query} onChange={event => setQuery(event.target.value)}
            placeholder="Search sports" aria-label="Search sports" className="min-w-0 flex-1 bg-transparent text-base outline-none" />
        </label>
      </div>
      <span className="sr-only" role="status">{schedules.length} schedules and {options.length} community options</span>
      {schedules.length > 0 && <section aria-label="Sport schedules" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {schedules.map(sport => <OtherSportRouteCard key={sport.key} sport={sport} coverage={coverage} />)}
      </section>}
      <section className="space-y-4 border-t border-primary/20 pt-6">
        <div className="more-toolbar">
          <h2>Community sports</h2>
          <Link className="inline-flex min-h-11 items-center gap-2 font-bold text-primary" to="/custom-leagues">
            <PlusCircle size={18} /> Create a league
          </Link>
        </div>
        <p className="text-sm text-muted">These sports don’t have automatic schedules yet. You can add your own fixtures.</p>
        <div className="more-lanes" role="group" aria-label="Community options">
          {(['all', 'provider-review', 'import', 'community'] as const).map(item =>
            <button key={item} type="button" onClick={() => setLane(item)} aria-pressed={lane === item}>
              {item === 'all' ? 'All' : laneLabel(item)}
            </button>)}
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {options.map(sport =>
            <article key={sport.sport} className="flex items-start gap-3 rounded-2xl border border-primary/15 bg-surface/80 p-4">
              <SportGlyph sport={sport.sport} label={sport.name + ' icon'} color={theme.colors.primary} accent={theme.colors.accent} size="sm" />
              <div>
                <h3 className="font-bold">{sport.name}</h3>
                <p className="my-1 text-sm text-muted">{sport.note}</p>
                <span className="font-mono text-xs uppercase tracking-wide text-primary">{laneLabel(sport.lane)}</span>
              </div>
            </article>)}
        </div>
        {!options.length && <p>{schedules.length ? 'No community sports match these filters.' : 'No matches. Try another sport or clear the filters.'}
          <button className="ml-2 min-h-11 font-bold text-primary" onClick={() => { setQuery(''); setLane('all') }}>Clear filters</button>
        </p>}
      </section>
    </div>
  )
}
