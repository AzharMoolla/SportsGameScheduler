import { effectiveTimeZone } from '../../supabase/functions/_shared/civil-time'
import { inScheduleRange, isUpcomingScheduleEvent } from '../lib/scheduleRange'
import {
  BellRing,
  CalendarCheck,
  CalendarDays,
  ChevronLeft,
  Copy,
  Download,
  FileImage,
  FileSpreadsheet,
  Info,
  ListFilter,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Share2,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { useAppState } from '../app/state-context'
import { AlertOptInNudge } from '../components/AlertOptInNudge'
import { CityPicker } from '../components/CityPicker'
import { Button, LinkButton, EmptyState, Panel, PanelHeading } from '../components/ui'
import { filterMatchesForTeams, useMatches } from '../data/liveMatches'
import { usePersonalEvents as useMyEvents } from '../data/personalSchedule'
import { eventToMatch } from '../lib/scheduleAdapter'
import type { Match } from '../domain/match'
import { getSavedMatchKeys } from '../lib/store'
import { brand, exportFilename } from '../domain/brand'
import { cityLabelFor } from '../lib/cities'
import { copyToClipboard, downloadBlob } from '../lib/clipboard'
import { buildExportAdvice, type ExportAdvice, type ExportAdviceMethod } from '../lib/exportAdvice'
import { createMultiSportIcsBlob, sportEmoji } from '../lib/ics'
import { t } from '../lib/i18n'
import { createMultiSportNotesText, createNotesText } from '../lib/notes'
import { MAX_EVENTS_BY_TEMPLATE, paginateEvents, type ExportTemplate } from '../lib/paginate'
import { canvasToJpegPage, createPdfBlobFromImages } from '../lib/pdf'
import { canvasToBlob, createScheduleCanvas, type PosterVariant } from '../lib/poster'
import { createScheduleCsv, exportCompletionMessage } from '../lib/scheduleExports'
import { displayTimeOptions, formatLongDate, formatTime } from '../lib/time'
import { useNow } from '../lib/useNow'
import { CalendarFeedsPage } from './CalendarFeeds'

type RangeKey = 'all' | 'today' | 'weekend' | 'week'
type GuidedFlowId = 'calendar' | 'download' | 'reminders' | 'settings'
type FlowState = { flowId: GuidedFlowId | null; stepIndex: number; answers: Record<string, string> }
type StepOption = { id: string; label: string; description?: string; recommended?: boolean }
type FlowStep = { id: string; question: string; options?: StepOption[]; final?: boolean }
type FlowConfig = { title: string; steps: FlowStep[] }
type ReviewTargetType = 'team' | 'league' | 'competitor' | 'event' | 'custom_league'
type ReviewPick = { targetType: ReviewTargetType; targetId: string; label: string; group: string; count: number }
type PreviewItem = {
  id: string
  title: string
  subtitle: string
  startsAt: Date | null
  startsAtTbd?: boolean
  venue: string
  sportKey: string
  searchable: string
  match?: Match
}

const REVIEW_PAGE_SIZE = 8
const REVIEW_SPORT_ICONS: Record<string, string> = {
  american_football: '🏈',
  athletics: '🏃',
  baseball: '⚾',
  basketball: '🏀',
  combat_sports: '🥊',
  cricket: '🏏',
  cycling: '🚴',
  darts: '🎯',
  esports: '🎮',
  golf: '⛳',
  handball: '🤾',
  hockey: '🏒',
  motorsport: '🏎️',
  olympic_sports: '🏅',
  rugby: '🏉',
  snooker: '🎱',
  soccer: '⚽',
  tennis: '🎾',
  volleyball: '🏐',
}

function reviewSportGroupLabel(sportKey: string | null | undefined) {
  if (!sportKey) return null
  const words = sportKey.replace(/_/g, ' ')
  const label = words.replace(/\b\w/g, (char) => char.toUpperCase())
  return `${REVIEW_SPORT_ICONS[sportKey] ?? sportEmoji(sportKey)} ${label}`
}

const ranges: Array<{ key: RangeKey; labelKey: string }> = [
  { key: 'all', labelKey: 'schedule.range.all' },
  { key: 'today', labelKey: 'schedule.range.today' },
  { key: 'weekend', labelKey: 'schedule.range.weekend' },
  { key: 'week', labelKey: 'schedule.range.week' },
]

const templates: Array<{ key: ExportTemplate; labelKey: string; hint: string }> = [
  { key: 'story', labelKey: 'export.template.story', hint: '7 events/page' },
  { key: 'poster', labelKey: 'export.template.poster', hint: '9 events/page' },
  { key: 'compact', labelKey: 'export.template.compact', hint: '12 events/page' },
  { key: 'family', labelKey: 'export.template.family', hint: '6 events/page' },
]

const guidedFlows: Record<GuidedFlowId, FlowConfig> = {
  calendar: {
    title: 'Add to calendar',
    steps: [
      {
        id: 'calendar_update_mode',
        question: 'How should your calendar stay updated?',
        options: [
          {
            id: 'live_subscription',
            label: 'Keep it updated automatically',
            description: 'Best if match details, TBD teams, or times may change.',
            recommended: true,
          },
          {
            id: 'one_time_import',
            label: 'Add these matches once',
            description: 'Creates calendar events now, but future changes may not update.',
          },
        ],
      },
      {
        id: 'calendar_scope',
        question: 'What should be included?',
        options: [
          { id: 'all_saved', label: 'All saved matches', description: 'Everything you follow in My Schedule.', recommended: true },
          { id: 'visible_matches', label: 'Visible matches', description: 'Only the schedule currently shown on this page.' },
        ],
      },
      {
        id: 'calendar_provider',
        question: 'Which calendar do you use?',
        options: [
          { id: 'google', label: 'Google Calendar' },
          { id: 'apple', label: 'Apple Calendar' },
          { id: 'outlook', label: 'Outlook' },
          { id: 'other', label: 'Other calendar app' },
        ],
      },
      { id: 'calendar_confirm', question: 'Ready to add your schedule', final: true },
    ],
  },
  download: {
    title: 'Download',
    steps: [
      {
        id: 'download_intent',
        question: 'What do you need this for?',
        options: [
          {
            id: 'calendar_import',
            label: 'Track it in a calendar',
            description: 'Best format: ICS. Adds the schedule to your calendar app.',
            recommended: true,
          },
          { id: 'edit_spreadsheet', label: 'Edit in a spreadsheet', description: 'Recommended format: CSV.' },
          { id: 'print_or_save', label: 'Download a polished PDF', description: 'Branded pages ready to save, print, or send.' },
          { id: 'share_copy', label: 'Send to someone', description: 'Use text first; image export is available as a backup.' },
        ],
      },
      {
        id: 'download_scope',
        question: 'What should it include?',
        options: [
          { id: 'all_saved', label: 'All saved matches', recommended: true },
          { id: 'visible_matches', label: 'Visible matches' },
        ],
      },
      { id: 'download_confirm', question: 'Ready to download', final: true },
    ],
  },
  reminders: {
    title: 'Reminders',
    steps: [
      {
        id: 'reminder_scope',
        question: 'What should we remind you about?',
        options: [
          { id: 'all_saved', label: 'All saved matches', recommended: true },
          { id: 'visible_matches', label: 'Visible matches' },
        ],
      },
      {
        id: 'reminder_timing',
        question: 'When should reminders arrive?',
        options: [
          { id: '15_minutes', label: '15 minutes before' },
          { id: '1_hour', label: '1 hour before', recommended: true },
          { id: '1_day', label: '1 day before' },
        ],
      },
      { id: 'reminder_confirm', question: 'Download a calendar with reminders', final: true },
    ],
  },
  settings: {
    title: 'Schedule settings',
    steps: [{ id: 'settings_confirm', question: 'Tune how your schedule displays', final: true }],
  },
}

function dateRangeLabel(dates: Array<{ date: Date; dateOnly?: boolean }>, timeZone: string, locale?: string | null, hour12?: boolean | null) {
  if (dates.length === 0) return 'No scheduled dates yet'
  const sorted = [...dates].sort((a, b) => a.date.getTime() - b.date.getTime())
  const first = sorted[0]
  const last = sorted[sorted.length - 1]
  const options = displayTimeOptions(locale, hour12)
  const label = (value: typeof first) => formatLongDate(value.date, value.dateOnly ? 'UTC' : timeZone, options)
  return label(first) === label(last) ? label(first) : `${label(first)} - ${label(last)}`
}

function optionLabel(step: FlowStep | undefined, answer: string | undefined, fallback: string) {
  return step?.options?.find((option) => option.id === answer)?.label ?? fallback
}

function adviceToneClasses(tone: ExportAdvice['tone']) {
  if (tone === 'warn') return 'border-yellow-500/60 bg-yellow-400/12 text-ink'
  if (tone === 'good') return 'border-primary/35 bg-primary/10 text-ink'
  return 'border-sky-300/45 bg-sky-300/10 text-ink'
}

function reviewKey(target: Pick<ReviewPick, 'targetType' | 'targetId'>) {
  return `${target.targetType}:${target.targetId}`
}

function compactPageCount(total: number) {
  return Math.max(1, Math.ceil(total / REVIEW_PAGE_SIZE))
}

function CompactScheduleRow({
  item,
  timeZone,
  locale,
  hour12,
}: {
  item: PreviewItem
  timeZone: string
  locale?: string
  hour12?: boolean | null
}) {
  const timeOptions = displayTimeOptions(locale, hour12)
  return (
    <li className="grid grid-cols-[96px_minmax(0,1fr)] gap-3 rounded-lg border border-primary/12 bg-page/55 px-3 py-2 sm:grid-cols-[110px_minmax(0,1fr)_auto]">
      <div className="text-center font-mono uppercase">
        <p className="text-[10px] font-bold tabular-nums text-primary">
          {item.startsAt && !item.startsAtTbd ? formatTime(item.startsAt, timeZone, timeOptions) : 'Time TBD'}
        </p>
        <p className="mt-0.5 text-[9px] tracking-wide text-muted">
          {item.startsAt ? new Intl.DateTimeFormat(locale || 'en', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: item.startsAtTbd ? 'UTC' : effectiveTimeZone(timeZone, item.startsAt) }).format(item.startsAt) : 'Date TBD'}
        </p>
      </div>
      <div className="min-w-0">
        <p className="truncate text-sm font-extrabold text-ink">{item.title}</p>
        <p className="mt-0.5 truncate text-xs text-muted">{item.subtitle}</p>
      </div>
      <div className="hidden min-w-[92px] text-right text-xs text-muted sm:block">
        <span className="font-mono">{sportEmoji(item.sportKey)}</span>
        {item.venue && <p className="truncate">{item.venue}</p>}
      </div>
    </li>
  )
}

export function MySchedulePage() {
  const { followedTeams, followedLeagueIds, followedCompetitorIds, followedEventIds, prefs, surfaceMode } = useAppState()
  const [range, setRange] = useState<RangeKey>('all')
  const [hidePast, setHidePast] = useState(false)
  // Individually-saved matches (read once on mount; "Add to schedule" elsewhere persists them).
  const [savedMatchKeys] = useState<string[]>(() => getSavedMatchKeys())
  const [flow, setFlow] = useState<FlowState>({ flowId: null, stepIndex: 0, answers: {} })
  const [template, setTemplate] = useState<ExportTemplate>('poster')
  const [posterVariant, setPosterVariant] = useState<PosterVariant>(
    surfaceMode === 'program' ? 'light' : 'dark',
  )
  const [message, setMessage] = useState('')
  const [reminderSummary, setReminderSummary] = useState('')
  const [hiddenReviewTargets, setHiddenReviewTargets] = useState<Array<Pick<ReviewPick, 'targetType' | 'targetId' | 'label'>>>([])
  const [undoTarget, setUndoTarget] = useState<Pick<ReviewPick, 'targetType' | 'targetId' | 'label'> | null>(null)
  const [previewQuery, setPreviewQuery] = useState('')
  const [previewPage, setPreviewPage] = useState(1)
  const [mobilePreviewExpanded, setMobilePreviewExpanded] = useState(false)

  const timeZone = prefs.timezone
  const cityLabel = cityLabelFor(prefs.timezone, prefs.city)
  const nowMs = useNow()
  const { matches } = useMatches()
  const hiddenKeys = useMemo(() => new Set(hiddenReviewTargets.map(reviewKey)), [hiddenReviewTargets])
  const activeFollowedTeams = useMemo(
    () => followedTeams.filter((team) => !hiddenKeys.has(reviewKey({ targetType: 'team', targetId: team }))),
    [followedTeams, hiddenKeys],
  )
  const activeFollowedLeagueIds = useMemo(
    () => followedLeagueIds.filter((id) => !hiddenKeys.has(reviewKey({ targetType: 'league', targetId: id }))),
    [followedLeagueIds, hiddenKeys],
  )
  const activeFollowedCompetitorIds = useMemo(
    () => followedCompetitorIds.filter((id) => !hiddenKeys.has(reviewKey({ targetType: 'competitor', targetId: id }))),
    [followedCompetitorIds, hiddenKeys],
  )
  const personalEvents = useMyEvents(activeFollowedLeagueIds, activeFollowedCompetitorIds, followedEventIds.filter(id=>!hiddenKeys.has(`event:${id}`)))
  const includedEvents = useMemo(()=>personalEvents.events.filter(event=>!hiddenKeys.has(`custom_league:${event.metadata?.custom_league_id}`) && !hiddenKeys.has(`event:${event.id}`)),[personalEvents.events,hiddenKeys])
  const myEvents = useMemo(() => ({ ...personalEvents, events: includedEvents }), [personalEvents, includedEvents])
  const hasLiveFollows = activeFollowedLeagueIds.length > 0 || activeFollowedCompetitorIds.length > 0 || followedEventIds.length > 0 || myEvents.events.some(event=>event.metadata?.custom_league_id)

  const dialogRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!flow.flowId) return
    const opener = document.activeElement as HTMLElement | null
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const controls = () => [...(dialogRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), a[href], textarea:not(:disabled)') ?? [])].filter(node => node.offsetParent !== null)
    const frame = requestAnimationFrame(() => controls()[0]?.focus())
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Tab') {
        const items = controls(); const first = items[0]; const last = items.at(-1)
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
      }
      if (event.key === 'Escape') setFlow({ flowId: null, stepIndex: 0, answers: {} })
    }
    window.addEventListener('keydown', onKeyDown)
    return () => { cancelAnimationFrame(frame); document.body.style.overflow = overflow; window.removeEventListener('keydown', onKeyDown); opener?.focus() }
  }, [flow.flowId])

  useEffect(() => {
    if (!undoTarget) return
    const timeout = window.setTimeout(() => setUndoTarget(null), 3000)
    return () => window.clearTimeout(timeout)
  }, [undoTarget])

  // Base set = matches for followed teams PLUS individually-saved matches ("Add to schedule"),
  // deduped. So saving a single match surfaces it here without following the whole nation.
  const baseMatches = useMemo(() => {
    const key = (m: Match) => `${m.date}-${m.team1}-${m.team2}`
    // filterMatchesForTeams returns ALL matches when nothing is selected, but My Schedule should
    // only show what the user actually chose — followed nations and individually-saved matches.
    const followed = activeFollowedTeams.length ? filterMatchesForTeams(matches, activeFollowedTeams) : []
    const followedKeys = new Set(followed.map(key))
    const savedSet = new Set(savedMatchKeys)
    const savedOnly = matches.filter((m) => savedSet.has(key(m)) && !followedKeys.has(key(m)))
    return [...followed, ...savedOnly]
  }, [matches, activeFollowedTeams, savedMatchKeys])

  const schedule = useMemo(() => {
    return baseMatches
      .filter(
        (match) =>
          inScheduleRange(match.startsAt, range, nowMs, timeZone) &&
          (!hidePast || isUpcomingScheduleEvent({ startsAt: match.startsAt, status: match.exportEvent?.status }, nowMs, timeZone)),
      )
      .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())
  }, [baseMatches, range, hidePast, nowMs, timeZone])

  const savedWorldCupSchedule = useMemo(
    () => [...baseMatches].sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime()),
    [baseMatches],
  )

  const liveSchedule = useMemo(
    () =>
      myEvents.events
        .filter(
          (event) =>
            event.startsAt &&
            inScheduleRange(event.startsAt, range, nowMs, timeZone, event.startsAtTbd) &&
            (!hidePast || isUpcomingScheduleEvent(event, nowMs, timeZone)),
        )
        .sort((a, b) => (a.startsAt?.getTime() ?? 0) - (b.startsAt?.getTime() ?? 0)),
    [myEvents.events, range, hidePast, nowMs, timeZone],
  )

  const allVisibleDates = useMemo(
    () => [
      ...schedule.map((match) => ({ date: match.startsAt })),
      ...liveSchedule.flatMap((event) => (event.startsAt ? [{ date: event.startsAt, dateOnly: event.startsAtTbd }] : [])),
    ],
    [schedule, liveSchedule],
  )
  const venueCount = useMemo(() => {
    const venues = new Set<string>()
    schedule.forEach((match) => venues.add(match.ground))
    liveSchedule.forEach((event) => {
      if (event.venue) venues.add(event.venue)
    })
    return venues.size
  }, [schedule, liveSchedule])

  const totalVisible = schedule.length + liveSchedule.length
  const followCount = activeFollowedTeams.length + activeFollowedLeagueIds.length + activeFollowedCompetitorIds.length + followedEventIds.length
  const tbdSlotCount = myEvents.events.filter(event => event.startsAtTbd).length
  const activeFlow = flow.flowId ? guidedFlows[flow.flowId] : null
  const currentStep = activeFlow?.steps[flow.stepIndex]
  const currentAnswer = currentStep ? flow.answers[currentStep.id] : undefined

  const selectedTeamsSummary =
    activeFollowedTeams.length === 0
      ? 'Saved sports and community events'
      : activeFollowedTeams.length <= 4
        ? activeFollowedTeams.join(', ')
        : `${activeFollowedTeams.slice(0, 4).join(', ')} +${activeFollowedTeams.length - 4}`

  const liveStatus = myEvents.error ?? (myEvents.loading
    ? 'Checking live sports data...'
    : hasLiveFollows
      ? 'Live follows read from Silbo DB'
      : 'Selections stored on this device')

  const followCounts = useMemo(
    () => activeFollowedTeams.map((team) => ({ team, count: filterMatchesForTeams(matches, [team]).length })),
    [matches, activeFollowedTeams],
  )
  const reviewPicks = useMemo<ReviewPick[]>(() => {
    const leagueLabels = new Map<string, { label: string; group: string; count: number }>()
    const competitorLabels = new Map<string, { label: string; group: string; count: number }>()
    for (const event of myEvents.events) {
      const group = reviewSportGroupLabel(event.sportKey)
      if (!group) continue
      if (event.leagueId) {
        const current = leagueLabels.get(event.leagueId)
        leagueLabels.set(event.leagueId, {
          label: event.leagueName || current?.label || 'League follow',
          group,
          count: (current?.count ?? 0) + 1,
        })
      }
      for (const participant of event.participants ?? []) {
        const current = competitorLabels.get(participant.id)
        competitorLabels.set(participant.id, {
          label: participant.name || current?.label || 'Team/player follow',
          group,
          count: (current?.count ?? 0) + 1,
        })
      }
    }

    const leaguePicks: ReviewPick[] = activeFollowedLeagueIds.flatMap((id) => {
        const info = leagueLabels.get(id)
        if (!info) return []
        return [{ targetType: 'league' as const, targetId: id, label: info.label, group: info.group, count: info.count }]
      })
    const competitorPicks: ReviewPick[] = activeFollowedCompetitorIds.flatMap((id) => {
        const info = competitorLabels.get(id)
        if (!info) return []
        return [{ targetType: 'competitor' as const, targetId: id, label: info.label, group: info.group, count: info.count }]
      })

    return [
      ...followCounts.map(({ team, count }) => ({ targetType: 'team' as const, targetId: team, label: team, group: 'Soccer archive', count })),
      ...leaguePicks,
      ...competitorPicks,
      ...myEvents.events.filter(event=>followedEventIds.includes(event.id)).map(event=>({targetType:'event' as const,targetId:event.id,label:event.title,group:'Saved events',count:1})),
      ...(!myEvents.loading && !myEvents.error ? followedEventIds.filter(id=>!hiddenKeys.has(`event:${id}`) && !myEvents.events.some(event=>event.id===id)).map(id=>({targetType:'event' as const,targetId:id,label:'Saved event currently unavailable',group:'Unavailable events',count:0})) : []),
      ...[...new Map(myEvents.events.filter(event=>event.metadata?.custom_league_id).map(event=>[String(event.metadata!.custom_league_id),event])).values()].map(event=>({targetType:'custom_league' as const,targetId:String(event.metadata!.custom_league_id),label:event.leagueName,group:'Community',count:myEvents.events.filter(item=>item.leagueId===event.leagueId).length})),
    ]
  }, [activeFollowedCompetitorIds, activeFollowedLeagueIds, followedEventIds, followCounts, myEvents.events, myEvents.loading, myEvents.error, hiddenKeys])

  const reviewGroups = useMemo(() => {
    const groups = new Map<string, ReviewPick[]>()
    for (const pick of reviewPicks) {
      const group = groups.get(pick.group) ?? []
      group.push(pick)
      groups.set(pick.group, group)
    }
    return [...groups.entries()]
  }, [reviewPicks])

  const previewItems = useMemo<PreviewItem[]>(() => {
    const worldCupItems: PreviewItem[] = schedule.map((match) => ({
      id: `wc:${match.date}:${match.team1}:${match.team2}`,
      title: `${match.team1} vs ${match.team2}`,
      subtitle: ['Soccer archive', match.group || match.round].filter(Boolean).join(' - '),
      startsAt: match.startsAt,
      venue: match.ground,
      sportKey: 'soccer',
      searchable: `${match.team1} ${match.team2} ${match.group ?? ''} ${match.round} ${match.ground} Soccer archive`,
      match,
    }))
    const liveItems: PreviewItem[] = liveSchedule.map((event) => ({
      id: `live:${event.id}`,
      title: event.title,
      subtitle: [event.leagueName, event.sportKey?.replace(/_/g, ' ')].filter(Boolean).join(' - '),
      startsAt: event.startsAt,
      startsAtTbd: event.startsAtTbd,
      venue: event.venue ?? '',
      sportKey: event.sportKey ?? 'soccer',
      searchable: `${event.title} ${event.leagueName} ${event.venue ?? ''} ${(event.participants ?? []).map((p) => p.name).join(' ')}`,
    }))
    return [...worldCupItems, ...liveItems].sort((a, b) => (a.startsAt?.getTime() ?? Infinity) - (b.startsAt?.getTime() ?? Infinity))
  }, [liveSchedule, schedule])

  const filteredPreviewItems = useMemo(() => {
    const query = previewQuery.trim().toLowerCase()
    return query ? previewItems.filter((item) => item.searchable.toLowerCase().includes(query)) : previewItems
  }, [previewItems, previewQuery])
  const previewPageCount = compactPageCount(filteredPreviewItems.length)
  const activePreviewPage = Math.min(previewPage, previewPageCount)
  const pagedPreviewItems = useMemo(
    () => filteredPreviewItems.slice((activePreviewPage - 1) * REVIEW_PAGE_SIZE, activePreviewPage * REVIEW_PAGE_SIZE),
    [activePreviewPage, filteredPreviewItems],
  )

  useEffect(() => {
    queueMicrotask(() => {
      setPreviewPage(1)
      setMobilePreviewExpanded(false)
    })
  }, [previewQuery, range, hidePast, hiddenReviewTargets.length])

  function removeReviewPick(pick: ReviewPick) {
    const target = { targetType: pick.targetType, targetId: pick.targetId, label: pick.label }
    setHiddenReviewTargets((current) => (current.some((item) => reviewKey(item) === reviewKey(target)) ? current : [...current, target]))
    setUndoTarget(target)
  }

  function undoRemove() {
    if (!undoTarget) return
    setHiddenReviewTargets((current) => current.filter((item) => reviewKey(item) !== reviewKey(undoTarget)))
    setUndoTarget(null)
  }

  function exportLiveIcs() {
    downloadBlob(
      createMultiSportIcsBlob(liveSchedule, { reminderMinutes: [60] }),
      exportFilename('live-schedule', 'ics'),
    )
    setMessage('All-sports calendar downloaded with 1-hour reminders.')
  }

  function matchesForScope(scope = 'all_saved') {
    const live = scope === 'visible_matches' ? liveSchedule : myEvents.events
    const legacy = scope === 'visible_matches' ? schedule : savedWorldCupSchedule
    return [...legacy, ...live.filter(event => event.startsAt).map(eventToMatch)].sort((a,b) => a.startsAt.getTime()-b.startsAt.getTime())
  }

  function pageCountForScope(scope = 'all_saved') {
    const pages = paginateEvents(matchesForScope(scope), template)
    return pages.length
  }

  async function exportIcs(matchesToExport = matchesForScope('visible_matches')) {
    downloadBlob(createMultiSportIcsBlob(matchesToExport.map(match => match.exportEvent ?? { id: match.id ?? `${match.date}-${match.team1}-${match.team2}`, title: `${match.team1} vs ${match.team2}`, startsAt: match.startsAt, startsAtTbd: false, status: 'scheduled', leagueId: null, leagueName: match.round, sportKey: 'soccer', venue: match.ground }), { reminderMinutes: [60] }), exportFilename('schedule', 'ics'))
    setMessage(exportCompletionMessage('ics'))
  }

  async function exportCsv(matchesToExport = matchesForScope('visible_matches')) {
    const csv = createScheduleCsv(matchesToExport, timeZone, prefs.locale, prefs.hour12)
    downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), exportFilename('schedule', 'csv'))
    setMessage(exportCompletionMessage('csv'))
  }

  async function exportImages(share: boolean, matchesToExport = matchesForScope('visible_matches')) {
    let pageNumber = 1
    const exportPages = paginateEvents(matchesToExport, template)
    for (const pageEvents of exportPages) {
      const canvas = await createScheduleCanvas(
        pageEvents,
        activeFollowedTeams,
        timeZone,
        cityLabel,
        {
          page: pageNumber,
          pageCount: exportPages.length,
        },
        posterVariant,
        prefs.locale,
        prefs.hour12,
      )
      if (!canvas) continue
      const blob = await canvasToBlob(canvas)
      const filename =
        exportPages.length > 1 ? `silbo-schedule-${pageNumber}-of-${exportPages.length}.png` : exportFilename('schedule', 'png')
      const file = new File([blob], filename, { type: 'image/png' })

      if (share && exportPages.length === 1 && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ title: brand.scheduleTitle, files: [file] })
        setMessage('Image opened in your share sheet.')
        return
      }
      downloadBlob(blob, filename)
      pageNumber += 1
    }
    setMessage(exportCompletionMessage(exportPages.length > 1 ? 'images' : 'image', exportPages.length))
  }

  async function exportPdf(matchesToExport = matchesForScope('visible_matches')) {
    let pageNumber = 1
    const exportPages = paginateEvents(matchesToExport, template)
    const pdfPages = []
    for (const pageEvents of exportPages) {
      const canvas = await createScheduleCanvas(
        pageEvents,
        activeFollowedTeams,
        timeZone,
        cityLabel,
        {
          page: pageNumber,
          pageCount: exportPages.length,
        },
        posterVariant,
        prefs.locale,
        prefs.hour12,
      )
      if (canvas) pdfPages.push(await canvasToJpegPage(canvas))
      pageNumber += 1
    }
    const blob = createPdfBlobFromImages(pdfPages, posterVariant)
    downloadBlob(blob, exportFilename('schedule', 'pdf'))
    setMessage(exportCompletionMessage('pdf', pdfPages.length))
  }

  async function copyNotes(matchesToExport = matchesForScope('visible_matches')) {
    const text = createNotesText(matchesToExport, activeFollowedTeams, timeZone, cityLabel, prefs.locale, prefs.hour12)
    await copyToClipboard(text)
    setMessage(exportCompletionMessage('notes'))
  }

  async function copyLiveNotes() {
    const text = createMultiSportNotesText(liveSchedule, timeZone, cityLabel, prefs.locale, prefs.hour12)
    await copyToClipboard(text)
    setMessage(`All-sports text schedule copied - ${liveSchedule.length} events.`)
  }

  async function shareSchedule(matchesToExport = matchesForScope('visible_matches')) {
    const text = createNotesText(matchesToExport, activeFollowedTeams, timeZone, cityLabel, prefs.locale, prefs.hour12)
    if (navigator.share) {
      await navigator.share({ title: brand.scheduleTitle, text })
      setMessage(exportCompletionMessage('share'))
      return
    }
    await copyToClipboard(text)
    setMessage('Schedule copied for sharing.')
  }

  function openFlow(flowId: GuidedFlowId) {
    setMessage('')
    setFlow({ flowId, stepIndex: 0, answers: {} })
  }

  function closeFlow() {
    setFlow({ flowId: null, stepIndex: 0, answers: {} })
  }

  function answerStep(step: FlowStep, answer: string) {
    setFlow((current) => ({
      ...current,
      answers: { ...current.answers, [step.id]: answer },
    }))
  }

  function nextStep() {
    if (!activeFlow || !currentStep) return
    setMessage('')
    const answer = currentAnswer || defaultAnswer(currentStep)
    setFlow((current) => ({
      ...current,
      answers: answer ? { ...current.answers, [currentStep.id]: answer } : current.answers,
      stepIndex: Math.min(current.stepIndex + 1, activeFlow.steps.length - 1),
    }))
  }

  function previousStep() {
    setMessage('')
    setFlow((current) => ({
      ...current,
      stepIndex: Math.max(current.stepIndex - 1, 0),
    }))
  }

  function defaultAnswer(step: FlowStep | undefined) {
    if (step?.id === 'calendar_update_mode' && !hasLiveFollows) return 'one_time_import'
    return step?.options?.find((option) => option.recommended)?.id ?? step?.options?.[0]?.id ?? ''
  }

  async function runDownloadAction() {
    const matchesToExport = matchesForScope(flow.answers.download_scope)
    const intent = flow.answers.download_intent ?? 'calendar_import'
    if (intent === 'edit_spreadsheet') return exportCsv(matchesToExport)
    if (intent === 'calendar_import') return exportIcs(matchesToExport)
    if (intent === 'share_copy') return shareSchedule(matchesToExport)
    return exportPdf(matchesToExport)
  }

  async function runCalendarAction() {
    const matchesToExport = matchesForScope(flow.answers.calendar_scope)
    if ((flow.answers.calendar_update_mode ?? 'live_subscription') === 'one_time_import') {
      return exportIcs(matchesToExport)
    }
    setMessage('Use the live calendar sync controls to create, copy, or open a live calendar feed.')
  }

  function enableReminderFlow() {
    const scope = optionLabel(
      guidedFlows.reminders.steps.find((step) => step.id === 'reminder_scope'),
      flow.answers.reminder_scope,
      'All saved matches',
    )
    const timing = optionLabel(
      guidedFlows.reminders.steps.find((step) => step.id === 'reminder_timing'),
      flow.answers.reminder_timing,
      '1 hour before',
    )
    setReminderSummary(`${scope}, ${timing.toLowerCase()}`)
    const minutes = flow.answers.reminder_timing === '15_minutes' ? 15 : flow.answers.reminder_timing === '1_day' ? 1440 : 60
    const events = (flow.answers.reminder_scope === 'visible_matches' ? liveSchedule : myEvents.events)
    downloadBlob(createMultiSportIcsBlob(events, { reminderMinutes: [minutes] }), exportFilename('reminders', 'ics'))
    setMessage('Calendar downloaded with reminders. Import it into your calendar to receive them. Manage email and push separately in alert settings.')
  }

  function finalActionLabel() {
    if (flow.flowId === 'calendar') {
      return (flow.answers.calendar_update_mode ?? 'live_subscription') === 'one_time_import'
        ? 'Download calendar file'
        : 'Done'
    }
    if (flow.flowId === 'download') {
      const intent = flow.answers.download_intent ?? 'calendar_import'
      if (intent === 'edit_spreadsheet') return 'Download CSV'
      if (intent === 'calendar_import') return 'Download ICS'
      if (intent === 'share_copy') return 'Share schedule'
      return 'Download PDF'
    }
    if (flow.flowId === 'reminders') return 'Download reminder calendar'
    return 'Save settings'
  }

  function finalRecommendation() {
    if (flow.flowId === 'calendar') {
      const live = (flow.answers.calendar_update_mode ?? 'live_subscription') === 'live_subscription'
      const scope = optionLabel(guidedFlows.calendar.steps[1], flow.answers.calendar_scope, 'All saved matches')
      const provider = optionLabel(guidedFlows.calendar.steps[2], flow.answers.calendar_provider, 'your calendar app')
      return live
        ? `Recommended: live subscription for ${scope.toLowerCase()} in ${provider}. It can update when details change.`
        : `Recommended: one-time ICS file for ${scope.toLowerCase()} in ${provider}. Future changes will not auto-update.`
    }
    if (flow.flowId === 'download') {
      const intent = flow.answers.download_intent ?? 'calendar_import'
      const scope = optionLabel(guidedFlows.download.steps[1], flow.answers.download_scope, 'All saved matches')
      if (intent === 'edit_spreadsheet') return `Recommended: CSV for ${scope.toLowerCase()}, ready for spreadsheet editing.`
      if (intent === 'calendar_import') return `Recommended: ICS for ${scope.toLowerCase()}, the best static export for tracking in a calendar.`
      if (intent === 'share_copy') return `Recommended: share text for ${scope.toLowerCase()}, easy to send from this device.`
      return `Recommended: PDF for ${scope.toLowerCase()}, using the same branded schedule design as image exports.`
    }
    if (flow.flowId === 'reminders') {
      const scope = optionLabel(guidedFlows.reminders.steps[0], flow.answers.reminder_scope, 'All saved matches')
      const timing = optionLabel(guidedFlows.reminders.steps[1], flow.answers.reminder_timing, '1 hour before')
      return `We will mark ${scope.toLowerCase()} for reminders ${timing.toLowerCase()}, using ${timeZone}.`
    }
    return `Times are shown in ${cityLabel}. Upcoming and live only is ${hidePast ? 'on' : 'off'}.`
  }

  function finalSelectionSummary() {
    if (flow.flowId === 'download') return `${matchesForScope(flow.answers.download_scope).length} events selected.`
    if (flow.flowId === 'calendar') {
      if ((flow.answers.calendar_update_mode ?? 'live_subscription') === 'live_subscription') {
        const liveFollowCount = activeFollowedLeagueIds.length + activeFollowedCompetitorIds.length
        return liveFollowCount
          ? `${liveFollowCount} followed leagues/players included in the live feed.`
          : 'No live league/player follows yet. Use a one-time ICS for saved events.'
      }
      return `${matchesForScope(flow.answers.calendar_scope).length} events selected.`
    }
    return `${totalVisible} visible events in ${cityLabel}.`
  }

  function downloadMethod(): ExportAdviceMethod {
    const intent = flow.answers.download_intent ?? 'calendar_import'
    if (intent === 'edit_spreadsheet') return 'csv'
    if (intent === 'calendar_import') return 'ics'
    if (intent === 'share_copy') return 'share'
    return 'pdf'
  }

  function bestFitAdvice() {
    if (flow.flowId === 'download') {
      const method = downloadMethod()
      const scope = flow.answers.download_scope ?? 'all_saved'
      const eventCount = matchesForScope(scope).length
      return buildExportAdvice({
        method,
        eventCount,
        pageCount: method === 'pdf' || method === 'share' ? pageCountForScope(scope) : 0,
        hasLiveFollows,
        liveEventCount: liveSchedule.length,
        includesChangingDetails: scope === 'full_tournament' || tbdSlotCount > 0 || hasLiveFollows,
      })
    }
    if (flow.flowId === 'calendar') {
      const live = (flow.answers.calendar_update_mode ?? 'live_subscription') === 'live_subscription'
      const eventCount = live ? liveSchedule.length : matchesForScope(flow.answers.calendar_scope).length
      return buildExportAdvice({
        method: live ? 'live' : 'one_time_calendar',
        eventCount,
        hasLiveFollows,
        liveEventCount: liveSchedule.length,
        includesChangingDetails: tbdSlotCount > 0 || hasLiveFollows || flow.answers.calendar_scope === 'full_tournament',
      })
    }
    return null
  }

  function runFinalAction() {
    if (flow.flowId === 'download') void runDownloadAction()
    if (flow.flowId === 'calendar') void runCalendarAction()
    if (flow.flowId === 'reminders') enableReminderFlow()
    if (flow.flowId === 'settings') {
      setMessage('Schedule settings saved for this view.')
    }
  }

  const currentBestFitAdvice = currentStep?.final ? bestFitAdvice() : null

  if (followedTeams.length === 0 && followedLeagueIds.length === 0 && followedCompetitorIds.length === 0 && followedEventIds.length === 0 && savedMatchKeys.length === 0 && myEvents.events.length === 0) {
    return (
      <EmptyState
        title={t('schedule.emptyTitle', undefined, prefs.locale)}
        body={t('schedule.emptyBody', undefined, prefs.locale)}
      >
        <LinkButton to="/sports/soccer">Browse soccer</LinkButton>
        <LinkButton to="/explore" variant="ghost">{t('home.exploreSports', undefined, prefs.locale)}</LinkButton>
      </EmptyState>
    )
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
        <div className="programme-heading">
          <h1 className="text-xl font-extrabold text-primary">{t('schedule.title', undefined, prefs.locale)}</h1>
          <p className="max-w-3xl text-sm text-muted">
            Review your saved games, sync them to your calendar, download static copies, print, share, and manage
            reminders from one place.
          </p>
        </div>
        <div className="grid w-full grid-cols-2 gap-2 md:w-auto md:grid-cols-[auto_auto]">
          <Link
            to="/settings/alerts"
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-primary/20 px-3 py-2 text-sm font-semibold text-ink/75 hover:bg-primary/8 md:justify-start"
          >
            <BellRing size={15} /> Reminders
          </Link>
          <div className="col-span-2 md:col-span-1">
            <CityPicker compact />
          </div>
        </div>
      </div>

      <AlertOptInNudge />

      {activeFlow && currentStep &&
        createPortal(
        <div className="silbo-modal-backdrop fixed inset-0 z-50">
          {/* Deliberate close only: a double-click outside dismisses, so a stray tap or tab-switch
              never wipes choices in progress. The header X is the primary close. */}
          <button
            type="button"
            className="absolute inset-0 cursor-default"
            aria-label="Double-click to close"
            title="Double-click to close"
            onDoubleClick={closeFlow}
          />
          <section
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={activeFlow.title}
            className="silbo-modal-panel absolute inset-x-0 bottom-0 max-h-[92svh] overflow-y-auto rounded-t-card border border-primary/20 bg-surface p-4 shadow-xl sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:w-[min(640px,calc(100vw-2rem))] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-card sm:p-6"
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-primary">
                  Step {flow.stepIndex + 1} of {activeFlow.steps.length}
                </p>
                <h2 className="mt-1 text-xl font-extrabold text-primary">{activeFlow.title}</h2>
                <p className="mt-1 text-sm text-muted">{currentStep.question}</p>
              </div>
              <Button variant="ghost" className="px-2" onClick={closeFlow} aria-label="Close guide">
                <X size={16} />
              </Button>
            </div>

            {!currentStep.final && currentStep.options && (
              <div className="space-y-2">
                {currentStep.options.filter(option=>currentStep.id!=='calendar_scope' || flow.answers.calendar_update_mode!=='live_subscription' || option.id==='all_saved').map((option) => {
                  const selected = (currentAnswer || defaultAnswer(currentStep)) === option.id
                  const liveSyncUnavailable =
                    currentStep.id === 'calendar_update_mode' && option.id === 'live_subscription' && !hasLiveFollows
                  const recommended = Boolean(option.recommended && !liveSyncUnavailable)
                  const description = liveSyncUnavailable
                    ? 'Save an event, follow a league or player, or create a community schedule first.'
                    : option.description
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => answerStep(currentStep, option.id)}
                      className={`w-full rounded-lg border px-3 py-3 text-left transition-colors ${
                        selected ? 'border-primary bg-primary text-void' : 'border-primary/25 bg-page/60 hover:border-primary/45'
                      }`}
                    >
                      <span className="flex items-center justify-between gap-2 text-sm font-bold">
                        {option.label}
                        {recommended && (
                          <span className={`font-mono text-[10px] uppercase ${selected ? 'text-void/65' : 'text-primary'}`}>
                            Recommended
                          </span>
                        )}
                      </span>
                      {description && (
                        <span className={`mt-1 block text-xs ${selected ? 'text-void/70' : 'text-muted'}`}>
                          {description}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            )}

            {currentStep.final && (
              <div className="space-y-4">
                <Panel className="bg-page/55">
                  <p className="text-sm font-semibold text-ink">{finalRecommendation()}</p>
                  <p className="mt-2 text-xs text-muted">
                    {finalSelectionSummary()}
                  </p>
                </Panel>

                {currentBestFitAdvice && (
                  <div className={`rounded-lg border p-3 ${adviceToneClasses(currentBestFitAdvice.tone)}`}>
                    <div className="flex items-start gap-2">
                      <Info size={16} className="mt-0.5 shrink-0 text-primary" />
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">Best fit check</p>
                        <p className="mt-1 text-sm font-bold text-ink">{currentBestFitAdvice.title}</p>
                        <p className="mt-1 text-xs leading-relaxed text-muted">{currentBestFitAdvice.body}</p>
                      </div>
                    </div>
                  </div>
                )}

                {flow.flowId === 'download' && (flow.answers.download_intent ?? 'calendar_import') === 'share_copy' && (
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Button className="w-full" variant="subtle" onClick={() => copyNotes(matchesForScope(flow.answers.download_scope))}>
                      <Copy size={15} /> Copy text
                    </Button>
                    <Button className="w-full" variant="ghost" onClick={() => exportImages(true, matchesForScope(flow.answers.download_scope))}>
                      <FileImage size={15} /> Save image backup
                    </Button>
                    {liveSchedule.length > 0 && (
                      <Button className="w-full" variant="ghost" onClick={copyLiveNotes}>
                        <Copy size={15} /> Copy all-sports text
                      </Button>
                    )}
                  </div>
                )}

                {/* Image template + style only matter for an actual image/PDF export — hidden for
                    text/ICS/CSV so the size picker doesn't show when it's irrelevant. */}
                {flow.flowId === 'download' &&
                  (flow.answers.download_intent ?? 'calendar_import') === 'print_or_save' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                      {templates.map((item) => (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => setTemplate(item.key)}
                          className={`rounded-lg border px-3 py-2 text-left text-sm font-semibold transition-colors ${
                            template === item.key
                              ? 'border-primary bg-primary text-void'
                              : 'border-primary/25 bg-page/60 hover:border-primary/45'
                          }`}
                        >
                          {t(item.labelKey, undefined, prefs.locale)}
                          <span className={`block text-xs font-normal ${template === item.key ? 'text-void/70' : 'text-muted'}`}>
                            {item.hint}
                          </span>
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wide text-muted">Image style</span>
                      <div className="ml-auto inline-flex overflow-hidden rounded-lg border border-primary/20">
                        {(['light', 'dark'] as const).map((variantKey) => (
                          <button
                            key={variantKey}
                            type="button"
                            aria-pressed={posterVariant === variantKey}
                            onClick={() => setPosterVariant(variantKey)}
                            className={`px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                              posterVariant === variantKey
                                ? 'bg-primary text-void'
                                : 'bg-page/60 text-muted hover:text-primary'
                            }`}
                          >
                            {variantKey}
                          </button>
                        ))}
                      </div>
                    </div>
                    <p className="text-xs text-muted">
                      {flow.answers.download_intent === 'print_or_save'
                        ? `PDF pages paginate at ${MAX_EVENTS_BY_TEMPLATE[template]} events per page.`
                        : `Poster images paginate at ${MAX_EVENTS_BY_TEMPLATE[template]} events per page if you choose the image path.`}
                    </p>
                  </div>
                )}

                {flow.flowId === 'download' &&
                  (flow.answers.download_intent ?? 'calendar_import') === 'calendar_import' &&
                  liveSchedule.length > 0 && (
                    <Button className="w-full" variant="ghost" onClick={exportLiveIcs}>
                      <CalendarDays size={15} /> Download all-sports ICS ({liveSchedule.length})
                    </Button>
                  )}

                {flow.flowId === 'calendar' &&
                  (flow.answers.calendar_update_mode ?? 'live_subscription') === 'live_subscription' && <CalendarFeedsPage embedded />}

                {flow.flowId === 'reminders' && (
                  <div className="rounded-lg border border-primary/20 bg-page/50 p-3 text-sm text-muted">
                    Calendar files can include a 1-hour reminder today. Email and push delivery still live in the reminder settings.
                    <Link to="/settings/alerts" className="mt-3 inline-flex items-center gap-2 font-semibold text-primary">
                      Open reminder settings
                    </Link>
                  </div>
                )}

                {flow.flowId === 'settings' && (
                  <div className="space-y-3">
                    <div className="rounded-lg border border-primary/20 bg-page/50 p-3">
                      <p className="font-mono text-[10px] uppercase tracking-[0.16em] tabular-nums text-muted">Timezone</p>
                      <p className="mt-1 text-sm font-semibold">{timeZone}</p>
                    </div>
                    <CityPicker compact />
                    <label className="flex items-center gap-2 rounded-lg border border-primary/20 bg-page/50 px-3 py-2 text-sm text-muted">
                      <input type="checkbox" checked={hidePast} onChange={(event) => setHidePast(event.target.checked)} />
                      Show only upcoming and live events
                    </label>
                  </div>
                )}
              </div>
            )}

            {/* Confirmation stays in the modal so you can export again (a PDF, then a story image,
                then a sync) without it closing and losing your choices. */}
            {message && (
              <p className="mt-4 flex items-center gap-2 rounded-lg border border-primary/25 bg-primary/8 px-3 py-2 text-sm font-medium text-primary">
                <CalendarCheck size={15} className="shrink-0" /> {message}
              </p>
            )}

            <div className="sticky bottom-0 -mx-4 mt-5 flex items-center gap-2 border-t border-primary/15 bg-surface px-4 pt-3 sm:-mx-6 sm:px-6">
              {flow.stepIndex > 0 ? (
                <Button variant="ghost" onClick={previousStep}>
                  <ChevronLeft size={15} /> Back
                </Button>
              ) : (
                <Button variant="ghost" onClick={closeFlow}>
                  Close
                </Button>
              )}
              <span className="flex-1" />
              {currentStep.final ? (
                <Button
                  variant={flow.flowId === 'download' ? 'export' : 'solid'}
                  onClick={runFinalAction}
                  disabled={
                    (flow.flowId === 'download' && matchesForScope(flow.answers.download_scope).length === 0) ||
                    (flow.flowId === 'calendar' &&
                      (flow.answers.calendar_update_mode ?? 'live_subscription') === 'one_time_import' &&
                      matchesForScope(flow.answers.calendar_scope).length === 0)
                  }
                >
                  {flow.flowId === 'download' && (flow.answers.download_intent ?? 'calendar_import') === 'edit_spreadsheet' && (
                    <FileSpreadsheet size={15} />
                  )}
                  {flow.flowId === 'download' && (flow.answers.download_intent ?? 'calendar_import') === 'print_or_save' && (
                    <Printer size={15} />
                  )}
                  {flow.flowId === 'download' && (flow.answers.download_intent ?? 'calendar_import') === 'share_copy' && (
                    <Share2 size={15} />
                  )}
                  {flow.flowId === 'download' &&
                    !['edit_spreadsheet', 'print_or_save', 'share_copy'].includes(flow.answers.download_intent ?? 'calendar_import') && (
                    <Download size={15} />
                  )}
                  {flow.flowId === 'calendar' && <CalendarCheck size={15} />}
                  {flow.flowId === 'reminders' && <BellRing size={15} />}
                  {flow.flowId === 'settings' && <SlidersHorizontal size={15} />}
                  {finalActionLabel()}
                </Button>
              ) : (
                <Button onClick={nextStep}>Continue</Button>
              )}
            </div>
          </section>
        </div>,
        document.body,
      )}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section className="min-w-0 space-y-3">
          <Panel className="p-3 sm:p-4">
            <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-center">
              <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
                {ranges.map((item) => (
                  <Button
                    key={item.key}
                    className="min-h-10 px-3 py-2"
                    variant={range === item.key ? 'solid' : 'ghost'}
                    onClick={() => setRange(item.key)}
                  >
                    {t(item.labelKey, undefined, prefs.locale)}
                  </Button>
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-primary/10 pt-2 sm:border-t-0 sm:pt-0">
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted">
                  <ListFilter size={13} className="text-primary" /> {cityLabel}
                </span>
                <label className="flex items-center gap-2 text-sm text-muted">
                  <input type="checkbox" checked={hidePast} onChange={(event) => setHidePast(event.target.checked)} />
                  {t('schedule.hideFinished', undefined, prefs.locale)}
                </label>
              </div>
            </div>
          </Panel>

          <Panel className="space-y-3">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <PanelHeading title="Review schedule" subtitle={`${filteredPreviewItems.length} shown · ${baseMatches.length + myEvents.events.length} saved events before date and visibility filters`} />
              <label className="flex h-10 min-w-[240px] items-center gap-2 rounded-lg border border-primary/20 bg-page/60 px-3">
                <Search size={15} className="text-muted" />
                <input
                  value={previewQuery}
                  onChange={(event) => setPreviewQuery(event.target.value)}
                  aria-label="Search your schedule"
                  placeholder="Search matches, teams, leagues"
                  enterKeyHint="search"
                  className="w-full bg-transparent text-base outline-none placeholder:text-muted sm:text-sm"
                />
              </label>
            </div>

            {pagedPreviewItems.length > 0 ? (
              <>
                <ul className={`space-y-1.5 md:max-h-none ${mobilePreviewExpanded ? '' : 'max-h-[236px] overflow-hidden'}`}>
                  {pagedPreviewItems.map((item) => (
                    <CompactScheduleRow
                      key={item.id}
                      item={item}
                      timeZone={timeZone}
                      locale={prefs.locale}
                      hour12={prefs.hour12}
                    />
                  ))}
                </ul>
                {pagedPreviewItems.length > 3 && (
                  <button
                    type="button"
                    onClick={() => setMobilePreviewExpanded((expanded) => !expanded)}
                    className="flex w-full items-center justify-center rounded-lg border border-primary/20 px-3 py-2 text-sm font-bold text-primary md:hidden"
                  >
                    {mobilePreviewExpanded ? 'Collapse preview' : `Show ${pagedPreviewItems.length - 3} more on this page`}
                  </button>
                )}
              </>
            ) : (
              <EmptyState
                title={previewQuery ? 'No matching events' : t('schedule.noRangeTitle', undefined, prefs.locale)}
                body={previewQuery ? 'Try a team, league, venue, or competition name from your selected schedule.' : 'Your picks are still saved. None match this date range and visibility setting. Open All saved to review their full dates.'}
              />
            )}

            {filteredPreviewItems.length === 0 && (range !== 'all' || hidePast || previewQuery) && (
              <Button variant="ghost" onClick={() => { setRange('all'); setHidePast(false); setPreviewQuery('') }}>Show all saved events</Button>
            )}

            {filteredPreviewItems.length > REVIEW_PAGE_SIZE && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-primary/10 pt-3">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] tabular-nums text-muted">
                  Page {activePreviewPage} of {previewPageCount}
                </p>
                <div className="flex gap-2">
                  <Button variant="ghost" disabled={activePreviewPage === 1} onClick={() => setPreviewPage((page) => Math.max(1, page - 1))}>
                    Previous
                  </Button>
                  <Button variant="ghost" disabled={activePreviewPage === previewPageCount} onClick={() => setPreviewPage((page) => Math.min(previewPageCount, page + 1))}>
                    Next
                  </Button>
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-x-3 gap-y-1 border-t border-primary/10 pt-3 text-xs font-semibold tabular-nums text-muted">
              <span>{totalVisible} visible {totalVisible === 1 ? 'event' : 'events'}</span>
              <span>{dateRangeLabel(allVisibleDates, timeZone, prefs.locale, prefs.hour12)}</span>
              <span>{selectedTeamsSummary} / {venueCount} {venueCount === 1 ? 'venue' : 'venues'}</span>
              <span>{liveStatus}</span>
            </div>
          </Panel>
        </section>

        <Panel className="h-fit space-y-3 xl:sticky xl:top-20">
          <PanelHeading title="Included picks" subtitle={`${reviewPicks.length} shown from ${followCount} active follows`} />
          {undoTarget && (
            <div className="flex items-center gap-2 rounded-lg border border-primary/25 bg-primary/8 px-3 py-2 text-xs text-muted">
              <span className="min-w-0 flex-1 truncate">Removed {undoTarget.label}.</span>
              <button type="button" onClick={undoRemove} className="inline-flex items-center gap-1 font-bold text-primary">
                <RotateCcw size={12} /> Undo remove
              </button>
            </div>
          )}
          <div className="space-y-2.5 md:space-y-3">
            {reviewGroups.map(([group, picks]) => (
              <div key={group} className="space-y-1.5">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] tabular-nums text-muted">{group}</p>
                <div className="flex max-h-24 flex-wrap gap-1.5 overflow-y-auto pr-1 md:max-h-none">
                  {picks.map((pick) => (
                    <span
                      key={reviewKey(pick)}
                      className="group inline-flex max-w-full items-center gap-1.5 rounded-full border border-primary/20 bg-page/70 px-2.5 py-1 text-xs font-bold text-ink/75"
                    >
                      <span className="truncate">{pick.label}</span>
                      {pick.count > 0 && <span className="font-mono text-[10px] tabular-nums text-muted">{pick.count}</span>}
                      <button
                        type="button"
                        onClick={() => removeReviewPick(pick)}
                        title={`Remove ${pick.label} from this export`}
                        className="rounded-full text-muted opacity-70 transition-opacity hover:text-flap-chg group-hover:opacity-100"
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            ))}
            {reviewPicks.length === 0 && (
              <p className="rounded-lg border border-primary/15 bg-page/50 px-3 py-2 text-sm text-muted">
                Everything is temporarily removed. Use undo or add more picks.
              </p>
            )}
          </div>
          <Link
            to="/sports/soccer"
            className="flex items-center gap-2 rounded-lg border border-dashed border-primary/30 px-3 py-2 text-sm font-semibold text-primary hover:bg-primary/8"
          >
            <Plus size={14} /> Add a pick
          </Link>
        </Panel>
      </div>

      <Panel className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <PanelHeading
            title="Export or sync"
            subtitle="Final step. Your compact review above is what these actions use."
          />
          {message && <p className="text-sm font-medium text-primary">{message}</p>}
          {!message && reminderSummary && <p className="text-sm font-medium text-primary">Reminders: {reminderSummary}</p>}
        </div>
        <div className="grid gap-2 md:grid-cols-4">
          <button type="button" onClick={() => openFlow('calendar')} className="rounded-lg border border-primary/20 bg-page/60 px-3 py-3 text-left transition-colors hover:bg-primary/8">
            <CalendarCheck size={18} />
            <span className="mt-2 block text-sm font-bold">Add to calendar</span>
            <span className="mt-1 block text-xs text-muted">Live updates or one-time import.</span>
          </button>
          <button type="button" onClick={() => openFlow('download')} className="rounded-lg border border-export/25 bg-page/60 px-3 py-3 text-left transition-colors hover:bg-export/8">
            <Download size={18} />
            <span className="mt-2 block text-sm font-bold">Download</span>
            <span className="mt-1 block text-xs text-muted">PDF, CSV, ICS, or share.</span>
          </button>
          <button type="button" onClick={() => openFlow('reminders')} className="rounded-lg border border-primary/20 bg-page/60 px-3 py-3 text-left transition-colors hover:bg-primary/8">
            <BellRing size={18} />
            <span className="mt-2 block text-sm font-bold">Reminders</span>
            <span className="mt-1 block text-xs text-muted">Kickoff and change alerts.</span>
          </button>
          <button type="button" onClick={() => openFlow('settings')} className="rounded-lg border border-primary/20 bg-page/60 px-3 py-3 text-left transition-colors hover:bg-primary/8">
            <SlidersHorizontal size={18} />
            <span className="mt-2 block text-sm font-bold">Settings</span>
            <span className="mt-1 block text-xs text-muted">Timezone and display.</span>
          </button>
        </div>
      </Panel>

      <div className="flex flex-wrap items-center gap-3 rounded-card border border-dashed border-flap-tbd/50 bg-flap-tbd/8 px-4 py-3">
        <span className="flap flap-tbd shrink-0">{t('schedule.tbdDates', undefined, prefs.locale)}</span>
        <p className="min-w-0 flex-1 text-sm text-muted">
          {tbdSlotCount ? `${tbdSlotCount} selected events still have provisional times.` : 'Saved events and followed leagues appear here. Live calendar URLs update as fixtures change.'}
        </p>
      </div>
    </div>
  )
}
