import { ingestApiSportsGames } from './apisports-ingest.ts'

Deno.test('EASL withdrawal holds Abra future rows in staging without affecting other games', async()=>{
  const outsideHold = new Error('normal ingest reached the sport catalogue')
  const db = {from:()=>{throw outsideHold}} as unknown as Parameters<typeof ingestApiSportsGames>[0]
  const abra = {id:7347,name:'Abra Weavers'}
  const taoyuan = {id:6026,name:'Taoyuan Pauian Pilots'}
  const row = {
    id:524406,date:'2027-01-30T11:10:00Z',status:{short:'NS'},league:{id:386,name:'EASL'},
    teams:{home:taoyuan,away:abra},scores:{home:null,away:null},
  }
  const observed = '2027-01-29T12:00:00Z'
  for (const mode of ['staged','cached'] as const) {
    const held = await ingestApiSportsGames(db,'basketball','basketball','2027-01-30',[row],observed,mode)
    if (held.created || held.updated || held.linked || held.staged!==1) throw new Error('Expected source-only result')
  }
  for (const valid of [
    {...row,league:{id:426,name:'MPBL'}},
    {...row,teams:{home:taoyuan,away:{id:758,name:'Ryukyu Golden Kings'}}},
    {...row,date:'2026-12-09T10:40:00Z'},
    {...row,date:'2027-10-03T11:10:00Z'},
  ]) {
    const result = await ingestApiSportsGames(db,'basketball','basketball','2027-01-30',[valid],observed,'staged').catch(error=>error)
    if (result!==outsideHold) throw new Error('An unaffected fixture was held')
  }
})

const cases = [
  {name:'unchanged observation refreshes only the check time', checked:'2026-12-12T22:00:00Z', status:'scheduled', short:'NS', official:false, changes:false},
  {name:'new provider final is sent as a partial result change', checked:'2026-12-12T22:00:00Z', status:'scheduled', short:'FT', official:false, changes:true},
  {name:'older cached final cannot overwrite a more recent status', checked:'2026-12-12T23:30:00Z', status:'scheduled', short:'FT', official:false, changes:false, cached:true},
  {name:'late live period cannot reopen a finished event', checked:'2026-12-12T22:00:00Z', status:'finished', short:'OT', official:false, changes:false},
  {name:'provider final cannot replace an official result', checked:'2026-12-12T22:00:00Z', status:'finished', short:'AP', official:true, changes:false},
  {name:'a known rescheduled fixture outside the date window keeps its identity', checked:'2026-12-12T22:00:00Z', status:'scheduled', short:'NS', official:false, changes:false, outOfWindow:true, retimed:true},
  {name:'a final with a moved date patches the original fixture and score together', checked:'2026-12-12T22:00:00Z', status:'scheduled', short:'FT', official:false, changes:false, outOfWindow:true, retimed:true},
  {name:'an unknown status cannot move a known fixture', checked:'2026-12-12T22:00:00Z', status:'scheduled', short:'TBD', official:false, changes:false, outOfWindow:true},
  {name:'a revised start in the same day follows the matching native fixture', checked:'2026-12-12T22:00:00Z', status:'scheduled', short:'NS', official:false, changes:false, changedStart:true, retimed:true},
  {name:'a league created during refresh is reused on the next date', checked:'2026-12-12T22:00:00Z', status:'scheduled', short:'NS', official:false, changes:false, newLeague:true},
  {name:'an unlinked source still scans the window and reuses the matching canonical fixture', checked:'2026-12-12T22:00:00Z', status:'scheduled', short:'NS', official:false, changes:false, unlinked:true},
]

for (const sample of cases) Deno.test(sample.name,async()=>{
  const writes:Array<{table:string;operation:string;payload:Record<string,unknown>}>=[]
  const calls:Array<{name:string;args:Record<string,unknown>}>=[]
  const projection:string[]=[]
  const candidateIds:Array<string[]>=[]
  const candidateLimits:number[]=[]
  const tables:string[]=[]
  const raw={id:1,timestamp:1797163200,status:{short:sample.short},league:{id:12,name:'NBA'},teams:{home:{id:1,name:'Home'},away:{id:2,name:'Away'}},
    scores:sample.short==='NS'?{home:null,away:null}:{home:2,away:1}}
  const old={id:'existing',title:'Home vs Away',starts_at:sample.changedStart?'2026-12-13T08:00:00Z':'2026-12-13T12:00:00Z',league_id:'league',provider_key:'apisports',
    provider_event_id:'basketball:1',status:sample.status,last_checked_at:sample.checked,result:null,
    result_source_url:sample.official?'https://example.test/official-result':null}
  const db={rpc:(name:string,args:Record<string,unknown>)=>{
    if (name === 'resolve_apisports_team_identifiers') {
      const teams = args.p_teams as Array<Record<string, unknown>>
      if (args.p_sport_id !== 'sport' || teams.length !== 2 || teams[0].external_id !== 'basketball:1'
          || teams[1].external_id !== 'basketball:2' || teams[0].name !== 'Home' || teams[1].name !== 'Away') {
        throw new Error('Unexpected competitor identities')
      }
      return Promise.resolve({data:[{id:'home',provider_competitor_id:'basketball:1'},{id:'away',provider_competitor_id:'basketball:2'}],error:null})
    }
    calls.push({name,args});return Promise.resolve({data:1,error:null})
  },from:(table:string)=>{
    tables.push(table)
    let operation='select'
    const builder={
      select:(fields:string)=>{if(table==='events')projection.push(fields);return builder},
      eq:()=>builder,is:()=>builder,gte:()=>builder,lte:()=>builder,or:()=>builder,
      in:(field:string,ids:string[])=>{
        if(table==='events' && operation==='select' && field==='id') candidateIds.push(ids)
        return builder
      },
      limit:(size:number)=>{if(table==='events'&&operation==='select')candidateLimits.push(size);return builder},
      single:()=>Promise.resolve({data:{id:table==='leagues'?'league':'sport'},error:null}),
      upsert:(payload:Record<string,unknown>)=>{operation='upsert';writes.push({table,operation,payload});return builder},
      update:(payload:Record<string,unknown>)=>{operation='update';writes.push({table,operation,payload});return builder},
      then:(resolve:(value:unknown)=>unknown)=>Promise.resolve({error:null,data:table==='leagues'&&!sample.newLeague?[{id:'league',name:'NBA',provider_key:'apisports',provider_league_id:'basketball:12'}]:table==='events'&&operation==='select'&&!sample.outOfWindow?[old]:table==='event_external_ids'&&operation==='select'&&!sample.unlinked?[{event_id:'existing',external_id:'basketball:1'}]:[]}).then(resolve),
    }
    return builder
  }} as unknown as Parameters<typeof ingestApiSportsGames>[0]
  const observation=sample.retimed&&sample.short==='FT'?'2026-12-13T14:00:00.000Z':'2026-12-12T23:00:00.000Z'
  const catalogs = new Map()
  const result=await ingestApiSportsGames(db,'basketball','basketball','2026-12-13',[raw],observation,sample.cached?'cached':'staged',catalogs)
  const freshness=writes.find(w=>w.table==='events'&&w.operation==='update')
  if(!sample.outOfWindow && freshness?.payload.last_checked_at!==observation) throw new Error('In-window checks must use the actual observation time')
  if(projection.length!==1 || projection[0].includes('*') || !projection[0].includes('result:metadata->result')) throw new Error('Candidate read returned extra metadata')
  if(sample.unlinked ? candidateIds.length!==0 || candidateLimits[0]!==1000
    : candidateIds.length!==1 || candidateIds[0].join(',')!=='existing' || candidateLimits.length!==0) {
    throw new Error('Known fixtures must use canonical IDs and unlinked fixtures must keep the candidate window')
  }
  if(writes.some(w=>w.table==='events'&&w.operation==='upsert')) throw new Error('An existing event was sent as a full row')
  if(writes.some(w=>w.table==='competitors')) throw new Error('A team was sent as a full row')
  const participantCalls = calls.filter(call => call.name === 'apply_apisports_fixture_participants')
  if (sample.outOfWindow) {
    if (participantCalls.length) throw new Error('Out-of-window fixtures must keep their participant list')
  } else {
    const rows = participantCalls[0]?.args.p_participants as Array<Record<string, unknown>> | undefined
    if (participantCalls.length !== 1 || rows?.length !== 2
        || rows[0].event_id !== 'existing' || rows[0].competitor_id !== 'home' || rows[0].role !== 'home' || rows[0].position !== 1
        || rows[1].event_id !== 'existing' || rows[1].competitor_id !== 'away' || rows[1].role !== 'away' || rows[1].position !== 2) {
      throw new Error('Incorrect API-Sports fixture participants')
    }
  }
  if (writes.some(write => write.table === 'event_competitors')) throw new Error('Participants must use the guarded write')
  const sourceWrites = writes.filter(write => write.table === 'provider_event_sources')
  const sourceAttachments = calls.filter(call => call.name === 'attach_apisports_staged_fixture_sources')
  if (sample.cached) {
    const replayed = sourceWrites[0]?.payload as unknown as Array<Record<string, unknown>> | undefined
    if (sourceWrites.length !== 1 || replayed?.[0]?.raw_payload !== raw || sourceAttachments.length) {
      throw new Error('Cached replay must preserve the source payload')
    }
  } else if (sample.outOfWindow) {
    if (sourceWrites.length || sourceAttachments.length) throw new Error('Existing out-of-window sources use the retiming path')
  } else {
    const args = sourceAttachments[0]?.args
    const sources = args?.p_sources as Array<Record<string, unknown>> | undefined
    if (sourceWrites.length || sourceAttachments.length !== 1 || args?.p_observed_at !== observation
        || sources?.[0]?.external_id !== 'basketball:1' || sources[0].event_id !== 'existing'
        || 'raw_payload' in sources[0]) {
      throw new Error('Staged attachment must send only canonical identity and source fields')
    }
  }
  const fixtureCalls = calls.filter(call => call.name !== 'attach_apisports_staged_fixture_sources'
    && call.name !== 'apply_apisports_fixture_participants')
  const expectedChanges=Number(sample.changes||sample.retimed||false)
  if(result.updated!==expectedChanges || fixtureCalls.length!==expectedChanges) throw new Error('Unexpected fixture change')
  if(sample.changes){
    const [call]=fixtureCalls
    const p=call.args.p_observations as Array<Record<string,unknown>>
    const keys=Object.keys(p[0]).sort().join(',')
    if(call.name!=='apply_apisports_result_observations' || call.args.p_observed_at!==observation || keys!=='event_id,result,status'
        || p[0].event_id!=='existing' || p[0].status!=='finished')throw new Error('Incorrect partial result payload')
  }
  if(sample.retimed){
    const [call]=fixtureCalls
    const [patch]=call.args.p_observations as Array<Record<string,unknown>>
    if(call.name!=='apply_apisports_fixture_time_observations' || call.args.p_observed_at!==observation
      || patch.event_id!=='existing' || patch.provider_id!=='basketball:1' || patch.league_id!=='league'
      || patch.home_id!=='home' || patch.away_id!=='away' || patch.starts_at!=='2026-12-13T12:00:00.000Z'
      || patch.status!==(sample.short==='FT'?'finished':'scheduled') || Boolean(patch.result)!==(sample.short==='FT')){
      throw new Error('A start change requires the original linked identity, teams, league and source start')
    }
  }
  await ingestApiSportsGames(db,'basketball','basketball','2026-12-14',[raw],observation,sample.cached?'cached':'staged',catalogs)
  if (tables.filter(table=>table==='sports').length !== 1
      || tables.filter(table=>table==='leagues').length !== (sample.newLeague ? 2 : 1)
      || writes.filter(write=>write.table==='leagues').length !== Number(sample.newLeague ?? false)
      || Number(projection.length) !== 2) throw new Error('Only the sport and league catalogue should be reused')
})
