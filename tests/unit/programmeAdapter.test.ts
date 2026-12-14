import { expect, it } from 'vitest'
import sharp from 'sharp'
import { renderAnnouncementCard, renderRoundupCard } from '../../scripts/media-bot/graphics.mjs'

it('preserves every fixture through landscape pagination, with matching page alt text and local dates', async () => {
  const events = Array.from({ length: 9 }, (_, id) => ({ id: String(id), title: `Équipe ${id} vs Montréal ${id}`, startsAt: '2027-03-14T07:30:00Z', startsAtTbd: id === 8 }))
  const rendered = await renderRoundupCard({ period: 'monthly', events }, { format: 'landscape' })
  expect(rendered.pages).toHaveLength(3)
  expect(rendered.rows.map((row: { id: string }) => row.id)).toEqual(events.map(row => row.id))
  expect(rendered.pages[0].altText).toContain('EDT')
  expect(rendered.pages.at(-1).altText).toContain('Time TBD')
  for (const page of rendered.pages) {
    expect(page.buffer.length).toBeLessThanOrEqual(950000)
    expect(await sharp(page.buffer).metadata()).toMatchObject({ width: 1200, height: 675 })
    for (const row of page.rows) expect(page.altText).toContain(row.title)
  }
})

it('keeps cancellation art and alt text free of an obsolete start time', async () => {
  const card = await renderAnnouncementCard({ kind: 'fixture_confirmed', event: { id: 'test', title: 'Cancelled fixture', status: 'cancelled', startsAt: '2026-12-14T20:00:00Z' } }, { offlineAssetsOnly: true })
  expect(card.pages[0].altText).toContain('cancelled')
  expect(card.pages[0].altText).not.toContain('3:00')
})
