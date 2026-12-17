import { describe, expect, it } from 'vitest'
import sharp from 'sharp'
import {
  BotLedger,
  buildSemanticFingerprint,
  classifyAnnouncementKind,
  collapseBulkImports,
  computeSourceConfidence,
  evaluateCandidates,
  scoreNewsworthiness,
} from '../../scripts/media-bot/detector.mjs'
import {
  buildAnnouncementCaptions,
  buildRoundupCaptions,
  estimateXLength,
  formatZoneClock,
} from '../../scripts/media-bot/captions.mjs'
import { findVerifiedAsset, monogramForEntity } from '../../scripts/media-bot/media-cache.mjs'
import { renderAnnouncementCard, renderRoundupCard } from '../../scripts/media-bot/graphics.mjs'
import { PostizClient, PostizError } from '../../scripts/media-bot/postiz-client.mjs'
import { selectRoundupEvents, roundupRows, roundupFingerprint, formatRoundupWindowLabel } from '../../scripts/media-bot/roundups.mjs'

describe('media-bot detector, deduplication, bulk protection, and budgets', () => {
  it('separates fixture blocks and keeps sport cues, complete times and tracked links', () => {
    const events = [
      { title: 'Atalanta vs Genoa', sportKey: 'soccer', startsAt: '2026-12-14T17:30:00Z' },
      { title: 'Ottawa Senators vs Buffalo Sabres', sportKey: 'hockey', startsAt: '2026-12-14T19:00:00Z' },
    ]
    const captions = buildRoundupCaptions('daily', events, 'Mon, Dec 14, 2026')
    for (const text of [captions.x, captions.bluesky]) {
      expect(text).toContain('⚽ Atalanta vs Genoa\nMon, Dec 14 · 12:30 PM ET\n\n🏒 Ottawa Senators')
      expect(text).toContain('Mon, Dec 14 · 2:00 PM ET\n\nFind your games in local time:\nhttps://silbosports.com/explore?')
      expect(text).not.toContain('Fan adds reminders')
    }
    expect(estimateXLength(captions.x)).toBeLessThanOrEqual(278)
    expect([...captions.bluesky].length).toBeLessThanOrEqual(298)
    const uncertain = buildRoundupCaptions('weekly', [{ ...events[0], startsAt: '2026-12-14T00:00:00Z', startsAtPrecision: 'date' }], 'Dec 14 - Dec 21, 2026')
    expect(uncertain.bluesky).toContain('Mon, Dec 14 · Time TBD')
    expect(uncertain.bluesky).not.toContain('7:00 PM')
    const long = buildRoundupCaptions('daily', [{ ...events[0], title: 'An exceptionally long international club name '.repeat(20) }, events[1]], 'Mon, Dec 14, 2026')
    expect([...long.bluesky].length).toBeLessThanOrEqual(298)
    expect(long.bluesky).not.toContain('An exceptionally long')
    expect(long.bluesky).not.toContain('Mon, Dec 14')
    expect(long.bluesky).toContain('utm_source=bluesky')
  })

  it('names the sourced esport and competition without guessing missing titles', async () => {
    const events = [
      { id: '1', title: 'Blue vs Gold', sportKey: 'esports', gameName: 'Counter-Strike', leagueName: 'IESF World Championship', startsAt: '2026-12-17T07:30:00Z' },
      { id: '2', title: 'Red vs Green', sportKey: 'esports', leagueName: 'Open Finals', startsAt: '2026-12-17T09:30:00Z' },
    ]
    const card = await renderRoundupCard({ period: 'daily', events }, { format: 'portrait' })
    expect(card.pages[0].altText).toContain('Esports · Counter-Strike · IESF World Championship · Blue vs Gold')
    expect(card.pages[0].altText).toContain('Esports · Open Finals · Red vs Green')
    const captions = buildRoundupCaptions('daily', events, 'Thu, Dec 17, 2026')
    for (const text of [captions.x, captions.bluesky]) expect(text).toContain('Counter-Strike · IESF · Blue vs Gold')
  })

  it('fits the complete seven-game daily roundup into one portrait instead of a cropped multi-image grid', async () => {
    const events = Array.from({ length: 7 }, (_, i) => ({ id: String(i), title: i === 0 ? 'Ottawa Senators vs Buffalo Sabres' : `Home team ${i} vs Away team ${i}`, startsAt: '2026-12-14T19:00:00Z', sportKey: 'hockey' }))
    const card = await renderRoundupCard({ period: 'daily', events }, { format: 'portrait' })
    expect(card.pages).toHaveLength(1)
    expect(card.rows.map(row => row.id)).toEqual(events.map(row => row.id))
    for (const event of events) expect(card.pages[0].altText).toContain('Hockey · ' + event.title)
    const metadata = await sharp(card.buffer).metadata()
    expect([metadata.width, metadata.height]).toEqual([1080, 1350])
    expect(card.buffer.length).toBeLessThan(950000)
  })

  it('keeps consecutive rematches but collapses exact cross-provider copies in roundups', () => {
    const game = { id: 'a', title: 'Lakers vs Warriors', leagueName: 'NBA', sportKey: 'basketball', startsAt: '2026-12-14T02:00:00Z', startsAtPrecision: 'exact', participants: [{ name: 'Lakers' }, { name: 'Warriors' }] }
    const selected = selectRoundupEvents([game, { ...game, id: 'copy', providerKey: 'other' }, { ...game, id: 'b', startsAt: '2026-12-15T02:00:00Z' }], 'weekly')
    expect(selected.map(row => row.id)).toEqual(['a', 'b'])
  })
  it('keeps the CTA and limits captions and alt text to the actual image rows', () => {
    const events = Array.from({ length: 8 }, (_, i) => ({ title: `Team ${i} home vs Team ${i} away`, startsAt: '2026-12-14T00:00:00Z' }))
    const shown = roundupRows(events, 'landscape')
    const captions = buildRoundupCaptions('daily', shown, 'Sun, Dec 13, 2026')
    expect(shown).toHaveLength(4)
    expect(captions.altText).toContain(events[3].title)
    expect(captions.altText).not.toContain(events[4].title)
    expect(captions.x).toContain('Fan adds reminders.')
    expect(captions.bluesky).toContain('Fan adds reminders.')
    expect(estimateXLength(captions.x)).toBeLessThanOrEqual(280)
    expect(captions.threads).toContain('Mon 12:00 AM UK')
    expect([...captions.threads].length).toBeLessThanOrEqual(500)
    expect([...captions.mastodon].length).toBeLessThanOrEqual(500)
  })

  it('shows cross-midnight weekday changes and uses timezone rules across DST', () => {
    expect(formatZoneClock('2026-12-14T00:00:00Z', 'Europe/London', 'America/New_York')).toBe('Mon 12:00 AM')
    expect(formatZoneClock('2026-12-13T23:00:00Z', 'Europe/London', 'America/New_York')).toBe('11:00 PM')
    expect(formatZoneClock('2026-03-29T23:30:00Z', 'Europe/London', 'America/New_York')).toBe('Mon 12:30 AM')
    expect(roundupFingerprint('daily', new Date('2026-12-13T23:59:00Z'))).toBe(roundupFingerprint('daily', new Date('2026-12-14T00:01:00Z')))
    expect(roundupFingerprint('daily', new Date('2026-12-14T05:01:00Z'))).not.toBe(roundupFingerprint('daily', new Date('2026-12-14T00:01:00Z')))
    expect(formatRoundupWindowLabel('weekly', new Date('2026-12-25T02:00:00Z'))).toBe('Dec 24 - Dec 31, 2026')
  })

  it('does not advertise date-only fixtures as confirmed starts in the next 24 hours', () => {
    const row = { id: 'date-only', title: 'World Darts Championship', leagueName: 'PDC Darts', sportKey: 'darts', startsAt: '2026-12-14T00:00:00Z', startsAtTbd: true }
    expect(selectRoundupEvents([row], 'daily')).toHaveLength(0)
    expect(selectRoundupEvents([row], 'weekly')).toHaveLength(1)
  })
  it('scores Tier-1 marquee fixtures high and rejects TBD placeholders', () => {
    const uclFinal = {
      id: 'ev-1',
      title: 'Arsenal vs Real Madrid',
      leagueName: 'UEFA Champions League',
      sportKey: 'soccer',
      startsAt: '2027-02-18T20:00:00Z',
      startsAtTbd: false,
      providerKey: 'apisports',
      participants: [{ name: 'Arsenal' }, { name: 'Real Madrid' }],
    }
    const tbdMatch = {
      ...uclFinal,
      id: 'ev-2',
      title: 'TBD vs TBD',
      participants: [{ name: 'TBD' }, { name: 'TBD' }],
    }

    const kind = classifyAnnouncementKind(uclFinal)
    expect(kind).toBe('fixture_confirmed')
    expect(scoreNewsworthiness(uclFinal, kind)).toBeGreaterThanOrEqual(65)
    expect(scoreNewsworthiness(tbdMatch, 'fixture_confirmed')).toBe(0)
  })

  it('penalizes duplicate midnight-UTC placeholder clusters in source confidence', () => {
    const feSession = {
      id: 'fe-1',
      title: 'Jeddah ePrix Qualifying',
      leagueName: 'Formula E',
      sportKey: 'motorsport',
      startsAt: '2026-12-18T00:00:00Z',
      startsAtTbd: false,
      providerKey: 'thesportsdb',
    }
    const cleanConfidence = computeSourceConfidence(feSession, { duplicateMidnightCluster: false })
    const penalizedConfidence = computeSourceConfidence(feSession, { duplicateMidnightCluster: true })
    expect(cleanConfidence).toBeGreaterThanOrEqual(0.75)
    expect(penalizedConfidence).toBeLessThan(0.65)
  })

  it('collapses bulk provider hydration bursts into a single schedule_drop announcement', () => {
    const baseTime = Date.parse('2026-12-10T18:17:08Z')
    const burst = Array.from({ length: 14 }, (_, idx) => ({
      event: {
        id: `epl-${idx}`,
        leagueId: 'league-epl',
        leagueName: 'Premier League',
        sportKey: 'soccer',
        title: `Club ${idx} vs Club ${idx + 20}`,
        startsAt: new Date(baseTime + (idx + 3) * 86_400_000).toISOString(),
        startsAtTbd: false,
        providerKey: 'thesportsdb',
      },
      change: {
        changeType: 'new_event',
        createdAt: new Date(baseTime + idx * 500).toISOString(),
      },
    }))

    const collapsed = collapseBulkImports(burst)
    expect(collapsed).toHaveLength(1)
    expect(collapsed[0].isBulkDrop).toBe(true)
    expect(collapsed[0].bulkCount).toBe(14)

    const ledger = new BotLedger(null)
    const { accepted } = evaluateCandidates(burst, ledger)
    expect(accepted).toHaveLength(1)
    expect(accepted[0].kind).toBe('schedule_drop')
  })

  it('deduplicates cross-provider duplicates and emits bounded corrections when kickoff moves', () => {
    const ledger = new BotLedger(null)
    const apisportsNba = {
      id: 'nba-api-1',
      title: 'Boston Celtics vs Los Angeles Lakers',
      leagueName: 'NBA',
      sportKey: 'basketball',
      startsAt: '2026-12-25T22:00:00Z',
      startsAtTbd: false,
      status: 'scheduled',
      venue: 'TD Garden',
      providerKey: 'apisports',
      participants: [{ name: 'Boston Celtics' }, { name: 'Los Angeles Lakers' }],
    }
    const sportsDbDuplicate = {
      ...apisportsNba,
      id: 'nba-tsdb-99',
      providerKey: 'thesportsdb',
    }

    const firstEval = evaluateCandidates([{ event: apisportsNba, change: { changeType: 'new_event' } }], ledger)
    expect(firstEval.accepted).toHaveLength(1)
    ledger.recordPublished(firstEval.accepted[0], { postId: 'postiz-101', dryRun: false })

    // Cross-provider duplicate with different UUID must be rejected
    const dupEval = evaluateCandidates([{ event: sportsDbDuplicate, change: { changeType: 'new_event' } }], ledger)
    expect(dupEval.accepted).toHaveLength(0)
    expect(dupEval.rejected[0].reason).toBe('duplicate_fingerprint')

    // Major 2-hour reschedule emits a correction referencing prior postId
    const rescheduled = {
      ...apisportsNba,
      startsAt: '2026-12-26T00:30:00Z',
    }
    const corrEval = evaluateCandidates(
      [{ event: rescheduled, change: { changeType: 'time_change', oldStartsAt: apisportsNba.startsAt, newStartsAt: rescheduled.startsAt } }],
      ledger,
    )
    expect(corrEval.accepted).toHaveLength(1)
    expect(corrEval.accepted[0].isCorrection).toBe(true)
    expect(corrEval.accepted[0].previousPostId).toBe('postiz-101')
  })

  it('enforces hourly, spacing, sport-daily, X monthly cap, and $0 API spend cap', () => {
    const ledger = new BotLedger(null, {
      maxPostsPerHour: 2,
      minMinutesBetweenPosts: 15,
      monthlySpendCapUsd: 0,
      monthlyXPostCap: 1,
    })
    const t0 = new Date('2026-12-11T12:00:00Z')

    expect(ledger.canPublish('soccer', { estimatedCostUsd: 0.01, now: t0 })).toEqual({
      allowed: false,
      reason: 'monthly_api_spend_cap_exceeded',
    })

    const sampleCandidate = {
      fingerprint: buildSemanticFingerprint({
        kind: 'fixture_confirmed',
        sportKey: 'soccer',
        leagueName: 'Premier League',
        title: 'Liverpool vs Arsenal',
        startsAt: '2026-12-20T16:30:00Z',
      }),
      kind: 'fixture_confirmed',
      event: { id: 'e1', title: 'Liverpool vs Arsenal', sportKey: 'soccer', startsAt: '2026-12-20T16:30:00Z' },
    }
    ledger.recordPublished(sampleCandidate, { platforms: ['x'], dryRun: false }, t0)

    // Immediate next post blocked by 15-minute minimum spacing
    expect(ledger.canPublish('basketball', { platform: 'bluesky', now: new Date('2026-12-11T12:05:00Z') })).toEqual({
      allowed: false,
      reason: 'min_spacing_not_elapsed',
    })

    // After 20 minutes, Bluesky is allowed but X is blocked by monthlyXPostCap = 1
    const t20 = new Date('2026-12-11T12:20:00Z')
    expect(ledger.canPublish('basketball', { platform: 'bluesky', now: t20 }).allowed).toBe(true)
    expect(ledger.canPublish('basketball', { platform: 'x', now: t20 })).toEqual({
      allowed: false,
      reason: 'monthly_x_post_cap_reached',
    })
  })
})

describe('zero-LLM captions, verified media rights, Postiz safety gate, and Sharp graphics', () => {
  it('keeps X captions strictly within 280 weighted characters and requires zero LLM tokens', () => {
    const captions = buildAnnouncementCaptions({
      kind: 'fight_announcement',
      isCorrection: false,
      timeTbd: false,
      event: {
        id: '0ae483cb-59bd-40a2-9ce9-c08976df24ab',
        title: 'Oleksandr Usyk vs Tyson Fury — Heavyweight Championship Main Card',
        leagueName: 'Boxing',
        sportKey: 'combat_sports',
        venue: 'Principality Stadium, Cardiff',
        startsAt: '2026-12-19T22:00:00Z',
      },
    })
    expect(estimateXLength(captions.x)).toBeLessThanOrEqual(280)
    expect(captions.x).toContain('https://silbosports.com/events/0ae483cb-59bd-40a2-9ce9-c08976df24ab')
    expect([...captions.bluesky].length).toBeLessThanOrEqual(300)

    const roundup = buildRoundupCaptions(
      'weekly',
      [
        { title: 'Liverpool vs Arsenal', leagueName: 'Premier League', startsAt: '2026-12-13T16:30:00Z' },
        { title: 'Celtics vs Knicks', leagueName: 'NBA', startsAt: '2026-12-14T00:30:00Z' },
      ],
      'Dec 11 - Dec 18, 2026',
    )
    expect(estimateXLength(roundup.x)).toBeLessThanOrEqual(280)
  })

  it('approves only manifest-cleared portraits and falls back to monograms for unverified URLs', () => {
    expect(findVerifiedAsset('Novak Djokovic')?.license).toBe('CC BY-SA 2.0')
    expect(findVerifiedAsset('Random Unlicensed Player', 'https://untrusted.example/photo.jpg')).toBeNull()
    expect(monogramForEntity('Real Madrid')).toBe('RM')
  })

  it('blocks live public Postiz posting unless SILBO_BOT_APPROVE_PUBLIC_POSTING is explicitly true', async () => {
    const unapprovedLive = new PostizClient({
      baseUrl: 'https://postiz.example.internal',
      apiKey: 'pos_test_placeholder',
      publishMode: 'now',
      approvePublicPosting: false,
    })
    await expect(
      unapprovedLive.publishMultiPlatform({
        targets: [{ platform: 'x', integrationId: 'int-1', content: 'Test' }],
        pngBuffer: null,
      }),
    ).rejects.toThrowError(PostizError)

    const dryRunClient = new PostizClient({ publishMode: 'dry-run' })
    const dryRes = await dryRunClient.publishMultiPlatform({
      targets: [{ platform: 'x', integrationId: 'int-1', content: 'Test' }],
      pngBuffer: null,
    })
    expect(dryRes.dryRun).toBe(true)
  })

  it('balances multi-sport roundups and renders crisp Sharp PNG cards at exact dimensions', async () => {
    const events = [
      { id: '1', title: 'Arsenal vs Chelsea', leagueName: 'Premier League', sportKey: 'soccer', startsAt: '2026-12-14T16:30:00Z', startsAtTbd: false },
      { id: '2', title: 'Liverpool vs Tottenham', leagueName: 'Premier League', sportKey: 'soccer', startsAt: '2026-12-14T19:00:00Z', startsAtTbd: false },
      { id: '3', title: 'Man City vs Villa', leagueName: 'Premier League', sportKey: 'soccer', startsAt: '2026-12-15T20:00:00Z', startsAtTbd: false },
      { id: '4', title: 'Lakers vs Warriors', leagueName: 'NBA', sportKey: 'basketball', startsAt: '2026-12-15T03:00:00Z', startsAtTbd: false },
    ]
    const selected = selectRoundupEvents(events, 'weekly')
    // Max 2 per sport prevents soccer from crowding out NBA
    expect(selected.filter((e) => e.sportKey === 'soccer')).toHaveLength(2)
    expect(selected.filter((e) => e.sportKey === 'basketball')).toHaveLength(1)

    const announceCard = await renderAnnouncementCard(
      {
        kind: 'fixture_confirmed',
        isCorrection: false,
        timeTbd: false,
        event: events[0],
      },
      { format: 'landscape', offlineAssetsOnly: true },
    )
    const meta1 = await sharp(announceCard.buffer).metadata()
    expect(meta1.width).toBe(1200)
    expect(meta1.height).toBe(675)

    const roundupCard = await renderRoundupCard(
      { period: 'weekly', windowLabel: 'Dec 11 - Dec 18, 2026', events: selected },
      { format: 'portrait' },
    )
    const meta2 = await sharp(roundupCard.buffer).metadata()
    expect(meta2.width).toBe(1080)
    expect(meta2.height).toBe(1350)
  })
})
