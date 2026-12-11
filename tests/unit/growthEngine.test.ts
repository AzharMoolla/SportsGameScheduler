import { describe, expect, it } from 'vitest'
import {
  analyzeSeoSurface,
  auditMarketingLibrary,
  buildAudienceDiscoveryPack,
  buildPartnershipResearchSegments,
  computeConversionMetrics,
  lintCopyForSlop,
} from '../../scripts/marketing/growth-engine.mjs'

describe('Phase 4 deterministic autonomous marketing workflows', () => {
  it('flags AI slop clichés, hashtag walls, false guarantees, and premature checkout copy', () => {
    const clean = lintCopyForSlop(
      'Premier League Matchweek 16 kicks off Saturday at 7:30 AM ET. Convert every fixture to your timezone and export an .ics file on Silbo Sports. #PremierLeague',
    )
    expect(clean.ok).toBe(true)

    const sloppy = lintCopyForSlop(
      "It's not just a calendar, it's a game-changer! Guaranteed never to miss a match. Subscribe today for $5! #sports #soccer #nba #nfl #nhl",
    )
    expect(sloppy.ok).toBe(false)
    const ruleIds = sloppy.issues.map((i) => i.ruleId)
    expect(ruleIds).toContain('not_x_its_y')
    expect(ruleIds).toContain('ai_buzzwords')
    expect(ruleIds).toContain('false_guarantee')
    expect(ruleIds).toContain('live_billing_claim')
    expect(ruleIds).toContain('hashtag_wall')
  })

  it('audits existing marketing/social-media library without modifying preserved files', () => {
    const audit = auditMarketingLibrary()
    expect(audit.filesChecked).toBeGreaterThanOrEqual(10)
  })

  it('produces privacy-first server-aggregate conversion metrics without cookies or PII', () => {
    const metrics = computeConversionMetrics({
      totalAccounts: 200,
      usersWithFollows: 164,
      activeCalendarFeeds: 58,
      alertOptInUsers: 44,
      sharedCustomLeagues: 19,
      activeFanSubscribers: 0,
    })
    expect(metrics.ratesPct.followActivationPct).toBe(82)
    expect(metrics.ratesPct.calendarSyncAdoptionPct).toBe(29)
    expect(metrics.ratesPct.alertOptInPct).toBe(22)
    expect(metrics.ratesPct.paidFanConversionPct).toBe(0)
  })

  it('builds high-intent schedule discovery hooks, partnership segments, and SEO surface breakdown', () => {
    const pack = buildAudienceDiscoveryPack([
      { sportKey: 'soccer', upcomingCount: 2140, leagueCount: 19 },
      { sportKey: 'basketball', upcomingCount: 1205, leagueCount: 176 },
    ])
    expect(pack.f5botKeywords).toContain('sports calendar sync')
    expect(pack.activeLeadSports[0].sportKey).toBe('soccer')
    expect(buildPartnershipResearchSegments().length).toBeGreaterThanOrEqual(3)

    const seo = analyzeSeoSurface()
    expect(typeof seo.totalUrls).toBe('number')
  })
})
