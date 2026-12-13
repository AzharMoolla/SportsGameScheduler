// Offline, deterministic design acceptance: no account, API, uploads or publishing.
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { renderAnnouncementCard, renderRoundupCard } from './graphics.mjs'

const root = fileURLToPath(new URL('../../', import.meta.url))
const out = path.join(root, '.cache', 'media-bot', 'preview')
await fs.mkdir(out, { recursive: true })
const event = {
  title: 'Northbridge vs Riverside', leagueName: 'Sample competition',
  sportKey: 'soccer', startsAt: '2027-01-17T20:00:00Z',
  participants: [{ name: 'Northbridge' }, { name: 'Riverside' }],
}
const candidate = { kind: 'fixture_confirmed', event }
const previews = []
for (const format of ['landscape', 'portrait', 'story']) {
  const filename = `matchup-${format}.png`
  const result = await renderAnnouncementCard(candidate, {
    rootDir: root, format, offlineAssetsOnly: true, outputPath: path.join(out, filename),
  })
  previews.push({ filename, width: result.width, height: result.height })
}
await renderRoundupCard({ period: 'daily', windowLabel: 'SAMPLE SCHEDULE', events: [event] }, {
  rootDir: root, format: 'landscape', outputPath: path.join(out, 'roundup-landscape.png'),
})
previews.push({ filename: 'roundup-landscape.png', width: 1200, height: 675 })
await fs.writeFile(path.join(out, 'index.html'), `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Silbo social card previews</title>
<style>body{background:#121814;color:#f4ead8;font:18px system-ui;max-width:1200px;margin:40px auto;padding:24px}img{display:block;max-width:100%;height:auto}figure{margin:40px 0}figcaption{margin:12px 0}</style>
<h1>Silbo social card previews</h1><p>Illustrative fixtures and dates only. These files are never uploaded or published. Production cards use verified event data and approved image assets.</p>
${previews.map(p => `<figure><figcaption>${p.filename} · ${p.width} × ${p.height}</figcaption><img src="${p.filename}" width="${p.width}" height="${p.height}" alt="Sample Silbo Sports schedule card in ${p.filename.includes('roundup') ? 'roundup' : 'matchup'} layout"></figure>`).join('\n')}</html>`)
console.log(`Offline previews: ${path.join(out, 'index.html')}`)
