import { describe, expect, test } from 'vitest'
import confirmSignupHtml from '../../../supabase/templates/confirm-signup.html?raw'
import magicLinkHtml from '../../../supabase/templates/magic-link.html?raw'
import { ALERT_KINDS, alertCopyFor } from '../../../supabase/functions/_shared/alert-copy'
import { renderSilboAlertEmail } from '../../../supabase/functions/_shared/email-template'

describe('Supabase auth email templates', () => {
  test.each([
    ['magic-link.html', magicLinkHtml],
    ['confirm-signup.html', confirmSignupHtml],
  ])('%s keeps auth tokens and CRT fallbacks intact', (_file, html) => {
    expect(html).toContain('<!doctype html>')
    expect(html.match(/{{ \.ConfirmationURL }}/g)?.length).toBeGreaterThanOrEqual(2)
    expect(html).toContain('content="light dark"')
    expect(html).toContain('background-color:#f3eddd')
    expect(html).toContain('background-color:#171b18')
    expect(html).toContain('#54ff9f')
    expect(html).toContain('#45c7d4')
    expect(html).toContain('#ef6baf')
    expect(html).toContain('#f0b93f')
    expect(html).toContain('#ff6a55')
    expect(html).toContain('class="primary-button"')
    expect(html).toContain('@media only screen and (max-width:480px)')
    expect(html).not.toContain('fonts.googleapis.com')
    expect(html).toContain('My schedule')
  })
})

describe('Channel S match notification email templates', () => {
  test('keeps a date-only event on its published date with no countdown or false timed calendar link', () => {
    const event = { title: 'Jeddah practice', starts_at: '2026-12-18T00:00:00Z', starts_at_tbd: true }
    const manageUrl = 'https://silbosports.com/settings/alerts'
    const rendered = renderSilboAlertEmail({
      appUrl: 'https://silbosports.com', event, manageUrl, kind: 'new_event',
      copy: alertCopyFor('new_event', event, manageUrl), displayTimezone: 'America/Toronto',
      calendarUrl: 'https://calendar.google.com/calendar/render?dates=20261218T000000Z',
      nowMs: Date.parse('2026-12-17T20:00:00Z'),
    })
    expect(rendered.html).toContain('Dec 18')
    expect(rendered.html).toContain('Time TBD')
    expect(rendered.html).not.toContain('Starts in about')
    expect(rendered.html).not.toContain('calendar.google.com')
    expect(rendered.text).not.toContain('7:00 PM')
    expect(rendered.text).toContain('time to be confirmed')
  })
  const sampleEvent = {
    title: 'Canada vs Switzerland',
    starts_at: '2026-06-24T19:00:00Z',
    timezone: 'America/Vancouver',
    league_name: 'FIFA World Cup',
    venue_name: 'BC Place',
  }

  test.each(ALERT_KINDS)('renders semantic ticket chrome and tabular time for %s', (kind) => {
    const manageUrl = 'https://silbosports.com/settings/alerts'
    const rendered = renderSilboAlertEmail({
      appUrl: 'https://silbosports.com',
      event: sampleEvent,
      copy: alertCopyFor(kind, sampleEvent, manageUrl),
      kind,
      eventUrl: 'https://silbosports.com/events/sample',
      manageUrl,
      displayTimezone: 'America/Toronto',
      region: 'CA',
      watch: kind === 'cancellation' ? [] : [{ name: 'TSN', url: 'https://www.tsn.ca' }],
      calendarUrl: 'https://calendar.google.com/calendar/render?action=TEMPLATE',
      nowMs: Date.parse('2026-06-24T16:00:00Z'),
    })

    expect(rendered.html).toContain('class="event-ticket"')
    expect(rendered.html).toContain('font-variant-numeric:tabular-nums')
    expect(rendered.html).toContain('America/Toronto')
    expect(rendered.html).toContain('BC Place')
    expect(rendered.html).not.toContain('fonts.googleapis.com')

    if (kind === 'cancellation') {
      expect(rendered.html).toContain('class="flap-alert"')
      expect(rendered.html).toContain('CH·S // OFF')
      expect(rendered.html).not.toContain('Add to calendar')
      expect(rendered.html).not.toContain('Starts in about')
    } else if (kind === 'time_change' || kind === 'venue_change') {
      expect(rendered.html).toContain('class="flap-amber"')
      expect(rendered.html).toContain('Add to calendar')
    } else if (kind === 'reminder' || kind === 'time_set') {
      expect(rendered.html).toContain('class="flap-ok"')
      expect(rendered.html).toContain('Starts in about 3 hours')
    } else {
      expect(rendered.html).toContain('class="flap-cyan"')
    }
  })
})
