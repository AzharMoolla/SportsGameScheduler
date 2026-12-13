import fs from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import TextToSVG from 'text-to-svg'
import { WORLD_ZONES, formatShortDate, formatZoneClock } from './captions.mjs'
import { monogramForEntity, resolveCachedVerifiedBadge } from './media-cache.mjs'
import { roundupRows } from './roundups.mjs'

// Reusable, zero-LLM Sharp + TextToSVG poster & announcement renderer.
// Reuses Silbo's exact fonts, traced whistle mark, CRT broadcast dark palette, and 5-color bars.

const SPORT_ACCENTS = {
  soccer: '#38e57d',
  basketball: '#ff8b3d',
  american_football: '#ffc24b',
  hockey: '#46e8ff',
  baseball: '#ff5247',
  tennis: '#b8ff4d',
  golf: '#54ff9f',
  motorsport: '#ff4f4f',
  combat_sports: '#ff4fd8',
  esports: '#8f7aff',
  darts: '#ffc24b',
  rugby: '#38e57d',
  cricket: '#46e8ff',
  multi: '#38e57d',
}

export const CARD_DIMENSIONS = {
  landscape: { width: 1200, height: 675 },
  portrait: { width: 1080, height: 1350 },
  story: { width: 1080, height: 1920 },
}

const BRAND_BARS = ['#54ff9f', '#46e8ff', '#ffd34d', '#ff4fd8', '#ff5247']

let cachedBrandKit = null

export function loadBrandKit(rootDir = process.cwd()) {
  if (cachedBrandKit && cachedBrandKit.rootDir === rootDir) return cachedBrandKit
  const fontDir = path.join(rootDir, 'public', 'assets', 'brand', 'fonts')
  const logoSvg = readFileSync(path.join(rootDir, 'public', 'assets', 'brand', 'silbo-whistle-trace.svg'), 'utf8')
  const match = logoSvg.match(/<path\s+d="([^"]+)"/)
  if (!match) throw new Error('Could not extract Silbo whistle SVG path')

  cachedBrandKit = {
    rootDir,
    logoPath: match[1],
    fonts: {
      display: TextToSVG.loadSync(path.join(fontDir, 'Bungee-Regular.ttf')),
      head: TextToSVG.loadSync(path.join(fontDir, 'ArchivoBlack-Regular.ttf')),
      sans: TextToSVG.loadSync(path.join(fontDir, 'SpaceGrotesk-Bold.ttf')),
      mono: TextToSVG.loadSync(path.join(fontDir, 'IBMPlexMono-Bold.ttf')),
    },
  }
  return cachedBrandKit
}

function asciiSafe(text) {
  return String(text ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\u00b7/g, '/')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function measureWidth(font, text, size) {
  const safe = asciiSafe(text)
  if (!safe) return 0
  return font.getMetrics(safe, { fontSize: size }).width
}

function fitSingleLine(font, text, size, maxWidth) {
  const safe = asciiSafe(text)
  if (!safe) return ''
  if (measureWidth(font, safe, size) <= maxWidth) return safe
  let cut = safe
  while (cut.length > 2 && measureWidth(font, `${cut}...`, size) > maxWidth) {
    cut = cut.slice(0, -1).trimEnd()
  }
  return `${cut}...`
}

function wrapLines(font, text, size, maxWidth, maxLines = 2) {
  const words = asciiSafe(text).split(' ').filter(Boolean)
  if (!words.length) return []
  const lines = []
  let current = ''
  for (let i = 0; i < words.length; i += 1) {
    const candidate = current ? `${current} ${words[i]}` : words[i]
    if (measureWidth(font, candidate, size) <= maxWidth || !current) {
      current = candidate
    } else {
      lines.push(current)
      current = words[i]
      if (lines.length === maxLines - 1) {
        const rest = [current, ...words.slice(i + 1)].join(' ')
        lines.push(fitSingleLine(font, rest, size, maxWidth))
        return lines
      }
    }
  }
  if (current) lines.push(fitSingleLine(font, current, size, maxWidth))
  return lines.slice(0, maxLines)
}

function textPath(font, text, { x, y, size, fill, opacity = 1, anchor = 'left top' }) {
  const safe = asciiSafe(text)
  if (!safe) return ''
  const d = font.getD(safe, { x, y, fontSize: size, anchor })
  return `<path d="${d}" fill="${fill}"${opacity === 1 ? '' : ` opacity="${opacity}"`}/>`
}

function renderColorBars(x, y, width, height = 6) {
  const gap = 8
  const segW = (width - gap * (BRAND_BARS.length - 1)) / BRAND_BARS.length
  return BRAND_BARS.map(
    (c, idx) => `<rect x="${(x + idx * (segW + gap)).toFixed(1)}" y="${y}" width="${segW.toFixed(1)}" height="${height}" rx="${height / 2}" fill="${c}"/>`,
  ).join('')
}

function renderCrestOrShieldSvg(badge, entityName, { cx, cy, radius, accent, fonts }) {
  if (badge?.dataUri) {
    const d = radius * 2
    return `
      <circle cx="${cx}" cy="${cy}" r="${radius + 3}" fill="#171b18" stroke="${accent}" stroke-width="3"/>
      <image href="${badge.dataUri}" x="${cx - radius}" y="${cy - radius}" width="${d}" height="${d}"/>
    `
  }
  const monogram = monogramForEntity(entityName)
  const fontSize = monogram.length >= 3 ? Math.round(radius * 0.62) : Math.round(radius * 0.74)
  return `
    <circle cx="${cx}" cy="${cy}" r="${radius}" fill="#121814" stroke="${accent}" stroke-opacity="0.65" stroke-width="3"/>
    <circle cx="${cx}" cy="${cy}" r="${radius - 7}" fill="none" stroke="${accent}" stroke-opacity="0.18" stroke-width="1.5"/>
    ${textPath(fonts.display, monogram, { x: cx, y: cy, size: fontSize, fill: accent, anchor: 'center middle' })}
  `
}

function extractMatchupSides(candidate) {
  const ev = candidate.event ?? {}
  const participants = ev.participants ?? []
  if (participants.length >= 2) {
    return [participants[0], participants[1]]
  }
  const parts = String(ev.title ?? '').split(/\s+(?:vs\.?|versus|v\.?)\s+/i)
  if (parts.length === 2) {
    return [{ name: parts[0].trim(), logoUrl: null }, { name: parts[1].trim(), logoUrl: null }]
  }
  return [{ name: ev.leagueName || ev.title || 'Silbo Sports', logoUrl: null }]
}

function baseShellSvg({ width, height, accent, kit, kicker }) {
  const M = 44
  const innerW = width - M * 2
  return `
    <defs>
      <linearGradient id="bgGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#171b18"/>
        <stop offset="1" stop-color="#0d110e"/>
      </linearGradient>
      <radialGradient id="accentGlow" cx="15%" cy="16%" r="65%">
        <stop offset="0" stop-color="${accent}" stop-opacity="0.18"/>
        <stop offset="1" stop-color="${accent}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="cyanGlow" cx="88%" cy="85%" r="60%">
        <stop offset="0" stop-color="#46e8ff" stop-opacity="0.11"/>
        <stop offset="1" stop-color="#46e8ff" stop-opacity="0"/>
      </radialGradient>
      <pattern id="crtLines" width="6" height="4" patternUnits="userSpaceOnUse">
        <path d="M0 1H6" stroke="#000000" stroke-opacity="0.24"/>
      </pattern>
      <pattern id="fieldGrid" width="48" height="48" patternUnits="userSpaceOnUse">
        <path d="M48 0H0V48" fill="none" stroke="${accent}" stroke-opacity="0.055"/>
      </pattern>
    </defs>
    <rect width="${width}" height="${height}" fill="url(#bgGrad)"/>
    <rect width="${width}" height="${height}" fill="url(#accentGlow)"/>
    <rect width="${width}" height="${height}" fill="url(#cyanGlow)"/>
    <rect x="${M}" y="${M}" width="${innerW}" height="${height - M * 2}" rx="26" fill="url(#fieldGrid)"/>
    <rect width="${width}" height="${height}" fill="url(#crtLines)"/>
    <rect x="14" y="14" width="${width - 28}" height="${height - 28}" rx="32" fill="none" stroke="${accent}" stroke-opacity="0.22" stroke-width="3"/>

    <g transform="translate(${M} 38)">
      <path transform="scale(0.088)" d="${kit.logoPath}" fill="${accent}" fill-rule="evenodd"/>
      ${textPath(kit.fonts.display, 'SILBO SPORTS', { x: 68, y: 2, size: 28, fill: accent })}
      ${textPath(kit.fonts.mono, 'EVERY GAME, MATCH, RACE & CARD IN YOUR CALENDAR', { x: 69, y: 34, size: 11, fill: '#f4ead8', opacity: 0.62 })}
      <rect x="${innerW - 240}" y="4" width="240" height="36" rx="10" fill="${accent}" fill-opacity="0.14" stroke="${accent}" stroke-opacity="0.45"/>
      ${textPath(kit.fonts.mono, kicker, { x: innerW - 120, y: 22, size: 13, fill: accent, anchor: 'center middle' })}
    </g>
    ${renderColorBars(M, 96, innerW, 5)}
  `
}

export async function renderAnnouncementCard(
  candidate,
  {
    format = 'landscape',
    rootDir = process.cwd(),
    outputPath = null,
    offlineAssetsOnly = false,
  } = {},
) {
  const dims = CARD_DIMENSIONS[format] ?? CARD_DIMENSIONS.landscape
  const { width, height } = dims
  const M = 44
  const innerW = width - M * 2
  const kit = loadBrandKit(rootDir)
  const ev = candidate.event ?? {}
  const accent = candidate.isCorrection ? '#ffc24b' : SPORT_ACCENTS[ev.sportKey] ?? SPORT_ACCENTS.multi

  const kickerMap = {
    fixture_confirmed: 'NEW FIXTURE',
    fight_announcement: 'FIGHT CARD',
    tournament_draw: 'DRAW LOCKED',
    race_schedule: 'RACE WEEKEND',
    time_confirmed: 'TIME SET',
    rescheduled: candidate.isCorrection ? 'CORRECTION' : 'RESCHEDULED',
    schedule_drop: 'SCHEDULE DROP',
  }
  const kicker = kickerMap[candidate.kind] ?? 'SCHEDULE SIGNAL'

  const sides = extractMatchupSides(candidate)
  const badges = await Promise.all(
    sides.map((side) =>
      resolveCachedVerifiedBadge(side.name, {
        logoUrl: side.logoUrl ?? null,
        sizePx: 120,
        offlineOnly: offlineAssetsOnly,
      }),
    ),
  )
  // Competition marks use the same reviewed-asset allowlist as portraits/crests.
  // Missing marks leave a typographic VS; no invented trophy or fetched search image.
  const competitionBadge = sides.length >= 2 && ev.leagueName
    ? await resolveCachedVerifiedBadge(ev.leagueName, { sizePx: 64, offlineOnly: offlineAssetsOnly })
    : null
  const attributions = [...new Set([...badges, competitionBadge].map((b) => b?.attributionText).filter(Boolean))]

  const panelTop = 122
  const footerH = 66
  const footerTop = height - footerH - 34
  const panelH = footerTop - panelTop - 18

  const leagueUpper = fitSingleLine(
    kit.fonts.mono,
    `${ev.leagueName || (ev.sportKey || 'SPORTS').replace('_', ' ')}${ev.venue ? `  /  ${ev.venue}` : ''}`.toUpperCase(),
    15,
    innerW - 80,
  )

  const titleText =
    candidate.isBulkDrop && candidate.bulkCount
      ? `${ev.leagueName}: ${candidate.bulkCount} Fixtures Added`
      : ev.title || 'Upcoming Event'
  const titleSize = format === 'landscape' ? 44 : 46
  const titleLines = wrapLines(kit.fonts.head, titleText.toUpperCase(), titleSize, innerW - 96, format === 'landscape' ? 2 : 3)

  const badgeRadius = format === 'landscape' ? 42 : 52
  const crestY = panelTop + (format === 'landscape' ? 88 : 118)
  const crestBlock =
    sides.length >= 2
      ? `
        ${renderCrestOrShieldSvg(badges[0], sides[0].name, { cx: M + 84, cy: crestY, radius: badgeRadius, accent, fonts: kit.fonts })}
        ${competitionBadge
          ? `${renderCrestOrShieldSvg(competitionBadge, ev.leagueName, { cx: M + 152, cy: crestY - 7, radius: 19, accent, fonts: kit.fonts })}
             ${textPath(kit.fonts.mono, 'VS', { x: M + 152, y: crestY + 25, size: 12, fill: '#ffc24b', anchor: 'center middle' })}`
          : textPath(kit.fonts.mono, 'VS', { x: M + 152, y: crestY, size: 16, fill: '#ffc24b', anchor: 'center middle' })}
        ${renderCrestOrShieldSvg(badges[1], sides[1].name, { cx: M + 220, cy: crestY, radius: badgeRadius, accent: '#46e8ff', fonts: kit.fonts })}
        ${textPath(kit.fonts.mono, leagueUpper, { x: M + 292, y: crestY - 14, size: 15, fill: accent })}
        ${textPath(
          kit.fonts.sans,
          candidate.isCorrection && candidate.changeSummary
            ? `Updated: ${candidate.changeSummary}`
            : ev.startsAt
              ? formatShortDate(ev.startsAt, candidate.timeTbd ? 'UTC' : 'America/New_York').toUpperCase()
              : 'DATE TO BE CONFIRMED',
          { x: M + 292, y: crestY + 12, size: 19, fill: '#f4ead8', opacity: 0.86 },
        )}
      `
      : `
        ${renderCrestOrShieldSvg(badges[0], sides[0].name, { cx: M + 84, cy: crestY, radius: badgeRadius, accent, fonts: kit.fonts })}
        ${textPath(kit.fonts.mono, leagueUpper, { x: M + 158, y: crestY - 14, size: 15, fill: accent })}
        ${textPath(
          kit.fonts.sans,
          ev.startsAt
            ? formatShortDate(ev.startsAt, candidate.timeTbd ? 'UTC' : 'America/New_York').toUpperCase()
            : 'SCHEDULE WINDOW ACTIVE',
          { x: M + 158, y: crestY + 12, size: 19, fill: '#f4ead8', opacity: 0.86 },
        )}
      `

  const titleStartY = crestY + badgeRadius + (format === 'landscape' ? 28 : 48)
  const titleLineStep = Math.round(titleSize * 1.2)
  const titleSvg = titleLines
    .map((line, i) => textPath(kit.fonts.head, line, { x: M + 42, y: titleStartY + i * titleLineStep, size: titleSize, fill: '#f4ead8' }))
    .join('')

  // 4-timezone clock strip at bottom of main panel
  const clockBoxH = format === 'landscape' ? 92 : 108
  const clockBoxY = panelTop + panelH - clockBoxH - 26
  const clockBoxW = innerW - 84
  const colW = clockBoxW / WORLD_ZONES.length

  const clockStripSvg =
    ev.startsAt && !candidate.timeTbd
      ? `
        <rect x="${M + 42}" y="${clockBoxY}" width="${clockBoxW}" height="${clockBoxH}" rx="16" fill="#101512" stroke="${accent}" stroke-opacity="0.38" stroke-width="2"/>
        ${WORLD_ZONES.map((z, idx) => {
          const x = M + 42 + idx * colW
          const clock = formatZoneClock(ev.startsAt, z.tz, 'America/New_York')
          return `
            ${idx > 0 ? `<line x1="${x}" y1="${clockBoxY + 14}" x2="${x}" y2="${clockBoxY + clockBoxH - 14}" stroke="${accent}" stroke-opacity="0.2"/>` : ''}
            ${textPath(kit.fonts.mono, `${z.city} (${z.label})`, { x: x + colW / 2, y: clockBoxY + 22, size: 12, fill: '#f4ead8', opacity: 0.58, anchor: 'center top' })}
            ${textPath(kit.fonts.sans, clock, { x: x + colW / 2, y: clockBoxY + 48, size: 26, fill: idx === 0 ? accent : '#f4ead8', anchor: 'center top' })}
          `
        }).join('')}
      `
      : `
        <rect x="${M + 42}" y="${clockBoxY}" width="${clockBoxW}" height="${clockBoxH}" rx="16" fill="#101512" stroke="#ffc24b" stroke-opacity="0.45" stroke-width="2"/>
        ${textPath(
          kit.fonts.mono,
          candidate.isBulkDrop
            ? 'LIVE CALENDAR SYNC + LOCAL TIMEZONE CONVERSION READY ON SILBOSPORTS.COM'
            : 'EXACT KICKOFF TIME TBD  /  FOLLOW ON SILBO FOR AUTOMATIC TIME-SET ALERT',
          { x: M + 42 + clockBoxW / 2, y: clockBoxY + clockBoxH / 2, size: 16, fill: '#ffc24b', anchor: 'center middle' },
        )}
      `

  // Optional sample fixtures list on taller portrait/story cards for schedule_drop
  let extraRowsSvg = ''
  if (format !== 'landscape' && Array.isArray(candidate.sampleEvents) && candidate.sampleEvents.length) {
    const listStartY = titleStartY + titleLines.length * titleLineStep + 36
    const maxRows = format === 'story' ? 5 : 3
    extraRowsSvg = candidate.sampleEvents
      .slice(0, maxRows)
      .map((s, idx) => {
        const ry = listStartY + idx * 74
        if (ry + 62 >= clockBoxY - 12) return ''
        const label = fitSingleLine(kit.fonts.sans, s.title, 20, clockBoxW - 180)
        const dStr = s.startsAt ? formatShortDate(s.startsAt, 'UTC').toUpperCase() : 'TBD'
        return `
          <rect x="${M + 42}" y="${ry}" width="${clockBoxW}" height="58" rx="12" fill="#121814" stroke="${accent}" stroke-opacity="0.22"/>
          ${textPath(kit.fonts.mono, dStr, { x: M + 62, y: ry + 20, size: 14, fill: accent })}
          ${textPath(kit.fonts.sans, label, { x: M + 190, y: ry + 17, size: 20, fill: '#f4ead8' })}
        `
      })
      .join('')
  }

  const attributionSvg = attributions.length
    ? textPath(kit.fonts.mono, fitSingleLine(kit.fonts.mono, attributions.join('  |  '), 10, innerW - 20), {
        x: M + 10,
        y: height - 22,
        size: 10,
        fill: '#f4ead8',
        opacity: 0.45,
      })
    : ''

  const svg = `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
    ${baseShellSvg({ width, height, accent, kit, kicker })}
    <rect x="${M}" y="${panelTop}" width="${innerW}" height="${panelH}" rx="24" fill="#212622" fill-opacity="0.92" stroke="${accent}" stroke-opacity="0.32" stroke-width="2"/>
    ${crestBlock}
    ${titleSvg}
    ${extraRowsSvg}
    ${clockStripSvg}
    <rect x="${M}" y="${footerTop}" width="${innerW}" height="${footerH}" rx="18" fill="#141916" stroke="${accent}" stroke-opacity="0.25"/>
    ${textPath(kit.fonts.sans, 'See your local time, where to watch & sync to calendar', { x: M + 26, y: footerTop + 21, size: 20, fill: '#f4ead8', opacity: 0.9 })}
    ${textPath(kit.fonts.mono, 'SILBOSPORTS.COM', { x: M + innerW - 26, y: footerTop + 23, size: 18, fill: accent, anchor: 'right top' })}
    ${attributionSvg}
  </svg>`

  const pngBuffer = await sharp(Buffer.from(svg)).png().toBuffer()
  if (outputPath) {
    await fs.mkdir(path.dirname(outputPath), { recursive: true })
    await fs.writeFile(outputPath, pngBuffer)
  }
  return { buffer: pngBuffer, width, height, format, attributions }
}

export async function renderRoundupCard(
  { period = 'daily', windowLabel = 'TODAY', events = [] },
  {
    format = 'portrait',
    rootDir = process.cwd(),
    outputPath = null,
  } = {},
) {
  const dims = CARD_DIMENSIONS[format] ?? CARD_DIMENSIONS.portrait
  const { width, height } = dims
  const M = 44
  const innerW = width - M * 2
  const kit = loadBrandKit(rootDir)
  const accent = '#38e57d'

  const periodTitles = {
    daily: 'NEXT 24 HOURS IN SPORTS',
    weekly: 'THIS WEEK IN SPORTS',
    monthly: 'MONTHLY MAJOR CALENDAR',
  }
  const headline = periodTitles[period] ?? 'SPORTS SCHEDULE ROUNDUP'
  const shown = roundupRows(events, format)

  const headerBottom = 196
  const footerH = 66
  const footerTop = height - footerH - 34
  const availH = footerTop - headerBottom - 16
  const gap = 12
  const rowH = Math.min(108, Math.floor((availH - gap * Math.max(0, shown.length - 1)) / Math.max(1, shown.length)))

  const rowsSvg = shown
    .map((ev, idx) => {
      const y = headerBottom + idx * (rowH + gap)
      const rowAccent = SPORT_ACCENTS[ev.sportKey] ?? accent
      const stubW = format === 'landscape' ? 195 : 210
      const dateStr = ev.startsAt ? formatShortDate(ev.startsAt, ev.timeTbd ? 'UTC' : 'America/New_York').toUpperCase() : 'DATE TBD'
      const timeStr =
        ev.startsAt && !ev.timeTbd
          ? `${formatZoneClock(ev.startsAt, 'America/New_York')} ET`
          : 'TIME TBD'
      const ukTime = ev.startsAt && !ev.timeTbd ? `${formatZoneClock(ev.startsAt, 'Europe/London', 'America/New_York')} UK` : ''
      const leagueStr = fitSingleLine(
        kit.fonts.mono,
        `${(ev.leagueName || ev.sportKey || 'SPORT').toUpperCase()}${ev.venue ? `  /  ${ev.venue.toUpperCase()}` : ''}`,
        13,
        innerW - stubW - 72,
      )
      const matchStr = fitSingleLine(kit.fonts.sans, ev.title, format === 'landscape' ? 23 : 24, innerW - stubW - 72)

      return `
        <g transform="translate(${M} ${y})">
          <rect width="${innerW}" height="${rowH}" rx="16" fill="#212622" stroke="${rowAccent}" stroke-opacity="0.32" stroke-width="1.5"/>
          <rect width="${stubW}" height="${rowH}" rx="16" fill="#11261a"/>
          <rect x="${stubW - 14}" width="14" height="${rowH}" fill="#11261a"/>
          <rect width="6" height="${rowH}" rx="3" fill="${rowAccent}"/>
          ${textPath(kit.fonts.mono, dateStr, { x: 20, y: Math.round(rowH * 0.16), size: 15, fill: rowAccent })}
          ${textPath(kit.fonts.mono, timeStr, { x: 20, y: Math.round(rowH * 0.47), size: 12, fill: '#f4ead8', opacity: 0.82 })}
          ${textPath(kit.fonts.mono, ukTime, { x: 20, y: Math.round(rowH * 0.73), size: 12, fill: '#f4ead8', opacity: 0.82 })}
          ${textPath(kit.fonts.mono, leagueStr, { x: stubW + 22, y: Math.round(rowH * 0.22), size: 13, fill: rowAccent, opacity: 0.9 })}
          ${textPath(kit.fonts.sans, matchStr, { x: stubW + 22, y: Math.round(rowH * 0.50), size: format === 'landscape' ? 23 : 24, fill: '#f4ead8' })}
        </g>
      `
    })
    .join('')

  const svg = `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
    ${baseShellSvg({ width, height, accent, kit, kicker: `${period.toUpperCase()} ROUNDUP` })}
    ${textPath(kit.fonts.head, headline, { x: M, y: 118, size: 38, fill: '#f4ead8' })}
    ${textPath(kit.fonts.mono, `${windowLabel.toUpperCase()}  /  TIMES SHOWN IN ET & UK  /  CONVERT TO YOUR ZONE ON SILBO`, { x: M, y: 166, size: 13, fill: accent })}
    ${rowsSvg}
    <rect x="${M}" y="${footerTop}" width="${innerW}" height="${footerH}" rx="18" fill="#141916" stroke="${accent}" stroke-opacity="0.25"/>
    ${textPath(kit.fonts.sans, 'Local times. Free calendar exports. More on Silbo.', { x: M + 26, y: footerTop + 21, size: 20, fill: '#f4ead8', opacity: 0.9 })}
    ${textPath(kit.fonts.mono, 'SILBOSPORTS.COM', { x: M + innerW - 26, y: footerTop + 23, size: 18, fill: accent, anchor: 'right top' })}
  </svg>`

  const pngBuffer = await sharp(Buffer.from(svg)).png().toBuffer()
  if (outputPath) {
    await fs.mkdir(path.dirname(outputPath), { recursive: true })
    await fs.writeFile(outputPath, pngBuffer)
  }
  return { buffer: pngBuffer, width, height, format }
}
