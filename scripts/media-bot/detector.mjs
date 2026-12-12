import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

// Zero-LLM event detection, newsworthiness filtering, bulk-import protection,
// source confidence gating, semantic deduplication, corrections, and rate/spend budgets.

export const DEFAULT_BOT_LIMITS = {
  minNewsworthinessScore: 65,
  minSourceConfidence: 0.72,
  bulkImportThreshold: 8,
  bulkImportWindowMs: 10 * 60_000,
  minRescheduleShiftMinutes: 30,
  maxCorrectionsPerEvent: 2,
  maxPostsPerHour: 3,
  maxPostsPerDay: 12,
  maxPostsPerSportPerDay: 4,
  minMinutesBetweenPosts: 15,
  monthlyXPostCap: 350,
  monthlySpendCapUsd: 0,
  maxRetries: 3,
}

const SOCCER_ONLY_TIER1_PATTERNS = [
  /uefa champions league|^champions league$/i,
  /^(?:english\s+)?premier league$/i,
  /^la\s?liga$|spanish la liga/i,
  /^(?:german\s+)?bundesliga$/i,
  /^(?:italian\s+)?serie a$/i,
  /^(?:french\s+)?ligue 1$/i,
]

const TIER1_LEAGUE_PATTERNS = [
  /(?:fifa\s+)?world cup/i,
  /^nba$|national basketball association/i,
  /^wnba$/i,
  /^nfl$|national football league/i,
  /^nhl$|national hockey league/i,
  /^mlb$|major league baseball/i,
  /^formula 1$|^formula one$/i,
  /^ufc$|ultimate fighting championship/i,
  /six nations|rugby world cup/i,
  /wimbledon|roland[\s-]garros|australian open|us open/i,
  /the masters|pga championship|open championship|ryder cup/i,
  /pdc world darts|world darts championship|pdc darts/i,
]

const TIER2_LEAGUE_PATTERNS = [
  /europa league|conference league|copa libertadores|mls|major league soccer|fa cup|copa del rey/i,
  /cfl|canadian football|ncaa|college football|march madness|euroleague/i,
  /pwhl|iihf/i,
  /motogp|indycar|nascar|formula e|wec|24 hours of le mans/i,
  /pfl|bellator|boxing|heavyweight|undisputed/i,
  /ipl|indian premier league|icc|ashes|t20 world cup/i,
  /pga tour|lpga|dp world tour/i,
  /world snooker|masters snooker|uk championship/i,
  /league of legends worlds|\blol worlds\b|valorant champions|the international|cs2 major|blast/i,
]

const MARQUEE_STAGE_PATTERNS = [
  /\b(world cup final|champions league final|super bowl|stanley cup|nba finals|world series|grand final|final)\b/i,
  /\b(semifinal|semi-final|quarterfinal|quarter-final|playoff|title fight|main event|undisputed)\b/i,
  /\b(grand prix - race|grand prix$|eprix$|daytona 500|indy 500|monaco grand prix)\b/i,
  /\b(opening match|season opener|draw|el clasico|derby)\b/i,
]

const PROVIDER_CONFIDENCE = {
  worldcup: 0.96,
  worldcup_json: 0.96,
  openf1: 0.94,
  cito: 0.93,
  reviewed_ics: 0.90,
  apisports_formula1: 0.88,
  apisports: 0.84,
  pandascore: 0.82,
  thesportsdb: 0.78,
  catalog: 0.75,
}

const PLACEHOLDER_PARTICIPANT_RE = /^(?:tbd|tbc|to be confirmed|to be determined|unknown|winner\b|loser\b|seed\b)/i

export function normalizeEntityToken(value) {
  return String(value ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

export function hasPlaceholderParticipants(event) {
  const title = String(event?.title ?? '').trim()
  if (!title) return true
  if (/\btbd\s*(?:vs\.?|v\.?|versus)\s*tbd\b/i.test(title)) return true
  const parts = title.split(/\s+(?:vs\.?|versus|v\.?)\s+/i)
  if (parts.length === 2 && parts.some((p) => PLACEHOLDER_PARTICIPANT_RE.test(p.trim()))) {
    return true
  }
  const participants = event?.participants ?? []
  if (participants.length > 0 && participants.some((p) => PLACEHOLDER_PARTICIPANT_RE.test(String(p?.name ?? '').trim()))) {
    return true
  }
  return false
}

export function isUtcMidnightIso(iso) {
  if (!iso) return false
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return false
  return (
    d.getUTCHours() === 0 &&
    d.getUTCMinutes() === 0 &&
    d.getUTCSeconds() === 0 &&
    d.getUTCMilliseconds() === 0
  )
}

export function computeSourceConfidence(event, context = {}) {
  const providerKey = String(event?.providerKey ?? event?.provider_key ?? '').toLowerCase()
  let score = PROVIDER_CONFIDENCE[providerKey] ?? 0.74

  if (typeof event?.spotlightConfidence === 'number') {
    score = Math.max(score, Math.min(0.99, event.spotlightConfidence / 100))
  }
  if (context.corroboratingSourcesCount && context.corroboratingSourcesCount >= 2) {
    score = Math.min(0.99, score + 0.1)
  }

  const certainty = String(event?.certainty ?? 'confirmed').toLowerCase()
  if (certainty === 'provisional') score -= 0.12
  if (certainty === 'watch_only') score -= 0.3

  const precision = String(event?.startsAtPrecision ?? event?.starts_at_precision ?? 'exact').toLowerCase()
  if (precision === 'month' || precision === 'window' || precision === 'unknown') {
    score -= 0.15
  }

  // Date-only 00:00Z timestamps shared across multiple sessions on the same UTC date (e.g.
  // TheSportsDB unconfirmed motorsport sessions) must not pass as confirmed kickoff clock times.
  if (context.duplicateMidnightCluster && !event?.startsAtTbd) {
    score -= 0.22
  }

  return Number(Math.max(0, Math.min(1, score)).toFixed(3))
}

export function classifyAnnouncementKind(event, change = null) {
  const sportKey = String(event?.sportKey ?? '').toLowerCase()
  const status = String(event?.status ?? 'scheduled').toLowerCase()
  const title = String(event?.title ?? '')
  const changeType = String(change?.changeType ?? change?.change_type ?? 'new_event').toLowerCase()

  if (status === 'cancelled' || status === 'postponed' || changeType === 'cancellation') {
    return 'rescheduled'
  }

  if (changeType === 'time_change') {
    const oldStart = change?.oldStartsAt ? new Date(change.oldStartsAt).getTime() : null
    const newStart = (change?.newStartsAt ?? event?.startsAt)
      ? new Date(change?.newStartsAt ?? event?.startsAt).getTime()
      : null
    if (
      oldStart &&
      newStart &&
      Number.isFinite(oldStart) &&
      Number.isFinite(newStart) &&
      Math.abs(newStart - oldStart) >= DEFAULT_BOT_LIMITS.minRescheduleShiftMinutes * 60_000
    ) {
      return 'rescheduled'
    }
    return null
  }

  if (changeType === 'time_set') {
    return 'time_confirmed'
  }

  if (changeType === 'participant_update') {
    const oldTitle = String(change?.oldTitle ?? '')
    if (/\btbd\b|\btbc\b|winner|seed/i.test(oldTitle) && !hasPlaceholderParticipants(event)) {
      return 'tournament_draw'
    }
    if (sportKey === 'combat_sports' && !hasPlaceholderParticipants(event)) {
      return 'fight_announcement'
    }
  }

  if (sportKey === 'combat_sports') {
    return 'fight_announcement'
  }

  if (sportKey === 'motorsport') {
    // Only headline Race / Sprint / Qualifying or full weekend announcements — avoid spamming FP1/FP2/FP3 individually.
    if (/\b(free practice|practice\s*[123]|\bfp[123]\b|warm[\s-]*up)\b/i.test(title)) {
      return null
    }
    return 'race_schedule'
  }

  if (/\b(draw|knockout|quarter-?final|semi-?final|round of 16)\b/i.test(title) && !hasPlaceholderParticipants(event)) {
    return 'tournament_draw'
  }

  return 'fixture_confirmed'
}

export function scoreNewsworthiness(event, kind, change = null) {
  if (!kind) return 0
  if (kind !== 'schedule_drop' && kind !== 'race_schedule' && hasPlaceholderParticipants(event)) {
    return 0
  }

  const leagueName = String(event?.leagueName ?? '')
  const sportKey = String(event?.sportKey ?? '').toLowerCase()
  const title = String(event?.title ?? '')
  let score = 35

  const isSoccerTier1 =
    sportKey === 'soccer' && SOCCER_ONLY_TIER1_PATTERNS.some((re) => re.test(leagueName) || re.test(title))
  if (isSoccerTier1 || TIER1_LEAGUE_PATTERNS.some((re) => re.test(leagueName) || re.test(title))) {
    score += 34
  } else if (TIER2_LEAGUE_PATTERNS.some((re) => re.test(leagueName) || re.test(title))) {
    score += 20
  }

  if (MARQUEE_STAGE_PATTERNS[0].test(title)) score += 20
  else if (MARQUEE_STAGE_PATTERNS[1].test(title)) score += 14
  else if (MARQUEE_STAGE_PATTERNS[2].test(title)) score += 12
  else if (MARQUEE_STAGE_PATTERNS[3].test(title)) score += 8

  if (typeof event?.globalImportance === 'number') {
    score = Math.max(score, Math.round(event.globalImportance * 0.9))
  }

  if (kind === 'fight_announcement' && (event?.boutsCount >= 3 || /\bvs\.?\b/i.test(title))) {
    score += 10
  }
  if (kind === 'tournament_draw') score += 10
  if (kind === 'rescheduled') score += 8
  if (kind === 'time_confirmed') score += 5
  if (kind === 'schedule_drop') score += 18

  // Require a valid future date for routine announcements
  if (kind !== 'fight_announcement' && kind !== 'tournament_draw' && !event?.startsAt) {
    score -= 30
  }

  if (change?.isCorrection) {
    score = Math.max(score, 75)
  }

  return Math.max(0, Math.min(100, Math.round(score)))
}

export function buildSemanticFingerprint(candidate) {
  const sport = normalizeEntityToken(candidate.sportKey)
  const league = normalizeEntityToken(candidate.leagueName)
  const participants = (candidate.participants ?? [])
    .map((p) => normalizeEntityToken(p.name ?? p))
    .filter(Boolean)
    .sort()
  const matchupKey = participants.length >= 2 ? participants.join('::') : normalizeEntityToken(candidate.title)
  const startMs = candidate.startsAt ? new Date(candidate.startsAt).getTime() : 0
  // Bucket to 30-minute intervals so minor 5-minute provider drift doesn't double-post as a brand new event
  const bucketedStart = startMs > 0 ? Math.round(startMs / (30 * 60_000)) : 'tbd'
  const status = normalizeEntityToken(candidate.status ?? 'scheduled')
  const raw = `${candidate.kind}|${sport}|${league}|${matchupKey}|${bucketedStart}|${status}`
  return crypto.createHash('sha256').update(raw).digest('hex').slice(0, 24)
}

export function buildCanonicalEntityKey(event) {
  const sport = normalizeEntityToken(event.sportKey)
  const league = normalizeEntityToken(event.leagueName)
  const participants = (event.participants ?? [])
    .map((p) => normalizeEntityToken(p.name ?? p))
    .filter(Boolean)
    .sort()
  const matchupKey = participants.length >= 2 ? participants.join('::') : normalizeEntityToken(event.title)
  // Group by calendar week so two fixtures months apart stay distinct while same-week reschedules match
  const weekBucket = event.startsAt ? Math.floor(new Date(event.startsAt).getTime() / (10 * 86_400_000)) : 'tbd'
  return `${sport}|${league}|${matchupKey}|${weekBucket}`
}

/**
 * Collapses bulk provider hydration bursts (>= bulkImportThreshold new_event items for the same
 * league inside bulkImportWindowMs) into a single `schedule_drop` announcement so hydration jobs
 * never flood social feeds.
 */
export function collapseBulkImports(rawItems, limits = DEFAULT_BOT_LIMITS) {
  const threshold = limits.bulkImportThreshold ?? DEFAULT_BOT_LIMITS.bulkImportThreshold
  const windowMs = limits.bulkImportWindowMs ?? DEFAULT_BOT_LIMITS.bulkImportWindowMs

  const newByLeague = new Map()
  const passthrough = []

  for (const item of rawItems) {
    const changeType = String(item.change?.changeType ?? 'new_event').toLowerCase()
    const leagueKey = `${normalizeEntityToken(item.event.sportKey)}::${normalizeEntityToken(item.event.leagueName)}`
    if (changeType === 'new_event' && item.event.leagueName) {
      const list = newByLeague.get(leagueKey) ?? []
      list.push(item)
      newByLeague.set(leagueKey, list)
    } else {
      passthrough.push(item)
    }
  }

  const collapsed = [...passthrough]

  for (const [, items] of newByLeague.entries()) {
    if (items.length < threshold) {
      collapsed.push(...items)
      continue
    }
    const timestamps = items
      .map((i) => (i.change?.createdAt ? new Date(i.change.createdAt).getTime() : Date.now()))
      .sort((a, b) => a - b)
    const span = timestamps[timestamps.length - 1] - timestamps[0]
    if (span <= windowMs) {
      const validEvents = items
        .map((i) => i.event)
        .filter((e) => !hasPlaceholderParticipants(e))
        .sort((a, b) => new Date(a.startsAt ?? 0).getTime() - new Date(b.startsAt ?? 0).getTime())
      if (!validEvents.length) continue
      const first = validEvents[0]
      const last = validEvents[validEvents.length - 1]
      collapsed.push({
        isBulkDrop: true,
        bulkCount: validEvents.length,
        sampleEvents: validEvents.slice(0, 5),
        windowEndStartsAt: last.startsAt,
        event: {
          ...first,
          id: first.leagueId ? `league-drop-${first.leagueId}` : first.id,
          title: `${first.leagueName} schedule update (${validEvents.length} fixtures)`,
        },
        change: {
          changeType: 'schedule_drop',
          createdAt: new Date(timestamps[timestamps.length - 1]).toISOString(),
        },
      })
    } else {
      collapsed.push(...items)
    }
  }

  return collapsed
}

export class BotLedger {
  constructor(stateFilePath, limits = {}) {
    this.stateFilePath = stateFilePath
    this.limits = { ...DEFAULT_BOT_LIMITS, ...limits }
    this.state = this._load()
  }

  _defaultState() {
    return {
      version: 1,
      lastWatermarkIso: null,
      fingerprints: {},
      publishedEntities: {},
      postHistory: [],
      retryQueue: [],
      monthlyUsage: {},
    }
  }

  _load() {
    if (!this.stateFilePath || !fs.existsSync(this.stateFilePath)) {
      return this._defaultState()
    }
    try {
      const parsed = JSON.parse(fs.readFileSync(this.stateFilePath, 'utf8'))
      if (!parsed || parsed.version !== 1 || !parsed.fingerprints || !parsed.publishedEntities || !Array.isArray(parsed.postHistory) || !Array.isArray(parsed.retryQueue) || !parsed.monthlyUsage) {
        throw new Error('Invalid ledger schema')
      }
      return { ...this._defaultState(), ...parsed }
    } catch {
      throw new Error('Media ledger is unreadable; restore it before publishing to avoid duplicate posts.')
    }
  }

  save() {
    if (!this.stateFilePath) return
    fs.mkdirSync(path.dirname(this.stateFilePath), { recursive: true })
    const temporary = `${this.stateFilePath}.${process.pid}.tmp`
    fs.writeFileSync(temporary, JSON.stringify(this.state, null, 2))
    fs.renameSync(temporary, this.stateFilePath)
  }

  monthKey(now = new Date()) {
    return now.toISOString().slice(0, 7)
  }

  hasFingerprint(fingerprint) {
    return Boolean(this.state.fingerprints[fingerprint])
  }

  inspectCorrection(event, fingerprint) {
    if (this.hasFingerprint(fingerprint)) {
      return { duplicate: true, isCorrection: false }
    }
    const entityKey = buildCanonicalEntityKey(event)
    const prior = this.state.publishedEntities[entityKey] ?? this.state.publishedEntities[event.id]
    if (!prior) {
      return { duplicate: false, isCorrection: false }
    }

    const correctionsSoFar = prior.correctionsCount ?? 0
    if (correctionsSoFar >= this.limits.maxCorrectionsPerEvent) {
      return { duplicate: true, isCorrection: false, suppressedReason: 'max_corrections_reached' }
    }

    const oldStart = prior.startsAt ? new Date(prior.startsAt).getTime() : null
    const newStart = event.startsAt ? new Date(event.startsAt).getTime() : null
    const statusChanged = prior.status !== event.status && ['postponed', 'cancelled'].includes(String(event.status))
    const venueChanged = Boolean(prior.venue && event.venue && prior.venue !== event.venue)
    const timeShifted =
      oldStart !== null &&
      newStart !== null &&
      Math.abs(newStart - oldStart) >= this.limits.minRescheduleShiftMinutes * 60_000

    if (!statusChanged && !venueChanged && !timeShifted) {
      return { duplicate: true, isCorrection: false }
    }

    const reasons = []
    if (statusChanged) reasons.push(`status now ${event.status}`)
    if (timeShifted) reasons.push('start time updated')
    if (venueChanged) reasons.push(`venue moved to ${event.venue}`)

    return {
      duplicate: false,
      isCorrection: true,
      previousPostId: prior.postId ?? null,
      oldStartsAt: prior.startsAt ?? null,
      changeSummary: reasons.join(', '),
    }
  }

  canPublish(sportKey, { platform = 'x', estimatedCostUsd = 0, now = new Date() } = {}) {
    const nowMs = now.getTime()
    const hourAgo = nowMs - 3600_000
    const dayAgo = nowMs - 86_400_000
    const recent = this.state.postHistory.filter((p) => new Date(p.publishedAt).getTime() >= dayAgo)

    if (recent.length >= this.limits.maxPostsPerDay) {
      return { allowed: false, reason: 'daily_post_limit_reached' }
    }

    const lastHour = recent.filter((p) => new Date(p.publishedAt).getTime() >= hourAgo)
    if (lastHour.length >= this.limits.maxPostsPerHour) {
      return { allowed: false, reason: 'hourly_post_limit_reached' }
    }

    const latestPost = recent[recent.length - 1]
    if (latestPost) {
      const minsSinceLast = (nowMs - new Date(latestPost.publishedAt).getTime()) / 60_000
      if (minsSinceLast < this.limits.minMinutesBetweenPosts) {
        return { allowed: false, reason: 'min_spacing_not_elapsed' }
      }
    }

    if (sportKey && sportKey !== 'multi') {
      const sportToday = recent.filter((p) => p.sportKey === sportKey)
      if (sportToday.length >= this.limits.maxPostsPerSportPerDay) {
        return { allowed: false, reason: 'sport_daily_limit_reached' }
      }
    }

    const mKey = this.monthKey(now)
    const usage = this.state.monthlyUsage[mKey] ?? { spendUsd: 0, xPosts: 0, totalPosts: 0 }
    if (estimatedCostUsd > 0 && usage.spendUsd + estimatedCostUsd > this.limits.monthlySpendCapUsd) {
      return { allowed: false, reason: 'monthly_api_spend_cap_exceeded' }
    }
    if (platform === 'x' && usage.xPosts >= this.limits.monthlyXPostCap) {
      return { allowed: false, reason: 'monthly_x_post_cap_reached' }
    }

    return { allowed: true }
  }

  recordPublished(candidate, result = {}, now = new Date()) {
    const iso = now.toISOString()
    this.state.fingerprints[candidate.fingerprint] = {
      eventId: candidate.event.id,
      kind: candidate.kind,
      recordedAt: iso,
    }

    const entityKey = buildCanonicalEntityKey(candidate.event)
    const existing = this.state.publishedEntities[entityKey] ?? this.state.publishedEntities[candidate.event.id]
    const entityRecord = {
      eventId: candidate.event.id,
      title: candidate.event.title,
      startsAt: candidate.event.startsAt ?? null,
      status: candidate.event.status ?? 'scheduled',
      venue: candidate.event.venue ?? null,
      postId: result.postId ?? existing?.postId ?? null,
      correctionsCount: (existing?.correctionsCount ?? 0) + (candidate.isCorrection ? 1 : 0),
      updatedAt: iso,
    }
    this.state.publishedEntities[entityKey] = entityRecord
    this.state.publishedEntities[candidate.event.id] = entityRecord

    if (!result.dryRun) {
      this.state.postHistory.push({
        fingerprint: candidate.fingerprint,
        eventId: candidate.event.id,
        sportKey: candidate.event.sportKey ?? 'multi',
        kind: candidate.kind,
        platforms: result.platforms ?? ['x'],
        postId: result.postId ?? null,
        publishedAt: iso,
      })
      // Bound history to last 500 posts
      if (this.state.postHistory.length > 500) {
        this.state.postHistory = this.state.postHistory.slice(-500)
      }

      const mKey = this.monthKey(now)
      const usage = this.state.monthlyUsage[mKey] ?? { spendUsd: 0, xPosts: 0, totalPosts: 0 }
      usage.totalPosts += 1
      if ((result.platforms ?? ['x']).includes('x')) usage.xPosts += 1
      usage.spendUsd = Number((usage.spendUsd + (result.costUsd ?? 0)).toFixed(4))
      this.state.monthlyUsage[mKey] = usage
    }
  }

  enqueueRetry(payload, errorMsg, now = new Date()) {
    const existingIdx = this.state.retryQueue.findIndex((item) => item.fingerprint === payload.fingerprint)
    const attempts = existingIdx >= 0 ? this.state.retryQueue[existingIdx].attempts + 1 : 1
    if (attempts > this.limits.maxRetries) {
      if (existingIdx >= 0) this.state.retryQueue[existingIdx].exhausted = true
      return { queued: false, reason: 'max_retries_exceeded', attempts }
    }
    const backoffMinutes = [5, 20, 60][Math.min(attempts - 1, 2)]
    const nextAttemptAt = new Date(now.getTime() + backoffMinutes * 60_000).toISOString()
    const entry = {
      fingerprint: payload.fingerprint,
      candidate: payload,
      attempts,
      lastError: String(errorMsg).slice(0, 240),
      nextAttemptAt,
    }
    if (existingIdx >= 0) this.state.retryQueue[existingIdx] = entry
    else this.state.retryQueue.push(entry)
    return { queued: true, attempts, nextAttemptAt }
  }

  dueRetries(now = new Date()) {
    const nowMs = now.getTime()
    return this.state.retryQueue.filter((item) => !item.exhausted && new Date(item.nextAttemptAt).getTime() <= nowMs)
  }

  clearRetry(fingerprint) {
    this.state.retryQueue = this.state.retryQueue.filter((item) => item.fingerprint !== fingerprint)
  }
}

export function evaluateCandidates(rawItems, ledger, options = {}) {
  const limits = { ...DEFAULT_BOT_LIMITS, ...(ledger?.limits ?? {}), ...options }
  const collapsed = collapseBulkImports(rawItems, limits)

  // Detect duplicate midnight-UTC timestamps inside the same league+date
  const midnightByLeagueDate = new Map()
  for (const item of collapsed) {
    const iso = item.event?.startsAt
    if (!item.event?.startsAtTbd && item.event?.startsAtPrecision !== 'exact' && isUtcMidnightIso(iso)) {
      const k = `${normalizeEntityToken(item.event.leagueName)}|${new Date(iso).toISOString().slice(0, 10)}`
      midnightByLeagueDate.set(k, (midnightByLeagueDate.get(k) ?? 0) + 1)
    }
  }

  const accepted = []
  const rejected = []

  for (const item of collapsed) {
    const event = item.event
    const iso = event?.startsAt
    const midnightKey =
      iso && !event.startsAtTbd && event.startsAtPrecision !== 'exact' && isUtcMidnightIso(iso)
        ? `${normalizeEntityToken(event.leagueName)}|${new Date(iso).toISOString().slice(0, 10)}`
        : null
    const duplicateMidnightCluster = midnightKey ? (midnightByLeagueDate.get(midnightKey) ?? 0) > 1 : false

    const kind = item.isBulkDrop ? 'schedule_drop' : classifyAnnouncementKind(event, item.change)
    if (!kind) {
      rejected.push({ eventId: event.id, title: event.title, reason: 'unnewsworthy_kind' })
      continue
    }

    const confidence = computeSourceConfidence(event, {
      duplicateMidnightCluster,
      corroboratingSourcesCount: event.corroboratingSourcesCount ?? 1,
    })
    if (confidence < limits.minSourceConfidence) {
      rejected.push({ eventId: event.id, title: event.title, reason: 'low_source_confidence', confidence })
      continue
    }

    const preliminaryCandidate = {
      kind,
      sportKey: event.sportKey,
      leagueName: event.leagueName,
      title: event.title,
      participants: event.participants,
      startsAt: event.startsAt,
      status: event.status,
    }
    const fingerprint = buildSemanticFingerprint(preliminaryCandidate)
    const correction = ledger ? ledger.inspectCorrection(event, fingerprint) : { duplicate: false, isCorrection: false }
    if (correction.duplicate) {
      rejected.push({
        eventId: event.id,
        title: event.title,
        reason: correction.suppressedReason ?? 'duplicate_fingerprint',
      })
      continue
    }

    const finalKind = correction.isCorrection ? 'rescheduled' : kind
    const score = scoreNewsworthiness(event, finalKind, {
      ...item.change,
      isCorrection: correction.isCorrection,
    })
    if (score < limits.minNewsworthinessScore) {
      rejected.push({ eventId: event.id, title: event.title, reason: 'below_newsworthiness_threshold', score })
      continue
    }

    accepted.push({
      fingerprint,
      kind: finalKind,
      score,
      confidence,
      isCorrection: correction.isCorrection,
      previousPostId: correction.previousPostId ?? null,
      changeSummary: correction.changeSummary ?? null,
      oldStartsAt: correction.oldStartsAt ?? item.change?.oldStartsAt ?? null,
      isBulkDrop: Boolean(item.isBulkDrop),
      bulkCount: item.bulkCount ?? null,
      sampleEvents: item.sampleEvents ?? null,
      timeTbd: Boolean(event.startsAtTbd || duplicateMidnightCluster || !event.startsAt),
      event,
    })
  }

  accepted.sort((a, b) => b.score - a.score || b.confidence - a.confidence)
  return { accepted, rejected }
}
