import {expect,test} from 'vitest'
import {sportMarker,cleanSportLabel} from '../../scripts/media-bot/sport-markers.mjs'
import {buildRoundupCaptions,buildAnnouncementCaptions,estimateXLength} from '../../scripts/media-bot/captions.mjs'
import {renderRoundupCard,renderAnnouncementCard} from '../../scripts/media-bot/graphics.mjs'

const event={id:'sample',sportKey:'hornussen',sportName:'Hornussen',title:'Club A vs Club B',startsAt:'2027-01-09T18:00:00Z',leagueName:'Local competition',status:'scheduled'}
test('known concise markers remain; unknown sport names retain language and case',()=>{
  expect(sportMarker({sportKey:'soccer'})).toEqual({label:'Soccer',emoji:'⚽',text:'⚽'})
  expect(sportMarker({sportKey:'hockey'}).text).toBe('🏒')
  expect(sportMarker({sportKey:'canot_a_glace',sportName:'Canot à glace'}).text).toBe('Canot à glace')
  expect(sportMarker({sportKey:'木球',sportLabel:'木球'}).label).toBe('木球')
  expect(sportMarker({sportKey:'road_tennis'}).text).toBe('road tennis')
  expect(sportMarker({}).text).toBe('Sport')
})
test('broad or narrower sport labels never borrow an unrelated emoji',()=>{
  expect(sportMarker({sportKey:'combat_sports'})).toMatchObject({text:'Combat sports',emoji:''})
  expect(sportMarker({sportKey:'combat_sports',sportLabel:'Mixed martial arts'}).text).toBe('Mixed martial arts')
  expect(sportMarker({sportKey:'boxing'}).text).toBe('🥊')
  expect(sportMarker({sportKey:'hockey',sportName:'Field hockey'}).text).toBe('Field hockey')
  expect(sportMarker({sportKey:'athletics'}).text).toBe('Athletics')
})
test('labels cannot inject caption lines or directional controls',()=>{
  expect(cleanSportLabel('Canot\nà\rglace\u202e\t')).toBe('Canot à glace')
  expect(sportMarker({...event,sportName:'\n\r',sportLabel:'Hornussen'}).label).toBe('Hornussen')
  expect([...cleanSportLabel('木'.repeat(200))]).toHaveLength(80)
})
test('roundups use explicit unfamiliar sport names in caption and alt text',()=>{
  const result=buildRoundupCaptions('daily',[event],'Sat, Jan 9, 2027')
  expect(result.x).toContain('Hornussen · Local competition · Club A vs Club B\n')
  expect(result.bluesky).toContain('Hornussen · Local competition · Club A vs Club B\n')
  expect(result.altText).toContain('Hornussen · Local competition · Club A vs Club B')
  expect(result.instagram).toContain('[Hornussen · Local competition]')
})
test('all uncertainty flags preserve date-only day in full captions and announcement alt',()=>{
  for(const uncertainty of [{timeTbd:true},{startsAtTbd:true},{startsAtPrecision:'date'}]){
    const row={...event,startsAt:'2027-01-09T00:00:00Z',...uncertainty}
    const result=buildRoundupCaptions('weekly',[row],'Jan 9–16')
    expect(result.instagram).toContain('Sat, Jan 9 · Time TBD')
    expect(result.instagram).not.toContain('7:00 PM')
    const announcement=buildAnnouncementCaptions({kind:'fixture_confirmed',event:row})
    expect(announcement.altText).toContain('Hornussen')
    expect(announcement.altText).toContain('Start time TBD')
  }
})
test('non-Latin labels respect weighted X budget and keep complete blocks',()=>{
  const result=buildRoundupCaptions('daily',[{...event,sportName:'木球'.repeat(40)},event],'Sat, Jan 9, 2027')
  expect(estimateXLength('木球')).toBe(4)
  expect(estimateXLength('https://example.org/a-long-url')).toBe(23)
  expect(estimateXLength(result.x)).toBeLessThanOrEqual(278)
  expect([...result.bluesky].length).toBeLessThanOrEqual(298)
  expect(result.x).toContain('https://silbosports.com/explore?')
  if(result.x.includes('Club A vs Club B'))expect(result.x).toContain('Sat, Jan 9 ·')
  const announcement=buildAnnouncementCaptions({kind:'fixture_confirmed',event:{...event,title:'木球'.repeat(300)}})
  expect(estimateXLength(announcement.x)).toBeLessThanOrEqual(278)
  expect(announcement.x).toContain('https://silbosports.com/events/sample?')
  expect([...announcement.bluesky].length).toBeLessThanOrEqual(298)
})
test('actual rendered page alt identifies unfamiliar sports and only visible rows',async()=>{
  const events=Array.from({length:5},(_,i)=>({...event,id:String(i),title:'Match '+i,sportKey:i===4?'canot_a_glace':'hornussen',sportName:i===4?'Canot à glace':'Hornussen'}))
  const rendered=await renderRoundupCard({period:'daily',events},{format:'landscape',offlineAssetsOnly:true})
  expect(rendered.pages).toHaveLength(2)
  for(const page of rendered.pages){
    for(const row of page.rows)expect(page.altText).toContain(row.sportName+' · Local competition · '+row.title)
    for(const other of events.filter(e=>!page.rows.some(row=>row.id===e.id)))expect(page.altText).not.toContain(other.title)
  }
  const plain=await renderRoundupCard({period:'daily',events:events.map(row=>({...row,sportName:undefined}))},{format:'landscape',offlineAssetsOnly:true})
  expect(rendered.pages.map(p=>p.buffer.equals(plain.pages[p.page-1].buffer))).toEqual([true,true])
  const announcement=await renderAnnouncementCard({kind:'fixture_confirmed',event},{offlineAssetsOnly:true})
  expect(announcement.pages[0].altText).toContain('Hornussen · Local competition. Club A vs Club B')
})
test('sport markers retain verified esports game and competition context',()=>{
  const row={...event,sportKey:'esports',sportName:'Esports',gameName:'Dota 2',leagueName:'CIS Battle'}
  const result=buildRoundupCaptions('daily',[row],'Sat, Jan 9, 2027')
  expect(result.x).toContain('🎮 Dota 2 · CIS Battle · Club A vs Club B')
  expect(result.altText).toContain('Esports · Dota 2 · CIS Battle · Club A vs Club B')
})
