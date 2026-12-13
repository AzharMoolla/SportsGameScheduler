import { ingestApiSportsGames } from './apisports-ingest.ts'

Deno.test('unchanged games keep actual source observation time without a calendar revision',async()=>{
  const writes:Array<{table:string;operation:string;payload:Record<string,unknown>}>=[]
  const raw={id:1,timestamp:1797163200,status:{short:'NS'},league:{id:12,name:'NBA'},teams:{home:{id:1,name:'Home'},away:{id:2,name:'Away'}},scores:{home:null,away:null}}
  const old={id:'existing',title:'Home vs Away',starts_at:'2026-12-13T12:00:00Z',league_id:'league',provider_key:'apisports',provider_event_id:'basketball:1',status:'scheduled',version:7,metadata:{}}
  const db={from:(table:string)=>{
    let operation='select'
    const builder={
      select:()=>builder,eq:()=>builder,is:()=>builder,in:()=>builder,gte:()=>builder,lte:()=>builder,limit:()=>builder,or:()=>builder,
      single:()=>Promise.resolve({data:{id:'sport'},error:null}),
      upsert:(payload:Record<string,unknown>)=>{operation='upsert';writes.push({table,operation,payload});return builder},
      update:(payload:Record<string,unknown>)=>{operation='update';writes.push({table,operation,payload});return builder},
      then:(resolve:(value:unknown)=>unknown)=>Promise.resolve({error:null,data:table==='leagues'?[{id:'league',name:'NBA',provider_key:'apisports',provider_league_id:'basketball:12'}]:table==='competitors'?[{id:'home',provider_competitor_id:'basketball:1'},{id:'away',provider_competitor_id:'basketball:2'}]:table==='events'&&operation==='select'?[old]:table==='event_external_ids'&&operation==='select'?[{event_id:'existing',external_id:'basketball:1'}]:[]}).then(resolve),
    }
    return builder
  }} as unknown as Parameters<typeof ingestApiSportsGames>[0]
  const observation='2026-12-12T23:00:00.000Z'
  await ingestApiSportsGames(db,'basketball','basketball','2026-12-13',[raw],observation)
  const freshness=writes.find(w=>w.table==='events'&&w.operation==='update')
  if(!freshness?.payload.last_checked_at) throw new Error('Unchanged games were not checked')
  if(freshness.payload.last_checked_at!==observation) throw new Error('Replaying cached data invented a fresh observation')
  if(writes.some(w=>w.table==='events'&&w.operation==='upsert')) throw new Error('An unchanged check rewrote the fixture revision')
})
