import {expect,test} from 'vitest'
import {sportMarker,cleanSportLabel} from '../../scripts/media-bot/sport-markers.mjs'
import {buildRoundupCaptions,buildAnnouncementCaptions,estimateXLength,formatShortDate,formatZoneClock,formatZoneStrip,CAPTION_INTERNAL_BUDGETS} from '../../scripts/media-bot/captions.mjs'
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

// Synthetic transport payloads: names/dates below do not assert real fixtures.
const transport={id:'synthetic-transport',sportKey:'other',sportName:'Novuss',leagueName:'Synthetic series',title:'Synthetic programme',startsAt:'2030-02-03',status:'scheduled'}

test('announcements retain unfamiliar, narrow and broad plain-text sport identities',()=>{
  for(const sport of [{sportKey:'other',sportName:'Novuss'},{sportKey:'other',sportName:'ཁུ་རུ་'},{sportKey:'hockey',sportName:'Field hockey'},{sportKey:'combat_sports',sportName:'Combat sports'}]){
    const captions=buildAnnouncementCaptions({kind:'schedule_drop',event:{...transport,...sport}})
    for(const platform of ['x','bluesky','threads','mastodon','instagram','altText'])expect(captions[platform]).toContain(sport.sportName)
    expect(captions.x).toContain('Synthetic series')
    expect(captions.x).not.toMatch(/[🏒🥊]/u)
  }
  const familiar=buildAnnouncementCaptions({kind:'schedule_drop',event:{...transport,sportKey:'soccer',sportName:'Soccer'}})
  expect(familiar.x.startsWith('SCHEDULE DROP — Synthetic series\n')).toBe(true)
})

test('source text cannot inject caption lines or bidi controls outside the sport label',()=>{
  const row={...transport,title:'Programme\nSafe',leagueName:'Series\u202e\nSafe',venue:'Hall\u2066\nOne'}
  const result=buildAnnouncementCaptions({kind:'schedule_drop',event:row,isCorrection:true,changeSummary:'Date\u202e\nunknown'})
  for(const text of Object.values(result)){
    expect(text).not.toMatch(/[\u202e\u2066]/u)
    expect(text).not.toContain('Programme\nSafe')
  }
  expect(result.instagram).toContain('Programme Safe')
  expect(result.instagram).toContain('Hall One')
  expect(result.instagram).toContain('Change: Date unknown')
  const bulk=buildAnnouncementCaptions({kind:'schedule_drop',event:row,isBulkDrop:true,bulkCount:2,sampleEvents:[{title:'Example\u202e\nSafe',startsAt:'2030-02-03'}]})
  expect(bulk.instagram).toContain('Example Safe')
  const roundup=buildRoundupCaptions('daily',[row],'Window\u202e\nSafe')
  expect(roundup.instagram).toContain('Window Safe')
  expect(roundup.altText).not.toMatch(/[\u202e\u2066]/u)
})

test('bare civil dates preserve their day in every zone and never invent clocks',()=>{
  expect(formatShortDate('2030-02-03','America/New_York')).toBe('Sun, Feb 3')
  expect(formatShortDate('2030-02-31','America/New_York')).toBe('Date TBD')
  expect(formatZoneClock('2030-02-03','America/New_York')).toBe('TBD')
  expect(formatZoneClock(null,'America/New_York')).toBe('TBD')
  expect(formatShortDate(null)).toBe('Date TBD')
  expect(formatZoneStrip('2030-02-03')).toBe('Sun, Feb 3 · Start time TBD')
  const announcement=buildAnnouncementCaptions({kind:'schedule_drop',event:transport})
  const roundup=buildRoundupCaptions('daily',[transport],'Synthetic window')
  expect(announcement.altText).toContain('Sun, Feb 3 · Start time TBD')
  expect(roundup.instagram).toContain('Sun, Feb 3 · Time TBD')
  for(const text of [...Object.values(announcement),...Object.values(roundup)])expect(text).not.toMatch(/\d:\d\d\s*(?:AM|PM)/)
})

test('long Unicode captions use internal budgets, keep destination links and complete joined emoji',()=>{
  const result=buildAnnouncementCaptions({kind:'schedule_drop',event:{...transport,title:'👩‍👩‍👧‍👦'.repeat(1000)}})
  expect(estimateXLength(result.x)).toBeLessThanOrEqual(278)
  expect([...result.bluesky].length).toBeLessThanOrEqual(298)
  expect([...result.threads].length).toBeLessThanOrEqual(498)
  expect([...result.mastodon].length).toBeLessThanOrEqual(498)
  expect([...result.instagram].length).toBeLessThanOrEqual(CAPTION_INTERNAL_BUDGETS.instagram)
  expect([...result.altText].length).toBeLessThanOrEqual(CAPTION_INTERNAL_BUDGETS.altText)
  for(const platform of ['x','bluesky','threads','mastodon','instagram'])expect(result[platform]).toMatch(/https:\/\/silbosports\.com\/events\/synthetic-transport\?[^\s]+$/)
  for(const text of Object.values(result))expect(text).not.toMatch(/\u200d…/u)
})

test('monthly summary alt includes all ten selected events and composition leaves inputs untouched',()=>{
  const rows=Object.freeze(Array.from({length:10},(_,i)=>Object.freeze({...transport,title:'Selected '+(i+1)})))
  const original=JSON.stringify(rows)
  const result=buildRoundupCaptions('monthly',rows,'Synthetic window')
  expect(result.altText).toContain('10 selected events')
  expect(result.altText).toContain('Selected 9')
  expect(result.altText).toContain('Selected 10')
  expect(result.instagram).not.toContain('Selected 9') // Body remains an eight-row preview.
  expect([...result.altText].length).toBeLessThanOrEqual(CAPTION_INTERNAL_BUDGETS.altText)
  expect([...result.instagram].length).toBeLessThanOrEqual(CAPTION_INTERNAL_BUDGETS.instagram)
  buildAnnouncementCaptions({kind:'schedule_drop',event:rows[0]})
  expect(JSON.stringify(rows)).toBe(original)
})
