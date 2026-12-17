import assert from 'node:assert/strict'
import { renderProgramme, sizes, sportLabel, leagueCode } from './render.mjs'
import sharp from 'sharp'
assert.equal(leagueCode('IESF World Championship'),'IESF')
assert.equal(leagueCode('NBA'),'NBA')
assert.equal(leagueCode('Regional Open'),'')
assert.equal(sportLabel('american_football'),'American football')
assert.equal(sportLabel('esports'),'Esports')
assert.equal(sportLabel('ice_canoe'),'Ice canoe')
assert.equal(sportLabel(undefined),'')
const base={sport:'soccer',title:'Fútbol · Montréal',url:'https://silbosports.com/explore',proof:true}
const rows=Array.from({length:17},(_,i)=>({title:'Session '+(i+1),startsAt:'2027-03-14T04:30:00Z'}))
let total=0
for (const format of Object.keys(sizes)) {
  for(const theme of ['paper','broadcast']){
    const opts={theme,format}
    for (const n of [1,2,3,4,5,6,7,8,9,17]){
      const input={...base,kind:'weekly',rows:rows.slice(0,n)}
      const pages=await renderProgramme(input,opts)
      assert.deepEqual(pages.flatMap(a=>a.rows),input.rows)
      assert.equal(pages.length, Math.ceil(n/8))
      for (const {png} of pages) {
        const meta=await sharp(png).metadata()
        assert.deepEqual([meta.width,meta.height],sizes[format])
        assert.ok(png.length<=950000)
        total++
      }
    }
    const match={...base,kind:'matchup',sides:[{name:'Équipe de démonstration'},null]}
    const [a]=await renderProgramme(match,opts)
    const [b]=await renderProgramme(match,opts)
    assert.ok(a.png.equals(b.png))
    for(const kind of ['time','venue','postponed','cancelled','announcement','season','community','participant','correction']){
      await renderProgramme({...base,kind},opts)
      total++
    }
  }
}
await assert.rejects(renderProgramme({...base,kind:'watch'}),/Unverified/)
await assert.rejects(renderProgramme({...base,kind:'matchup',sides:[{mark:{}},null]}),/Unreviewed/)
await assert.rejects(renderProgramme({...base,kind:'matchup',shell:true,sides:[null,null]}),/shell/)
await assert.rejects(renderProgramme({...base,kind:'season',title:'X'.repeat(120)}),/shorter/)
console.log('Verified',total,'layouts plus deterministic matchup pairs and rejection cases')
