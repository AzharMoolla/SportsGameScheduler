import { chooseTerritory, useWatchTerritory, watchCountries } from '../lib/watchTerritory'

const names = new Intl.DisplayNames(['en'], { type: 'region' })
const markets = watchCountries.map(code => ({ code, name: names.of(code) ?? code }))
  .sort((a,b) => a.name.localeCompare(b.name, 'en'))

export function WatchTerritoryPicker({ defaultRegion }: { defaultRegion?: string | null }) {
  const { override, country } = useWatchTerritory(defaultRegion)
  return (
    <div className="col-span-full mb-3 min-w-0 space-y-2">
      <label className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
        Watching from
        <select aria-label="Viewing country" value={override ? country : ''} onChange={e => chooseTerritory(e.target.value)}
          className="min-h-11 min-w-0 max-w-full rounded-lg border border-primary/30 bg-surface px-3 focus-visible:outline-2 focus-visible:outline-primary">
          <option value="">Use my region{defaultRegion ? ' (' + defaultRegion + ')' : ''}</option>
          {markets.map(m => <option key={m.code} value={m.code}>{m.name}</option>)}
        </select>
      </label>
      {country === 'GB' && <label className="flex items-center gap-2 text-sm text-ink">
        <input type="checkbox" className="size-5" checked={override === 'GB-ENG'} onChange={e => chooseTerritory(e.target.checked ? 'GB-ENG' : 'GB')} />
        England · include England-specific listings
      </label>}
      <p className="text-xs text-muted">Applies to viewing links on this browser. Your time zone and account stay the same.</p>
    </div>
  )
}
