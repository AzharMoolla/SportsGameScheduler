import { expect, it } from 'vitest'
import { officialCalendarIcs, parseIndoorCalendar } from '../../worker/official-calendars'
import { externalIcsId, parseIcsFeed } from '../../supabase/functions/_shared/ics-feed'

function schedule(luxembourgDate = '2027-01-17') {
  const row = (id: number, name: string, day: string) => ({
    id, name, ISOStartDate: day, ISOEndDate: day, venue: { displayName: 'Athletics hall' },
  })
  const data = {
    requestParameters: { season: '2026/27', competitionGroupId: 3677 },
    items: [
      row(7244492, 'CMCM Luxembourg Indoor Meeting', luxembourgDate),
      row(7242037, 'INIT Indoor Meeting Karlsruhe', '2027-02-07'),
      ...Array.from({ length: 68 }, (_, i) => row(8100000 + i, 'Other meet', '2027-01-30')),
    ],
  }
  const flight = JSON.stringify([1, '1:{"initialData":' + JSON.stringify(data) + '}'])
  const events = parseIndoorCalendar('<script>self.__next_f.push(' + flight + ')</script>')
  return parseIcsFeed(officialCalendarIcs(events, 'Indoor Tour', new Date('2026-12-29T12:00:00Z'))).events
}

it('keeps stable calendar identities and exports only the verified meeting clocks', () => {
  const [luxembourg, karlsruhe, otherwise] = schedule()
  expect(externalIcsId('official_world_indoor_2027', luxembourg.uid))
    .toBe('official_world_indoor_2027:wa-indoor:7244492@silbosports.com')
  expect(luxembourg).toMatchObject({
    summary: 'CMCM Luxembourg Indoor Meeting',
    startsAt: '2027-01-17T15:00:00.000Z',
    endsAt: null,
    allDay: false,
  })
  expect(luxembourg.description).toContain('https://www.coque.lu/')
  expect(karlsruhe).toMatchObject({
    startsAt: '2027-02-07T15:00:00.000Z',
    endsAt: null,
    allDay: false,
  })
  expect(otherwise).toMatchObject({ allDay: true, endsAt: '2027-01-31T00:00:00.000Z' })
})

it('returns the same UID to date-only when the federation changes the meeting date', () => {
  const [luxembourg] = schedule('2027-01-18')
  expect(luxembourg).toMatchObject({
    uid: 'wa-indoor:7244492@silbosports.com',
    startsAt: '2027-01-18T00:00:00.000Z',
    endsAt: '2027-01-19T00:00:00.000Z',
    allDay: true,
  })
  expect(luxembourg.description).not.toContain('https://www.coque.lu/')
})
