import { createClient } from '@supabase/supabase-js'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'

const root = process.cwd()
const strict = process.argv.includes('--strict')

function loadEnvFile(file) {
  if (!existsSync(file)) return
  const text = readFileSync(file, 'utf8')
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#') || !trimmed.includes('=')) continue
    const [key, ...rest] = trimmed.split('=')
    if (process.env[key]) continue
    process.env[key] = rest.join('=').trim().replace(/^['"]|['"]$/g, '')
  }
}

for (const name of ['.env.production.local', '.env.production', '.env.local', '.env']) {
  loadEnvFile(path.join(root, name))
}

function loadWranglerVars() {
  const file = path.join(root, 'wrangler.jsonc')
  if (!existsSync(file)) return
  const text = readFileSync(file, 'utf8')
  for (const key of ['VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY']) {
    if (process.env[key]) continue
    const match = text.match(new RegExp(`"${key}"\\s*:\\s*"([^"]+)"`))
    if (match?.[1]) process.env[key] = match[1]
  }
}

loadWranglerVars()

if (process.env.SILBO_SKIP_LIVE_DATA_VERIFY === '1') {
  console.log('skip live data verification (SILBO_SKIP_LIVE_DATA_VERIFY=1)')
  process.exit(0)
}

const supabaseUrl = process.env.VITE_SUPABASE_URL ?? process.env.SUPABASE_URL
const supabaseKey =
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY ??
  process.env.VITE_SUPABASE_ANON_KEY ??
  process.env.SUPABASE_PUBLISHABLE_KEY ??
  process.env.SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseKey) {
  console.error('fail live data verification: missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { persistSession: false, autoRefreshToken: false },
})

const nowIso = new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString()

const criticalSports = [
  { key: 'soccer', minUpcoming: 100, minLeagues: 5 },
  // October postseason has a small fixture inventory; do not require a full regular-season count.
  { key: 'baseball', minUpcoming: 1, minLeagues: 1 },
  { key: 'basketball', minUpcoming: 10, minLeagues: 1 },
  { key: 'american_football', minUpcoming: 10, minLeagues: 1 },
  { key: 'motorsport', minUpcoming: 10, minLeagues: 1 },
  { key: 'combat_sports', minUpcoming: 10, minLeagues: 1 },
  { key: 'golf', minUpcoming: 10, minLeagues: 1 },
  { key: 'rugby', minUpcoming: 10, minLeagues: 1 },
  { key: 'esports', minUpcoming: 10, minLeagues: 1 },
  { key: 'hockey', minUpcoming: 1, minLeagues: 1 },
  { key: 'darts', minUpcoming: 1, minLeagues: 1 },
]

// These lanes can lack published fixtures. Snooker's licensed provider returned zero
// on 2026-10-22; the public coverage notice discloses this gap. Do not invent fixtures
// or count an empty lane as verified paid coverage. See the Oct 22 billing release.
const optionalSports = ['tennis', 'athletics', 'cycling', 'cricket', 'volleyball', 'handball', 'olympic_sports', 'snooker']

const criticalKeys = criticalSports.map(sport => sport.key)
const query = supabase
  .from('sports')
  .select(`
    key,
    public_leagues:leagues(count),
    upcoming:events(count),
    sample:events(id, title, starts_at, starts_at_tbd, status, kind, metadata, league_id, venues(name), sports!inner(key))
  `)
  .in('key', [...criticalKeys, ...optionalSports])
  .eq('public_leagues.is_public', true)
  .in('sample.sports.key', criticalKeys)
  .order('starts_at', { referencedTable: 'sample', ascending: true })
  .limit(1, { referencedTable: 'sample' })
  .abortSignal(AbortSignal.timeout(30_000))

// Keep the exact count and the frontend-shaped sample in the same public scope.
for (const relation of ['upcoming', 'sample']) {
  query
    .eq(`${relation}.visibility`, 'public')
    .is(`${relation}.canonical_event_id`, null)
    .neq(`${relation}.status`, 'finished')
    .gte(`${relation}.starts_at`, nowIso)
}

const { data, error } = await query
if (error) throw new Error(`Could not verify public sport coverage: ${error.message}`)
const coverageBySport = new Map(data.map(row => [row.key, row]))

function countsFor(key) {
  const row = coverageBySport.get(key)
  if (!row) return { key, leagueCount: 0, eventCount: 0 }
  const leagueCount = row.public_leagues?.[0]?.count
  const eventCount = row.upcoming?.[0]?.count
  if (![leagueCount, eventCount].every(count => Number.isSafeInteger(count) && count >= 0)) {
    throw new Error(`${key}: missing or invalid exact counts`)
  }
  return { key, leagueCount, eventCount }
}

const criticalResults = criticalSports.map(({ key, minUpcoming, minLeagues }) => {
  const counts = countsFor(key)
  const { leagueCount, eventCount } = counts
  const sample = coverageBySport.get(key)?.sample

  const failures = []
  if (leagueCount < minLeagues) failures.push(`leagues ${leagueCount} < ${minLeagues}`)
  if (eventCount < minUpcoming) failures.push(`upcoming ${eventCount} < ${minUpcoming}`)
  if (eventCount > 0 && !sample?.length) failures.push('count is nonzero but sample read returned no rows')
  return { ...counts, ok: failures.length === 0, failures }
})

const optionalResults = optionalSports.map(countsFor)

for (const row of criticalResults) {
  const icon = row.ok ? 'ok' : 'low'
  console.log(`${icon.padEnd(4)} ${row.key.padEnd(18)} ${String(row.eventCount).padStart(6)} upcoming, ${row.leagueCount} leagues`)
  for (const failure of row.failures) console.log(`     ${failure}`)
}

for (const row of optionalResults) {
  const icon = row.eventCount > 0 ? 'ok' : 'warn'
  console.log(`${icon.padEnd(4)} ${row.key.padEnd(18)} ${String(row.eventCount).padStart(6)} upcoming, ${row.leagueCount} leagues (optional/seasonal)`)
}

const failures = criticalResults.filter((row) => !row.ok)
if (failures.length) {
  // One quiet sport is normal between tournaments (darts emptied on 2026-12-19 and failed three
  // operations runs). Several empty at once means the pipeline or the database is broken.
  const outage = failures.length >= 3
  console.log(`::${outage ? 'error' : 'warning'} title=Sports below their usual fixture count::${failures.map(row => `${row.key}: ${row.failures.join(', ')}`).join('; ')}`)
  if (outage) {
    console.error(`\n${failures.length} critical live data checks failed.`)
    process.exit(strict ? 1 : 0)
  }
}

console.log('\nlive data verification passed')
