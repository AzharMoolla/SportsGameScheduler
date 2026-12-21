import { withInventory } from './dashboard-inventory.mjs'
import { withActivity } from './dashboard-activity.mjs'
import { withSurveys } from './dashboard-surveys.mjs'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '../..')
const roadmap = readFileSync(resolve(root, 'docs/atlas-program.md'), 'utf8')
const ledger = JSON.parse(readFileSync(resolve(root, 'docs/atlas-status.json'), 'utf8'))
const queue = JSON.parse(readFileSync(resolve(root, 'docs/data/atlas-global-expansion-queue.json'), 'utf8'))
const baseTemplate = withSurveys(readFileSync(resolve(root, 'scripts/atlas/dashboard.template.html'), 'utf8'), queue)
// Keep the local dashboard portable, including type licenses.
const asset = file => readFileSync(resolve(root, 'public/assets/brand', file))
const faces = [['Display','ArchivoBlack-Regular','archivoblack'],['Body','SpaceGrotesk-Bold','spacegrotesk'],['Mono','IBMPlexMono-Bold','ibmplexmono']]
const embedded = faces.map(([family,file,license]) =>
  '/* '+asset('fonts/licenses/'+license+'-OFL.txt').toString().replaceAll('*/','* /')+' */\n@font-face{font-family:'+family+';src:url(data:font/ttf;base64,'+asset('fonts/'+file+'.ttf').toString('base64')+')}'
).join('\n')
const rows = []
let group = ''
for (const line of roadmap.split(/\r?\n/)) {
  const heading = line.match(/^### ([A-Z])\. (.+)$/)
  if (heading) group = heading[2]
  const item = line.match(/^\d+\. ([A-Z]\d{2}) \[(\d)\/(\d)\] (.+)$/)
  if (item) rows.push({ id: item[1], group, priority: Number(item[2]), points: Number(item[3]), title: item[4] })
}
const points = rows.reduce((n,row)=>n+row.points,0)
const priorities = [0,1,2,3].map(p => rows.filter(row => row.priority === p).length)
if (rows.length !== 133 || points !== 350 || priorities.join(',') !== '42,66,23,2' || new Set(rows.map(row => row.id)).size !== rows.length) throw new Error('Atlas roadmap count or IDs changed; review dashboard parser')
for (const [id, state] of Object.entries(ledger.objectives)) {
  if (!rows.some(row => row.id === id)) throw new Error(`Unknown ledger objective: ${id}`)
  if (!['planned','in_progress','blocked','verified'].includes(state.status)) throw new Error(`Invalid status for ${id}`)
  if (state.status === 'verified' && !state.evidence) throw new Error(`Verified objective ${id} needs evidence`)
}
const template = withInventory(withActivity(baseTemplate, root, rows), root)
const payload = JSON.stringify({ rows, ledger }).replaceAll('<', '\\u003c')
writeFileSync(resolve(root, 'docs/atlas-dashboard.html'), template.replaceAll('__COUNT__',String(rows.length)).replaceAll('__POINTS__',String(points)).replace('/*__FONTS__*/',()=>embedded).replace('<!--WHISTLE-->',()=>asset('silbo-whistle-trace.svg').toString()).replace('/*__ATLAS_DATA__*/',()=>payload))
console.log(`Atlas dashboard: ${rows.length} objectives, ${rows.reduce((sum,row)=>sum+row.points,0)} planned points`)
