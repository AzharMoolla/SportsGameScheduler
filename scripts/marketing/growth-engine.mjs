import { createClient } from '@supabase/supabase-js'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { BotLedger } from '../media-bot/detector.mjs'

// Deterministic, zero-LLM, zero-cookie growth & marketing engineering workflows for Silbo Sports:
// 1. Copy & social anti-slop / truthfulness linter (native deterministic replacement for unslop)
// 2. SEO & schedule-coverage gap auditor (live Supabase + dist/sitemap.xml)
// 3. High-intent audience discovery & F5Bot/community watch pack generator
// 4. Non-spam partnership research segment planner (community leagues, supporters' clubs, sim racing)
// 5. Privacy-first server-aggregate conversion funnel calculator (no client pixels or cookies)
// 6. Weekly performance & operations report generator

const BANNED_SLOP_PATTERNS = [
  { id: 'not_x_its_y', pattern: /\bit['’]?s not (?:just )?[^,.!?]{2,40},\s*it['’]?s\b/i, reason: 'Formulaic AI contrast ("It\'s not X, it\'s Y")' },
  { id: 'ai_buzzwords', pattern: /\b(delve|tapestry|game[\s-]changer|revolutioniz(?:e|ing)|unleash|elevate your|seamless(?:ly)?|supercharge|unlock the power)\b/i, reason: 'Generic AI marketing cliché' },
  { id: 'false_guarantee', pattern: /\b(guaranteed never to miss|100%\s+accurate|legally compliant|zero downtime)\b/i, reason: 'Unsubstantiated product/legal guarantee (violates Playbook)' },
  { id: 'live_billing_claim', pattern: /\b(subscribe today for \$|buy silbo fan now|start your paid trial now)\b/i, reason: 'Premature live checkout claim while public checkoutEnabled is false' },
]

export function lintCopyForSlop(text, { maxHashtags = 2 } = {}) {
  const content = String(text ?? '')
  const issues = []

  for (const rule of BANNED_SLOP_PATTERNS) {
    const match = content.match(rule.pattern)
    if (match) {
      issues.push({ ruleId: rule.id, snippet: match[0], reason: rule.reason })
    }
  }

  const hashtags = content.match(/(?:^|\s)#[A-Za-z0-9_]{2,}/g) ?? []
  if (hashtags.length > maxHashtags) {
    issues.push({
      ruleId: 'hashtag_wall',
      snippet: hashtags.map((h) => h.trim()).join(' '),
      reason: `Found ${hashtags.length} hashtags (max ${maxHashtags} allowed to prevent spam styling)`,
    })
  }

  if (/\[(?:COMPANY NAME|INSERT|TODO|TBD LINK)\]/i.test(content)) {
    issues.push({
      ruleId: 'placeholder_token',
      snippet: content.match(/\[(?:COMPANY NAME|INSERT|TODO|TBD LINK)\]/i)?.[0] ?? 'placeholder',
      reason: 'Unresolved template placeholder',
    })
  }

  return {
    ok: issues.length === 0,
    issueCount: issues.length,
    issues,
  }
}

function collectMarkdownFiles(dir) {
  if (!existsSync(dir)) return []
  const out = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...collectMarkdownFiles(full))
    else if (entry.name.endsWith('.md')) out.push(full)
  }
  return out
}

export function auditMarketingLibrary(rootDir = process.cwd()) {
  const socialDir = path.join(rootDir, 'marketing', 'social-media')
  const files = collectMarkdownFiles(socialDir)
  const results = files.map((file) => {
    const rel = path.relative(rootDir, file).replace(/\\/g, '/')
    const text = readFileSync(file, 'utf8')
    // Strip markdown headings (# Heading) before hashtag check so H1/H2 aren't misread as hashtags
    const withoutHeadings = text.replace(/^#{1,6}\s+.*$/gm, '')
    const check = lintCopyForSlop(withoutHeadings, { maxHashtags: 4 })
    return { file: rel, ...check }
  })
  return {
    filesChecked: results.length,
    cleanCount: results.filter((r) => r.ok).length,
    flagged: results.filter((r) => !r.ok),
  }
}

export function buildAudienceDiscoveryPack(upcomingSportsSummary = []) {
  // High-intent keywords where fans actively ask for calendar/timezone solutions (zero spam, utility-only)
  const f5botKeywords = [
    'sports calendar sync',
    'f1 calendar ics',
    'premier league calendar sync',
    'ufc card local time',
    'world cup 2026 schedule calendar',
    'stanza calendar alternative',
    'sync2cal',
    'fixtur.es',
    'nhl schedule ics',
    'champions league draw calendar',
  ]

  const activeHighVolume = upcomingSportsSummary
    .filter((s) => s.upcomingCount > 0)
    .sort((a, b) => b.upcomingCount - a.upcomingCount)
    .slice(0, 6)

  const contentHooks = [
    {
      trigger: 'Overseas timezone friction (early kickoffs / late main cards)',
      angle: 'Show 4-timezone start card + 1-click free .ics download on event page (no signup required)',
      targetRoutes: ['/sports/motorsport', '/sports/combat', '/sports/soccer'],
    },
    {
      trigger: 'League schedule drops & tournament knockout draws',
      angle: 'Publish single collapsed SCHEDULE DROP graphic linking directly to /leagues/:id calendar export',
      targetRoutes: ['/explore', '/exports'],
    },
    {
      trigger: 'Daylight Saving Time (DST) US vs UK/EU mismatch weeks (March & October/November)',
      angle: 'Highlight automatic local-timezone conversion when US and Europe shift clocks on different Sundays',
      targetRoutes: ['/my-schedule', '/how-it-works'],
    },
    {
      trigger: 'Local rec leagues, youth team parents & supporters clubs',
      angle: 'Free Custom Leagues (/custom-leagues) with shareable /s/:token links, arrive-early notes & Poster PNGs',
      targetRoutes: ['/custom-leagues', '/exports'],
    },
  ]

  return {
    f5botKeywords,
    activeLeadSports: activeHighVolume,
    contentHooks,
    participationPolicy:
      'Read-only monitoring only. Never auto-reply, never DM unsolicited links, and only participate manually as a transparent founder when a thread explicitly asks for a multi-sport schedule or calendar tool.',
  }
}

export function buildPartnershipResearchSegments() {
  return [
    {
      segment: 'Overseas Supporters Clubs (North American EPL / Champions League / Bundesliga pub groups)',
      painPoint: 'Weekly 7:30 AM / 10:00 AM kickoff confusion across ET/CT/PT and broadcaster changes (NBC/Peacock/Paramount+/Fubo).',
      silboWedge: 'Free club-specific schedule poster PNGs (/exports) + regional Where-to-Watch badges.',
      outreachRule: 'Manual 1:1 relationship building with public club organizers only; zero mass cold email.',
    },
    {
      segment: 'Community, Adult Rec & Youth Sports Coordinators',
      painPoint: 'Static PDF/spreadsheet schedules that break on phones and lack arrive-early / uniform notes.',
      silboWedge: 'Free Custom Leagues (/custom-leagues) with public share URL (/s/:token) and family fridge poster export.',
      outreachRule: 'Organic product showcase + downloadable template; verify minor-privacy rules before featuring youth clubs.',
    },
    {
      segment: 'Sim-Racing & Indie Esports Tournament Organizers',
      painPoint: 'International participants across 6+ timezones missing check-in and lobby start windows.',
      silboWedge: 'Custom league schedule share link converting every round to each viewer\'s local browser timezone.',
      outreachRule: 'Opt-in organizer directory & community showcases only.',
    },
  ]
}

/**
 * Privacy-first conversion calculator: consumes aggregate non-PII counts (zero cookies, zero
 * client tracking pixels, zero raw email addresses) to track real product utility and Fan readiness.
 */
export function computeConversionMetrics(snapshot = {}) {
  const safeNum = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null)
  const accounts = safeNum(snapshot.totalAccounts)
  const usersWithFollows = safeNum(snapshot.usersWithFollows)
  const activeCalendarFeeds = safeNum(snapshot.activeCalendarFeeds)
  const alertOptInUsers = safeNum(snapshot.alertOptInUsers)
  const sharedCustomLeagues = safeNum(snapshot.sharedCustomLeagues)
  const activeFanSubscribers = safeNum(snapshot.activeFanSubscribers)

  const rate = (num, den) => (num !== null && den !== null && den > 0 ? Number(((num / den) * 100).toFixed(1)) : null)

  return {
    trackingModel: 'server-side first-party operational aggregates (zero cookies, zero third-party analytics)',
    counts: {
      accounts,
      usersWithFollows,
      activeCalendarFeeds,
      alertOptInUsers,
      sharedCustomLeagues,
      activeFanSubscribers,
    },
    ratesPct: {
      followActivationPct: rate(usersWithFollows, accounts),
      calendarSyncAdoptionPct: rate(activeCalendarFeeds, accounts),
      alertOptInPct: rate(alertOptInUsers, accounts),
      paidFanConversionPct: rate(activeFanSubscribers, accounts),
    },
  }
}

export function analyzeSeoSurface(rootDir = process.cwd()) {
  const sitemapPath = path.join(rootDir, 'dist', 'sitemap.xml')
  if (!existsSync(sitemapPath)) {
    return {
      built: false,
      totalUrls: 0,
      breakdown: { static: 0, sports: 0, leagues: 0, teams: 0, events: 0, blog: 0 },
      recommendations: ['Run `npm run build` to generate dist/sitemap.xml before auditing indexable URLs.'],
    }
  }

  const xml = readFileSync(sitemapPath, 'utf8')
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
  const breakdown = { static: 0, sports: 0, leagues: 0, teams: 0, events: 0, blog: 0 }

  for (const url of locs) {
    if (url.includes('/sports/')) breakdown.sports += 1
    else if (url.includes('/leagues/')) breakdown.leagues += 1
    else if (url.includes('/teams/')) breakdown.teams += 1
    else if (url.includes('/events/')) breakdown.events += 1
    else if (url.includes('/blog')) breakdown.blog += 1
    else breakdown.static += 1
  }

  const recommendations = []
  if (breakdown.blog <= 2) {
    recommendations.push('Publish schedule-release & timezone utility guides (World Cup 2026 calendar sync, F1 2027 race times, Australian Open schedule drop) rather than generic sports news.')
  }
  if (breakdown.sports < 15) {
    recommendations.push('Include active secondary sport hubs (baseball, cricket, rugby, darts, snooker, esports, volleyball, handball) in static sportRoutes SEO generation.')
  }

  return {
    built: true,
    totalUrls: locs.length,
    breakdown,
    recommendations,
  }
}

function loadPublicSupabase(rootDir = process.cwd()) {
  const wranglerPath = path.join(rootDir, 'wrangler.jsonc')
  let url = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL ?? ''
  let key = process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? ''
  if ((!url || !key) && existsSync(wranglerPath)) {
    const text = readFileSync(wranglerPath, 'utf8')
    url ||= text.match(/"VITE_SUPABASE_URL"\s*:\s*"([^"]+)"/)?.[1] ?? ''
    key ||= text.match(/"VITE_SUPABASE_PUBLISHABLE_KEY"\s*:\s*"([^"]+)"/)?.[1] ?? ''
  }
  return { url, key }
}

async function fetchLiveCoverageSummary(rootDir = process.cwd()) {
  const { url, key } = loadPublicSupabase(rootDir)
  if (!url || !key) return []
  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  const nowIso = new Date().toISOString()
  const sportsKeys = [
    'soccer', 'basketball', 'hockey', 'golf', 'handball', 'motorsport', 'esports',
    'volleyball', 'american_football', 'rugby', 'cricket', 'baseball', 'snooker',
    'combat_sports', 'darts', 'tennis', 'athletics', 'cycling', 'olympic_sports',
  ]

  const rows = await Promise.all(
    sportsKeys.map(async (sportKey) => {
      const [{ count: upcomingCount, error: eventError }, { count: leagueCount, error: leagueError }] = await Promise.all([
        supabase
          .from('events')
          .select('id, sports!inner(key)', { count: 'exact', head: true })
          .eq('sports.key', sportKey)
          .eq('visibility', 'public').is('canonical_event_id', null)
          .neq('status', 'finished')
          .gte('starts_at', nowIso),
        supabase
          .from('leagues')
          .select('id, sports!inner(key)', { count: 'exact', head: true })
          .eq('sports.key', sportKey)
          .eq('is_public', true),
      ])
      if (eventError || leagueError) throw new Error(`Coverage query failed for ${sportKey}; refusing to report a data outage as zero fixtures.`)
      return { sportKey, upcomingCount: upcomingCount ?? 0, leagueCount: leagueCount ?? 0 }
    }),
  )
  return rows
}

export async function generateWeeklyReport({
  rootDir = process.cwd(),
  outDir = path.join(rootDir, '.cache', 'marketing'),
  conversionSnapshot = {},
} = {}) {
  const now = new Date()
  const dateTag = now.toISOString().slice(0, 10)
  const [coverage, seo, copyAudit] = await Promise.all([
    fetchLiveCoverageSummary(rootDir),
    Promise.resolve(analyzeSeoSurface(rootDir)),
    Promise.resolve(auditMarketingLibrary(rootDir)),
  ])

  const ledgerPath = path.join(rootDir, '.cache', 'media-bot', 'ledger.json')
  const ledger = new BotLedger(ledgerPath)
  const mKey = ledger.monthKey(now)
  const botUsage = ledger.state.monthlyUsage[mKey] ?? { spendUsd: 0, xPosts: 0, totalPosts: 0 }

  const discovery = buildAudienceDiscoveryPack(coverage)
  const partnerships = buildPartnershipResearchSegments()
  const conversions = computeConversionMetrics(conversionSnapshot)

  const totalUpcoming = coverage.reduce((acc, r) => acc + r.upcomingCount, 0)
  const standbySports = coverage.filter((r) => r.upcomingCount === 0).map((r) => r.sportKey)

  const md = [
    `# Silbo Sports — Weekly Growth & Operations Report (${dateTag})`,
    '',
    '## 1. Schedule Coverage & Data Health',
    `- **Total upcoming public fixtures:** ${totalUpcoming.toLocaleString('en-US')} across ${coverage.filter((c) => c.upcomingCount > 0).length}/${coverage.length} sport lanes`,
    `- **Active top lanes:** ${discovery.activeLeadSports.map((s) => `${s.sportKey} (${s.upcomingCount})`).join(', ') || 'n/a'}`,
    `- **Standby (0-fixture) lanes requiring schedule-drop watch:** ${standbySports.join(', ') || 'none'}`,
    '',
    '## 2. Automated Sports Media Bot & Spend Cap Status',
    `- **Month (${mKey}) recorded API cost estimate:** US$${botUsage.spendUsd.toFixed(2)} / US$${ledger.limits.monthlySpendCapUsd.toFixed(2)} local budget (0 LLM tokens used). Provider-side billing caps must be configured separately.`,
    `- **Month (${mKey}) X posts published:** ${botUsage.xPosts} / ${ledger.limits.monthlyXPostCap} cap (${botUsage.totalPosts} total cross-platform posts)`,
    `- **Pending retry queue items:** ${ledger.state.retryQueue.length}`,
    '',
    '## 3. SEO & Crawlable Surface Audit',
    `- **Sitemap built:** ${seo.built ? `Yes (${seo.totalUrls} indexable URLs)` : 'No (run npm run build)'}`,
    `- **URL breakdown:** ${seo.breakdown.static} static · ${seo.breakdown.sports} sport hubs · ${seo.breakdown.leagues} leagues · ${seo.breakdown.teams} teams · ${seo.breakdown.events} upcoming events · ${seo.breakdown.blog} blog guides`,
    ...seo.recommendations.map((rec) => `- **Action:** ${rec}`),
    '',
    '## 4. Marketing Copy Anti-Slop & Truthfulness Check',
    `- **Social library files audited:** ${copyAudit.filesChecked} (${copyAudit.cleanCount} clean, ${copyAudit.flagged.length} flagged)`,
    ...copyAudit.flagged.map((f) => `- **Flagged (${f.file}):** ${f.issues.map((i) => i.reason).join('; ')}`),
    '',
    '## 5. Privacy-First Conversion Snapshot (Server Aggregates, Zero Cookies)',
    `- **Tracking posture:** ${conversions.trackingModel}`,
    `- **Accounts / Follow activation / Active live feeds / Fan subscribers:** ${conversions.counts.accounts ?? 'pending admin export'} / ${conversions.ratesPct.followActivationPct ?? 'n/a'}% / ${conversions.counts.activeCalendarFeeds ?? 'n/a'} / ${conversions.counts.activeFanSubscribers ?? 'checkout gated'}`,
    '',
    '## 6. Next-Week High-Intent Schedule Hooks & Partnership Focus',
    ...discovery.contentHooks.map((h) => `- **${h.trigger}:** ${h.angle}`),
    `- **Priority partnership wedge:** ${partnerships[0].segment} — ${partnerships[0].silboWedge}`,
    '',
  ].join('\n')

  mkdirSync(outDir, { recursive: true })
  const mdPath = path.join(outDir, `weekly-report-${dateTag}.md`)
  const jsonPath = path.join(outDir, `weekly-report-${dateTag}.json`)
  const payload = { date: dateTag, totalUpcoming, standbySports, botUsage, seo, copyAudit, discovery, partnerships, conversions }
  writeFileSync(mdPath, md)
  writeFileSync(jsonPath, JSON.stringify(payload, null, 2))

  return { mdPath, jsonPath, payload }
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isDirectRun) {
  const taskArg = process.argv.find((a) => a.startsWith('--task='))?.split('=')[1] ?? 'weekly-report'
  if (taskArg === 'lint-copy') {
    const res = auditMarketingLibrary()
    console.log(`[silbo-growth] copy anti-slop check: ${res.cleanCount}/${res.filesChecked} files clean.`)
    for (const f of res.flagged) console.log(`  flagged ${f.file}:`, f.issues)
    if (res.flagged.length > 0 && process.argv.includes('--strict')) process.exit(1)
  } else if (taskArg === 'seo-audit') {
    const res = analyzeSeoSurface()
    console.log(`[silbo-growth] SEO surface: ${res.totalUrls} sitemap URLs`, res.breakdown)
    for (const r of res.recommendations) console.log(`  recommendation: ${r}`)
  } else {
    const { mdPath, payload } = await generateWeeklyReport()
    console.log(
      `[silbo-growth] weekly report written to ${mdPath} (${payload.totalUpcoming} upcoming fixtures, ${payload.seo.totalUrls} sitemap URLs, ${payload.copyAudit.cleanCount}/${payload.copyAudit.filesChecked} social docs clean).`,
    )
  }
}
