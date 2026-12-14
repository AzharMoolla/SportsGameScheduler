import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import TextToSVG from 'text-to-svg'
import { previewRoot, sportPosters, specialPosters } from './preview-policy.ts'

const dir = path.join('dist', previewRoot)
const cream = '#fff2d7', pine = '#113e32', mint = '#83cdaf', gold = '#ffd074'
const font = file => TextToSVG.loadSync('public/assets/brand/fonts/' + file + '.ttf')
const display = font('Bungee-Regular'), body = font('SpaceGrotesk-Bold'), mono = font('IBMPlexMono-Bold')
const whistle = (await fs.readFile('src/assets/silbo.svg', 'utf8')).match(/<g [\s\S]*<\/g>/)[0]

function line(face, value, x, baseline, size, max, color, slant = false) {
  const scale = Math.min(1, max / face.getWidth(value, { fontSize: size }))
  const d = face.font.getPath(value, 0, 0, size).toPathData(2)
  return `<path transform="translate(${x} ${baseline}) skewX(${slant ? -7 : 0}) scale(${scale} 1)" fill="${color}" d="${d}"/>`
}

const stories = {
  account: [['My', 'account'], 'Manage your profile and connections.', ['tennis']],
  calendar: [['Calendar', '& exports'], 'Take your schedule with you.', ['cycling']],
  alerts: [['Game', 'reminders'], 'Choose when to get a reminder.', ['basketball']],
  discord: [['Silbo on', 'Discord'], 'Find fixtures and connect your account.', ['esports']],
  fan: [['Silbo', 'Fan'], 'Compare Free and Fan features.', ['football', 'tennis']],
  guides: [['News', '& guides'], 'From Silbo Sports.', ['cricket']],
  privacy: [['Privacy', 'policy'], 'How Silbo Sports handles your data.', []],
  terms: [['Terms of', 'service'], 'Using Silbo Sports.', []],
  home: [['Every sport.', 'One schedule.'], 'Start times in your time zone.', ['basketball', 'tennis', 'baseball']],
  explore: [['Explore', 'sports'], 'Find your next game, race or fight.', ['hockey', 'track', 'combat']],
  schedule: [['My', 'schedule'], 'Your teams and events in one calendar.', ['soccer', 'basketball']],
  community: [['Community', 'leagues'], 'Share a schedule with your team.', ['custom']],
}

async function collage(keys) {
  const boundary = keys.length > 1 ? 751 : 728
  const step = (1260 - boundary) / keys.length
  let art = ''
  for (const [i, key] of keys.entries()) {
    const data = await fs.readFile('public/assets/programme/' + key + '.webp')
    const { width, height } = await sharp(data).metadata()
    const w = Math.ceil(630 * width / height)
    const focus = keys.length === 1 ? sportPosters[key]?.[2] ?? .5
      : ({ football: .73, basketball: .44, tennis: .31, baseball: .18, hockey: .47, track: .75, combat: .56, soccer: .39 })[key]
    const left = boundary + i * step
    const x = Math.round(Math.min(left - 128, Math.max(left + step - w, left + step / 2 - 50 - focus * w)))
    const image = await sharp(data).resize(w, 630).png().toBuffer()
    const right = i === keys.length - 1 ? 1400 : left + step
    art += `<clipPath id="p${i}"><path d="M${left} 0 H${right} l-128 630 H${left - 128} Z"/></clipPath>
      <g clip-path="url(#p${i})"><image x="${x}" width="${w}" height="630" xlink:href="data:image/png;base64,${image.toString('base64')}"/></g>
      <path d="M${left} 0l-128 630" stroke="${cream}" stroke-width="7"/>`
  }
  return art
}

async function poster(key, dynamic) {
  const [name, accent] = sportPosters[key] ?? ['', gold]
  const [lines, subtitle, photos] = stories[key] ?? [[name, 'Schedule'], 'Start times in your time zone.', [key]]
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1200" height="630">
    <rect width="1200" height="630" fill="${pine}"/>`
  for (let i = 0; i < 8; i++) {
    svg += `<path d="M${310 + i*33} -30 Q${705 + i*13} -20 ${708 + i*14} 350 T930 730" stroke="${mint}" opacity=".14" stroke-width="1.5" fill="none"/>`
  }
  svg += photos.length ? await collage(photos) : '<g transform="translate(701 45) scale(.74)" opacity=".6">' + whistle + '</g>'
  svg += `<g transform="translate(26 19) scale(.207)">${whistle}</g>`
  svg += line(display, 'SILBO SPORTS', 170, 100, 46, 405, cream, true)
  if (!dynamic) {
    const sizes = lines.map(t => Math.min(122, 557 / display.getWidth(t.toUpperCase(), {fontSize:1})))
    if (key === 'home') sizes[0] = 81
    const first = Math.min(sizes[0], lines[0].length > 10 ? 87 : 122)
    const second = Math.min(sizes[1], 103)
    const base = 292 - (second * .74 - first * .74 + 23)/2
    svg += line(display, lines[0].toUpperCase(), 56, base, first, 558, cream, true)
    svg += line(display, lines[1].toUpperCase(), 43, base + second*.74 + 23, second, 539, accent, true)
    svg += line(body, subtitle, 52, 466, 34, 532, cream)
  }
  svg += line(mono, 'SILBOSPORTS.COM', 52, 554, 25, 270, mint)
  for (const [i, color] of ['#ff805b', gold, cream, mint].entries()) {
    svg += `<path d="M-5 ${585 + i*16} H310 C495 ${585 + i*16} 498 ${525 + i*16} 643 ${525 + i*16} S820 ${655 + i*16} 1070 ${655 + i*16}" stroke="${pine}" stroke-width="21" fill="none"/>
      <path d="M-5 ${585 + i*16} H310 C495 ${585 + i*16} 498 ${525 + i*16} 643 ${525 + i*16} S820 ${655 + i*16} 1070 ${655 + i*16}" stroke="${color}" stroke-width="13" fill="none"/>`
  }
  await sharp(Buffer.from(svg + '</svg>')).jpeg({ quality: 91, chromaSubsampling: '4:4:4' })
    .toFile(path.join(dir, (dynamic ? 'base-' : '') + key + '.jpg'))
}

await fs.mkdir(dir, { recursive: true })
for (const key of [...Object.keys(specialPosters), ...Object.keys(sportPosters)]) {
  await poster(key, false)
  if (key === 'home' || key in sportPosters) await poster(key, true)
}

const face = font('ArchivoBlack-Regular').font
const widths = {}
for (const id of Object.keys(face.tables.cmap.glyphIndexMap)) {
  const char = String.fromCodePoint(Number(id))
  widths[char] = face.charToGlyph(char).advanceWidth / face.unitsPerEm
}
await fs.writeFile(path.join(dir, 'metrics.json'), JSON.stringify(widths))
