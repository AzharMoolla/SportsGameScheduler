import { leagueCode, sportKey, sportLabel } from './labels.mjs'
export { leagueCode, sportLabel } from './labels.mjs'
import sharp from 'sharp'
import TextToSVG from 'text-to-svg'
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export const sizes = { landscape:[1200,675], square:[1080,1080], portrait:[1080,1350], story:[1080,1920] }
export const inks = {
  paper:{ page:'#fff2d7', type:'#132820', secondary:'#315849', panel:'#f5e5c5' },
  broadcast:{ page:'#10241e', type:'#fff2d7', secondary:'#b7d7c9', panel:'#19362e' },
}
const base = fileURLToPath(new URL('../../public/assets/', import.meta.url))
const posters = new Set(readdirSync(base+'programme').filter(f=>f.endsWith('.webp')))
const fonts = ['ArchivoBlack-Regular','SpaceGrotesk-Bold','IBMPlexMono-Bold','Bungee-Regular']
  .map(name => TextToSVG.loadSync(base+'brand/fonts/'+name+'.ttf'))
const logo = readFileSync(base+'brand/silbo-whistle-trace.svg','utf8').match(/<path\s+d="([^"]+)"/)[1]
const stripes = ['#ffd074','#fd926a','#ffe6ad','#96d8d7','#79c7a1']
const accentBySport = { track:'#ffdc38', athletics:'#ffdc38', baseball:'#ff5935', basketball:'#ffab54', hockey:'#86c9e5', soccer:'#82dba3', tennis:'#c7e778', esports:'#c2a8ef' }
const clean = value => String(value ?? '').normalize('NFC').trim().replace(/\s+/g,' ')
const kinds = { matchup:'Head to head', announcement:'On the calendar', programme:'Event programme', daily:'Daily roundup', weekly:'Weekly roundup', monthly:'Monthly roundup', correction:'Correction', time:'Time change', venue:'Venue change', participant:'Lineup change', watch:'Viewing update', postponed:'Postponed', cancelled:'Cancelled', season:'Schedule release', community:'Community league' }
export function stamp(item, zone='UTC') {
  if (item.startsAt && !item.dateOnly) {
    if (!/(Z|[+-]\d\d:\d\d)$/.test(item.startsAt)) throw Error('Supply an ISO timestamp with offset')
    return new Intl.DateTimeFormat('en-US',{ timeZone:zone, month:'short', day:'numeric', year:'numeric', hour:'numeric',minute:'2-digit', timeZoneName:'short' }).format(new Date(item.startsAt))
  }
  if (!item.dateOnly) return 'Date and time TBD'
  const day = new Date(item.dateOnly+'T12:00:00Z')
  if (day.toISOString().slice(0,10)!==item.dateOnly) throw Error('Invalid local date')
  return day.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})+' · Time TBD'
}
function layout(value, face, limit, max, min, lines) {
  const text = clean(value)
  if (!text) throw Error('Missing text')
  const font = [fonts[face],fonts[1],fonts[0]].find(f=>Array.from(text).every(c=>f.font.charToGlyphIndex(c)))
  if (!font) throw Error('Missing glyph. Supply an approved display translation for '+text)
  for (let size=max;size>=min;size--) {
    const fits = s=>font.getMetrics(s,{fontSize:size}).width <= limit
    const rows=[]
    for (const word of text.split(' ')) {
      if (rows.length && fits(rows.at(-1)+' '+word)) rows[rows.length-1]+=' '+word
      else rows.push(word)
    }
    if (rows.length<=lines && rows.every(fits)) return {font,rows,size}
  }
  throw Error('Needs shorter approved display text: '+text)
}

export async function renderProgramme(input,{format='landscape',theme='broadcast',maxBytes=950000,maxRowsPerPage=8}={}) {
  if (!Number.isInteger(maxRowsPerPage) || maxRowsPerPage<1 || maxRowsPerPage>8) throw Error('Invalid page row limit')
  const [W,H]=sizes[format]??[]
  const palette = inks[theme]
  if (!W || !palette || !Object.hasOwn(kinds,input.kind)) throw Error('Unknown layout, theme or kind')
  const url=new URL(input.url)
  if (url.origin!=='https://silbosports.com' || url.username || url.password) throw Error('Canonical Silbo URL required')
  const {page,type,secondary,panel}=palette
  const accent=input.accent ?? accentBySport[input.sport] ?? stripes[4]
  if (!/^#[0-9a-f]{6}$/i.test(accent)) throw Error('Invalid accent')
  const wide=W>H, M=wide?52:64, B=format==='story'?256:M, full=W-2*M
  const zone=input.timeZone??'UTC'
  const rows=input.rows??[]
  if (!clean(input.title)) throw Error('Missing title')
  if (input.sides && input.kind!=='matchup') throw Error('Sides are exclusive to matchups')
  if (rows.length && !['daily','monthly','weekly','programme','community','season'].includes(input.kind)) throw Error('Invalid list kind')
  if (input.kind==='matchup' && input.sides?.length!==2) throw Error('Supply two sides, using null for TBD')
  if (input.shell && (input.sides || rows.length || input.subtitle)) throw Error('A tournament shell has no match detail')
  if (['daily','monthly','weekly','programme'].includes(input.kind) && !rows.length) throw Error('Missing rows')
  if (input.viewing?.verified && (!input.viewing.region || !input.viewing.provider)) throw Error('Incomplete viewing details')
  if (input.kind==='watch' && !input.viewing?.verified) throw Error('Unverified viewing update')
  const pages=[]
  const pageCount=Math.max(1,Math.ceil(rows.length/maxRowsPerPage))
  const perPage=Math.ceil(rows.length/pageCount)
  for(let pageNo=0;pageNo<pageCount;pageNo++) {
    const items=rows.slice(pageNo*perPage,(pageNo+1)*perPage)
    let svg='<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="'+W+'" height="'+H+'">'
    const rect=(x,y,w,h,r,fill)=>{svg+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'"/>'}
    function draw(value,x,cy,width,max,min=24,lines=1,face=0,color=type,align='left') {
      const {font,rows,size}=layout(value,face,width,max,min,lines)
      rows.forEach((line,i)=>{
        const d=font.getD(line,{x,y:cy+(i-(rows.length-1)/2)*size*1.1,fontSize:size,anchor:align+' middle'})
        svg+='<path fill="'+color+'" d="'+d+'"/>'
      })
    }
    // Use only bundled illustrations, never a supplied path or remote event image.
    let serial=0
    async function poster(sport,x,y,w,h,opacity=1) {
      const file=sportKey(sport)+'.webp'
      if(!posters.has(file)) return false
      const id='art'+serial++
      const data=await sharp(base+'programme/'+file).resize(Math.ceil(w),Math.ceil(h)).jpeg({quality:90}).toBuffer()
      svg+='<clipPath id="'+id+'"><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="13"/></clipPath>'
      svg+='<image clip-path="url(#'+id+')" opacity="'+opacity+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" preserveAspectRatio="none" xlink:href="data:image/jpeg;base64,'+data.toString('base64')+'"/>'
      return true
    }
    async function mark(asset,x,y,size) {
      if (!asset) return
      if (asset.approved!==true || !Buffer.isBuffer(asset.bytes) || !asset.credit) throw Error('Unreviewed mark')
      const image=sharp(asset.bytes,{limitInputPixels:16000000})
      if (!['png','jpeg','webp'].includes((await image.metadata()).format)) throw Error('Raster marks only')
      const data=await image.resize(size,size,{fit:'contain',background:'#fff2d7'}).png().toBuffer()
      svg+='<image x="'+x+'" y="'+y+'" width="'+size+'" height="'+size+'" xlink:href="data:image/png;base64,'+data.toString('base64')+'"/>'
    }
    rect(0,0,W,H,0,page)
    const top=B+27, foot=H-B-12
    svg+='<path fill="'+type+'" transform="translate('+M+' '+(top-23)+') scale(.09)" d="'+logo+'"/>'
    draw('SILBO SPORTS',M+72,top,375,34,24,1,3)
    const label=kinds[input.kind].toUpperCase()
    draw(label,W-M,top,full-425,28,20,1,2,secondary,'right')
    let y=top+43
    rect(M,y,full,4,2,accent)
    const end=foot-42
    const cta=input.proof?'DESIGN SAMPLE':input.cta || (input.kind==='cancelled'?'View update':'View schedule')
    draw(cta,M,foot,full*.52,28,22,1,1)
    draw('silbosports.com'+(pageCount>1?'   '+(pageNo+1)+'/'+pageCount:''),W-M,foot,full*.45,26,21,1,2,secondary,'right')
    if(items.length) {
      const header=wide?100:144
      draw(input.title,M,y+header/2,full,wide?58:73,29,1)
      y+=header
      const columns=wide && items.length>4 ? 2 : 1
      const n=Math.ceil(items.length/columns), gap=wide?9:14
      const w=(full-gap*(columns-1))/columns, h=(end-y-gap*(n-1))/n
      for (const [i,row] of items.entries()) {
        const x=M+Math.floor(i/n)*(w+gap), t=y+(i%n)*(h+gap)
        rect(x,t,w,h,16,panel)
        rect(x+2,t+12,6,h-24,3,accentBySport[row.sport]??accent)
        const pad=columns===2?22:30
        const nameSize=Math.min(76,Math.floor(h*(h>=136 ? .25 : .34)))
        const tw=Math.min(h*1.48,wide?220:280)
        const sport=sportLabel(row.sport??input.sport)
        const game=row.sport==='esports' ? clean(row.gameName) : ''
        const competition=clean(row.competition)
        const code=leagueCode(competition)
        const time=stamp(row,row.timeZone??zone)
        const ink=accentBySport[row.sport]??accent
        const beforeArt=svg
        const artHeight=Math.min(h-12,tw*.75)
        const art=columns===1 && await poster(row.sport??input.sport,x+w-tw-6,t+(h-artHeight)/2,tw,artHeight)
        const withPoster=svg
        const rail=code && columns===1 && h>=code.length*20+12
        const titleLines=h>=136?2:1
        const line=[sport,game,rail?'':code||competition,time].filter(Boolean).join(' · ')
        const fallback=[sport,game,time].filter(Boolean).join(' · ')
        const plain=[sport,time].filter(Boolean).join(' · ')
        const choices=[...new Set([line,fallback,plain])].map(details=>({details,strip:rail}))
        if(rail) choices.push({details:plain,strip:false})
        for(const {details,strip} of choices) {
          let fitted=false
          for(const showArt of art?[true,false]:[false]) {
            svg=showArt?withPoster:beforeArt
            const inset=strip?48:0
            const width=w-2*pad-inset-(showArt?tw:0)
            try {
              draw(row.title,x+pad+inset,t+h*.35,width,nameSize,23,titleLines,0)
              draw(details,x+pad+inset,t+h*.74,width,Math.max(20,Math.min(40,Math.floor(h*.27))),20,1,1,secondary)
              if(strip) {
                const size=Math.min(29,Math.floor((h-14)/code.length))
                rect(x+2,t+5,55,h-10,12,ink)
                for(let j=0;j<code.length;j++) {
                  draw(code[j],x+29.5,t+h/2+(j-(code.length-1)/2)*size,44,size,size,1,3,'#10241e','center')
                }
              }
              fitted=true
              break
            } catch(error) {
              if(!/^(Needs shorter|Missing glyph)/.test(error.message) || (!showArt && details===plain && !strip)) throw error
            }
          }
          if(fitted) break
        }
      }
    } else {
      const sport=sportLabel(input.sport)
      const game=input.sport==='esports'?clean(input.gameName):''
      const league=clean(input.competition)
      const code=leagueCode(league)
      const context=(...parts)=>[...new Set(parts.filter(Boolean))].join(' · ')
      const choices=[context(sport,game,league),code && context(sport,game,code),context(game,league),game,league,sport]
      const preferred=wide?31:39
      const competition=choices.find(label=>{
        if(!label)return false
        try {layout(label,2,full,preferred,22,1);return true}
        catch{return false}
      }) || (input.kind==='matchup'?input.title:kinds[input.kind])
      const heroEnd=end-(wide?122:210)
      draw(competition,M,y+(wide?40:62),full,preferred,22,1,2,secondary)
      y+=wide?76:126
      const hero=heroEnd-y
      if (input.kind==='matchup') {
        const cy=y+hero/2
        await poster(input.sport,M,y,full,hero,.13)
        svg+='<g stroke="'+secondary+'" stroke-width="2" opacity=".17" fill="none">'
        for(const r of [32,40,48]) {
          svg+='<rect x="'+(M+r-31)+'" y="'+(y+r-31)+'" width="'+(full-2*(r-31))+'" height="'+(hero-2*(r-31))+'" rx="'+r+'"/>'
        }
        svg+='<circle cx="'+W/2+'" cy="'+cy+'" r="66"/><path d="M'+W/2+' '+y+'v'+hero+'"/></g>'
        for (const [i,side] of input.sides.entries()) {
          const w=(full-116)/2,x=M+w/2+i*(w+116)
          const markSize=wide?62:124
          if (side?.mark) await mark(side.mark,x-markSize/2,y+hero*.27-markSize/2,markSize)
          const mid=side?.mark ? .655 : .5
          draw(side?.name||'TBD',x,y+hero*mid,w-70,wide && side?.mark ? 39 : wide ? 63 : 74,27,wide?2:3,0,type,'center')
        }
        if(input.competitionMark) await mark(input.competitionMark,W/2-42,y+hero/2-42,84)
        else {
          rect(W/2-46,y+hero/2-46,92,92,46,accent)
          draw('VS',W/2,y+hero/2,78,36,24,1,0,'#10241e','center')
        }
      } else {
        const change = ['correction','time','venue','participant','watch','cancelled','postponed'].includes(input.kind)
        const heading=change?kinds[input.kind]:input.title
        const sub=change?input.title:input.subtitle

        const artWidth=wide?Math.floor(full*.27):full
        const artHeight=wide?hero-20:Math.floor(hero*.36)
        const artX=W-M-artWidth,artY=heroEnd-artHeight-10
        const w=wide?full-artWidth-28:full
        const available=wide?hero:hero-artHeight-12
        draw(heading,M,y+available*(sub ? .35 : .5),w,Math.min(wide?68:90,Math.floor(available*(sub ? .28 : .43))),34,2)
        if(sub) draw(sub,M,y+available*.8,w,Math.min(wide?33:46,Math.floor(available*.15)),22,2,1,secondary)
        if(!await poster(input.sport,artX,artY,artWidth,artHeight)) {
          const radius=Math.min(artHeight*.49,artWidth*.37)
          const sx=artX+artWidth-radius, sy=artY+artHeight/2
          svg+='<clipPath id="sun"><circle cx="'+sx+'" cy="'+sy+'" r="'+radius+'"/><rect x="'+artX+'" y="'+sy+'" width="'+(artWidth-radius)+'" height="'+radius+'"/></clipPath><g clip-path="url(#sun)">'
          rect(artX,sy-radius,artWidth,radius,0,accent)
          stripes.slice(1).forEach((c,i)=>rect(artX,sy+i*radius/4+4,artWidth,radius/4-4,0,c))
          svg+='</g>'
        }
      }
      const infoY=heroEnd+12, box=end-infoY
      rect(M,infoY,full,box,17,panel)
      const detail=input.viewing?.verified && input.viewing.region && input.viewing.provider
        ? input.viewing.region+' · '+input.viewing.provider : input.venue
      const date = ['cancelled','postponed'].includes(input.kind)
        ? (input.kind==='cancelled'?'Event cancelled':'New date TBD') : input.window || stamp(input,zone)
      draw(date,M+25,infoY+box*(detail?.length? .33:.5),full-50,wide?36:46,25,1,1)
      if(detail) draw(detail,M+25,infoY+box*.72,full-50,wide?26:34,22,1,1,secondary)
    }
    svg+='</svg>'
    const source=Buffer.from(svg)
    let png=await sharp(source).png({compressionLevel:9}).toBuffer()
    if(png.length>maxBytes) png=await sharp(source).png({palette:true,colours:256,dither:0}).toBuffer()
    if(png.length>maxBytes) throw Error('Output exceeds byte budget')
    pages.push({png,svg,url:url.href,rows:items,page:pageNo+1,pageCount})
  }
  return pages
}
