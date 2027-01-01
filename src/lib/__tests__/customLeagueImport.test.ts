import { describe, expect, test } from 'vitest'
import { parseCustomLeagueEventsCsv } from '../customLeagueImport'

describe('parseCustomLeagueEventsCsv', () => {
  test('preserves quoted multiline notes and prevents repeat imports', () => {
    const csv = 'date,time,title,notes\n2026-10-20,18:30,Practice,"Bring water\nUse rink 2"'
    const first = parseCustomLeagueEventsCsv(csv, { makeId: () => 'a', timezone: 'Asia/Tokyo' })
    expect(first.events[0].notes).toBe('Bring water\nUse rink 2')
    expect(first.events[0].startsAt).toBe('2026-10-20T09:30:00.000Z')
    const repeated = parseCustomLeagueEventsCsv(csv, { makeId: () => 'b', timezone: 'Asia/Tokyo', existingEvents: first.events })
    expect(repeated.events).toEqual([])
    expect(repeated.errors[0]).toContain('duplicate')
  })
  test('rejects unclosed quoted fields', () => {
    expect(parseCustomLeagueEventsCsv('date,title\n2026-10-20,"Practice', { makeId: () => 'a' }).errors).toEqual(['CSV has an unclosed quoted field.'])
  })
  test('imports natural spreadsheet columns into custom events', () => {
    let id = 0
    const result = parseCustomLeagueEventsCsv(
      [
        'Date,Time,Event,Opponent,Location,Arrive,Uniform,Notes',
        '2026-07-04,18:30,Practice,Eagles,"Maple Arena, Rink 2",30,White,"Bring water, tape"',
      ].join('\n'),
      { makeId: () => `event-${(id += 1)}` },
    )

    expect(result.errors).toEqual([])
    expect(result.events).toHaveLength(1)
    expect(result.events[0]).toMatchObject({
      id: 'event-1',
      title: 'Practice',
      opponent: 'Eagles',
      venue: 'Maple Arena, Rink 2',
      arriveEarlyMinutes: 30,
      uniformColor: 'White',
      notes: 'Bring water, tape',
      status: 'scheduled',
    })
    expect(result.events[0].startsAt).toBe(new Date('2026-07-04T18:30:00').toISOString())
  })

  test('reports skipped rows without failing the whole import', () => {
    const result = parseCustomLeagueEventsCsv(
      ['date,time,title', '2026-07-04,18:30,', 'bad-date,12:00,Valid title'].join('\n'),
      { makeId: () => 'event-1' },
    )

    expect(result.events).toEqual([])
    expect(result.errors).toEqual(['Row 2: missing title.', 'Row 3: missing or invalid date/time.'])
  })

  test('accepts explicit startsAt and status fields', () => {
    const result = parseCustomLeagueEventsCsv(
      ['startsAt,title,status', '2026-08-10T20:00:00Z,Semifinal,postponed'].join('\n'),
      { makeId: () => 'event-1' },
    )

    expect(result.errors).toEqual([])
    expect(result.events[0].startsAt).toBe('2026-08-10T20:00:00.000Z')
    expect(result.events[0].status).toBe('postponed')
  })
})

test('holds untimed games and invalid clocks while preserving verified offset starts', () => {
  const result = parseCustomLeagueEventsCsv([
    'date,time,start,title',
    '2027-02-14,,,Awaiting start',
    '2027-02-30,18:30,,Invalid date',
    '2027-03-14,02:30,,Clock-change gap',
    ',,2027-02-30T09:30:00-05:00,Invalid explicit date',
    ',,2027-11-07T01:30:00-05:00,Confirmed offset',
  ].join('\n'), { makeId: () => 'event-1', timezone: 'America/Toronto' })
  expect(result.events.map(event => ({ title: event.title, at: event.startsAt }))).toEqual([
    { title: 'Confirmed offset', at: '2027-11-07T06:30:00.000Z' },
  ])
  expect(result.errors).toEqual([2, 3, 4, 5].map(row => `Row ${row}: missing or invalid date/time.`))
})
