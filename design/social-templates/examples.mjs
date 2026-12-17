import { renderProgramme, stamp, sizes } from './render.mjs'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { writeFile, mkdir, readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir=new URL('./proofs/',import.meta.url)
await mkdir(dir,{recursive:true})
const mark={approved:true,credit:'Silbo • layout demonstration only',bytes:await sharp(await readFile(new URL('../../public/assets/brand/silbo-whistle-trace.svg',import.meta.url))).png().toBuffer()}
const base={proof:true, url:'https://silbosports.com/explore', timeZone:'America/Toronto', startsAt:'2027-03-14T04:30:00Z'}
const titles=['Tennis · Doubles','Basketball · Semifinal','Cycling · Stage 3','Rugby · Round 4','Cricket · Day 2','Track · Relay','Football · Final','Golf · Round 1','Swimming · Heats','Hockey · Game 4']
const rows=titles.map((title,i)=>({title,competition:['ATP','NBA','UCI','Six Nations','ICC','','EPL','PGA Tour','','NHL'][i],sport:['tennis','basketball','cycling','rugby','cricket','track','soccer','golf','swimming','hockey'][i],startsAt:new Date(Date.parse(base.startsAt)+i*3600000).toISOString()}))
const examples=[
 {kind:'matchup',title:'Club fixture',sides:[{name:'Club A'},{name:'Club B'}],competition:'Basketball · Round 1',sport:'basketball',competitionMark:mark},
 {kind:'matchup',title:'Singles · Quarterfinal',sides:[{name:'Player A'},null],sport:'tennis',dateOnly:'2027-05-24'},
 {kind:'announcement',title:'Indoor championships',competition:'Track & Field',shell:true,sport:'track',venue:'Venue TBD'},
 {kind:'programme',title:'Race weekend',rows:['Practice','Qualifying','Race'].map((title,i)=>({...rows[i],title}))},
 ...[1,2,4,8,10].map((n,i)=>({kind:['daily','daily','weekly','weekly','monthly'][i],title:['Today in sport','Two to watch','This week','Weekend guide','This month'][i],rows:rows.slice(0,n)})),
 {kind:'time',title:'Evening session',competition:'Tennis · Singles',sport:'tennis',venue:'Court 2'},
 {kind:'postponed',title:'Final round',competition:'Golf'},
 {kind:'cancelled',title:'Morning session',competition:'Cycling'},
 {kind:'season',title:'Season calendar',competition:'Basketball',window:'2027 / 28',sport:'basketball'},
 {kind:'community',title:'Community league',competition:'Fútbol · Montréal',subtitle:'Calendrier de la saison',window:'Summer 2027'},
 {kind:'correction',title:'Venue confirmed',competition:'Handball',venue:'Main hall'},
 {kind:'watch',title:'Final session',competition:'Regional viewing',viewing:{region:'CA',provider:'Sample feed',verified:true}},
 {kind:'venue',title:'Afternoon session',competition:'Track',venue:'New stadium'},
 {kind:'participant',title:'Club A vs TBD',competition:'Cup draw',startsAt:null},
 {kind:'matchup',title:'International invitational',sides:[{name:'Équipe de démonstration',mark},{name:'Clube de demonstração',mark}]},
]
const panels=[]
for(const [i,ex] of examples.entries()){
  const format=Object.keys(sizes)[i%4], theme=i%3===0?'paper':'broadcast'
  const pages=await renderProgramme({...base,...ex},{format,theme})
  assert.equal(pages.flatMap(p=>p.rows).length,ex.rows?.length??0)
  for(const p of pages){
    const name=String(i+1).padStart(2,'0')+'-'+ex.kind+'-'+format+'-'+p.page+'.png'
    await writeFile(new URL(name,dir),p.png)
    const input=await sharp(p.png).resize(520,438,{fit:'contain',background:'#303734'}).png().toBuffer()
    const n=panels.length
    panels.push({input,left:20+n%4*540,top:20+Math.floor(n/4)*458})
  }
}
await sharp({create:{width:2180,height:20+Math.ceil(panels.length/4)*458,channels:3,background:'#303734'}}).composite(panels).jpeg({quality:94}).toFile(fileURLToPath(new URL('./contact-sheet.jpg',import.meta.url)))
assert.match(stamp(rows[0],base.timeZone),/Mar 13.*11:30 PM EST/)
assert.match(stamp(rows[3],base.timeZone),/Mar 14.*3:30 AM EDT/)
console.log(panels.length+' proof pages. DST and midnight verified.')
