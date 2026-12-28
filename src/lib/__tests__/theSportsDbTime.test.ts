import { describe, expect, test } from 'vitest'
import { isUnconfirmedMidnightPlaceholder, retainVerifiedDayClock, theSportsDbStartsAt } from '../../../supabase/functions/_shared/thesportsdb-time'
import { eventToVevent } from '../../../supabase/functions/_shared/ics'

describe('TheSportsDB midnight-UTC TBD normalization', () => {
  test('retains an official day start across placeholder refreshes but accepts a changed date or exact clock', () => {
    const clock = {
      scope: 'first_session_of_day', provider_date: '2026-12-28', starts_at: '2026-12-28T12:30:00Z',
      source_url: 'https://example.test/official-day-programme',
    }
    const prior = { starts_at: clock.starts_at, metadata: { official_schedule_clock: clock } }
    const placeholder = theSportsDbStartsAt({ dateEvent: clock.provider_date }, 'darts')
    expect(retainVerifiedDayClock(placeholder, prior)).toEqual({ iso: '2026-12-28T12:30:00.000Z', tbd: false, verifiedClock: clock })
    for (const timing of [
      theSportsDbStartsAt({ dateEvent: '2026-12-29' }, 'darts'),
      theSportsDbStartsAt({ dateEvent: clock.provider_date, strTime: '14:00:00' }, 'darts'),
    ]) expect(retainVerifiedDayClock(timing, prior)).toEqual({ ...timing, verifiedClock: null })
    expect(retainVerifiedDayClock(placeholder, { ...prior, starts_at: '2026-12-28T12:00:00Z' }))
      .toEqual({ ...placeholder, verifiedClock: null })
  })
  test('preserves an explicitly confirmed midnight and accepts timezone-suffixed time fields', () => {
    expect(isUnconfirmedMidnightPlaceholder({ startsAt: '2027-01-18T00:00:00Z', providerKey: 'thesportsdb', sportKey: 'tennis', precision: 'exact' })).toBe(false)
    expect(theSportsDbStartsAt({ dateEvent: '2027-01-18', strTime: '02:00:00Z' }, 'tennis')).toEqual({ iso: '2027-01-18T02:00:00.000Z', tbd: false })
    expect(theSportsDbStartsAt({ dateEvent: '2027-01-18', strTimeLocal: '19:00:00' }, 'tennis').tbd).toBe(true)
  })
  test('marks unconfirmed 00:00:00Z motorsport, golf, snooker, and darts rows as TBD even when strTimestamp is present', () => {
    const jeddahPractice = theSportsDbStartsAt(
      {
        strTimestamp: '2026-12-18T00:00:00',
        dateEvent: '2026-12-18',
        strTime: '00:00:00',
      },
      'motorsport',
    )
    expect(jeddahPractice).toEqual({
      iso: '2026-12-18T00:00:00.000Z',
      tbd: true,
    })

    const snookerRound = theSportsDbStartsAt(
      {
        strTimestamp: '2026-12-12T00:00:00',
        dateEvent: '2026-12-12',
        strTime: '00:00:00',
      },
      'snooker',
    )
    expect(snookerRound.tbd).toBe(true)
  })

  test('preserves confirmed non-midnight motorsport session times', () => {
    const vegasGp = theSportsDbStartsAt(
      {
        strTimestamp: '2026-11-22T06:00:00',
        dateEvent: '2026-11-22',
        strTime: '06:00:00',
      },
      'motorsport',
    )
    expect(vegasGp).toEqual({
      iso: '2026-11-22T06:00:00.000Z',
      tbd: false,
    })
  })

  test('preserves real 7:00 PM EST North American team games occurring at 00:00:00Z', () => {
    const nhl7pmEst = theSportsDbStartsAt(
      {
        strTimestamp: '2026-12-12T00:00:00',
        dateEvent: '2026-12-12',
        dateEventLocal: '2026-12-11',
        strTime: '00:00:00',
        strTimeLocal: '19:00:00',
        idHomeTeam: '134852',
        idAwayTeam: '134848',
      },
      'hockey',
    )
    expect(nhl7pmEst).toEqual({
      iso: '2026-12-12T00:00:00.000Z',
      tbd: false,
    })
  })

  test('marks explicit 00:00:00 local + 00:00:00 UTC team placeholders as TBD', () => {
    const unconfirmedMatch = theSportsDbStartsAt(
      {
        strTimestamp: '2027-03-14T00:00:00',
        dateEvent: '2027-03-14',
        dateEventLocal: '2027-03-14',
        strTime: '00:00:00',
        strTimeLocal: '00:00:00',
        idHomeTeam: '1',
        idAwayTeam: '2',
      },
      'soccer',
    )
    expect(unconfirmedMatch.tbd).toBe(true)
  })

  test('calendar feed defense-in-depth renders unconfirmed 00:00Z motorsport rows as all-day tentative without false VALARMs', () => {
    const effectiveTbd = isUnconfirmedMidnightPlaceholder({
      startsAt: '2026-12-18T00:00:00+00:00',
      startsAtTbd: false,
      providerKey: 'thesportsdb',
      sportKey: 'motorsport',
      hasMatchupTeams: false,
    })
    expect(effectiveTbd).toBe(true)

    const vevent = eventToVevent(
      {
        id: 'babaa1a1-0000-0000-0000-000000000001',
        title: 'Jeddah ePrix Qualifying',
        starts_at: '2026-12-18T00:00:00.000Z',
        starts_at_tbd: effectiveTbd,
        updated_at: '2026-12-10T00:00:00.000Z',
        version: 1,
        status: 'scheduled',
        sport_key: 'motorsport',
        league_name: 'Formula E',
      },
      { reminderMinutes: [60], appUrl: 'https://silbosports.com' },
    )
    expect(vevent).toContain('DTSTART;VALUE=DATE:20261218')
    expect(vevent).toContain('STATUS:TENTATIVE')
    expect(vevent).not.toContain('BEGIN:VALARM')
  })
})
