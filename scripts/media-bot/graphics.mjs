import fs from 'node:fs/promises'
import path from 'node:path'
import { renderProgramme, sizes, stamp } from '../../design/social-templates/render.mjs'
import { buildEntityUrl } from './captions.mjs'
import { findVerifiedAsset, resolveCachedVerifiedBadge } from './media-cache.mjs'
import { sportMarker } from './sport-markers.mjs'

export const CARD_DIMENSIONS = Object.fromEntries(Object.entries(sizes).map(([name, [width, height]]) => [name, { width, height }]))

function timing(event, forcedTbd = false) {
  const uncertain = forcedTbd || event.timeTbd || event.startsAtTbd || event.startsAtPrecision === 'date'
  return uncertain ? { dateOnly: event.startsAt?.slice(0, 10) } : { startsAt: event.startsAt }
}

async function clearedMark(name, offlineOnly) {
  const entry = findVerifiedAsset(name)
  // Attribution-required portraits need a complete credit treatment before social use.
  if (!entry || !/^(?:CC0|public domain|Silbo owned)$/i.test(entry.license ?? '')) return undefined
  const image = await resolveCachedVerifiedBadge(name, { sizePx: 160, offlineOnly })
  return image ? { approved: true, bytes: image.buffer, credit: image.attributionText } : undefined
}

async function output(input, options = {}) {
  const format = options.format ?? 'landscape'
  const rendered = await renderProgramme(input, { format, theme: options.theme ?? 'broadcast', maxRowsPerPage: format === 'landscape' ? 4 : 8 })
  if (rendered.length > 4) throw new Error('This graphic needs more than four images; hold for review instead of publishing a partial carousel')
  const context = [input.sport||input.sportName||input.sportLabel?sportMarker({sportKey:input.sport,sportName:input.sportName,sportLabel:input.sportLabel}).label:'',input.gameName,input.competition].filter(Boolean).join(' · ')
  const pages = rendered.map(page => ({ buffer: page.png, svg: page.svg, rows: page.rows, page: page.page, pageCount: page.pageCount,
    altText: `${context ? context + '. ' : ''}${input.title}${page.pageCount > 1 ? ` · page ${page.page}/${page.pageCount}` : ''}. ${page.rows.length
      ? page.rows.map(row => `${[sportMarker({sportKey:row.sport,sportName:row.sportName,sportLabel:row.sportLabel}).label,row.gameName,row.competition,row.title].filter(Boolean).join(' · ')}: ${stamp(row, row.timeZone ?? input.timeZone)}`).join('; ')
      : `${input.kind === 'matchup' ? input.sides.map(side => side?.name ?? 'TBD').join(' vs ') : input.title}. ${['cancelled', 'postponed'].includes(input.kind) ? input.kind : stamp(input, input.timeZone)}`}. Silbo Sports.` }))
  if (options.outputPath) {
    await fs.mkdir(path.dirname(options.outputPath), { recursive: true })
    for (const [index, page] of pages.entries()) await fs.writeFile(index ? options.outputPath.replace(/\.png$/, `-${index + 1}.png`) : options.outputPath, page.buffer)
  }
  const [width, height] = sizes[format]
  return { buffer: pages[0].buffer, width, height, format, pages, rows: pages.flatMap(page => page.rows), attributions: [] }
}

export async function renderAnnouncementCard(candidate, options = {}) {
  const event = candidate.event
  const sides = (event.participants ?? []).filter(person => person.name)
  const matchup = candidate.kind === 'fixture_confirmed' && sides.length === 2
  const kind = ['cancelled', 'postponed'].includes(event.status) ? event.status : candidate.isCorrection ? 'correction'
    : candidate.kind === 'schedule_drop' ? 'season' : candidate.kind === 'rescheduled' ? 'time' : matchup ? 'matchup' : 'announcement'
  const input = { kind, title: event.title, gameName: event.sportKey === 'esports' ? event.gameName : undefined, competition: event.leagueName || undefined, sport: event.sportKey, sportName:event.sportName, sportLabel:event.sportLabel,
    url: buildEntityUrl(candidate).split('?')[0], timeZone: 'America/Toronto', ...timing(event, candidate.timeTbd), venue: event.venue || undefined }
  if (kind === 'matchup') {
    input.sides = await Promise.all(sides.map(async side => ({ name: side.name, mark: await clearedMark(side.name, options.offlineAssetsOnly) })))
    input.competitionMark = await clearedMark(event.leagueName, options.offlineAssetsOnly)
  }
  if (event.kind === 'tournament' && !matchup && candidate.timeTbd) input.shell = true
  return output(input, options)
}

export async function renderRoundupCard({ period, events }, options = {}) {
  if (!events.length) throw new Error('No fixtures supplied for a roundup')
  const titles = { daily: 'Next 24 hours', weekly: 'This week', monthly: 'This month' }
  return output({ kind: period, title: titles[period], timeZone: 'America/Toronto', url: 'https://silbosports.com/explore',
    rows: events.map(event => ({ id: event.id, title: event.title, sport: event.sportKey, sportName:event.sportName, sportLabel:event.sportLabel, competition: event.leagueName,
      gameName: event.sportKey === 'esports' ? event.gameName : undefined, timeZone: 'America/Toronto', ...timing(event) })) }, options)
}
