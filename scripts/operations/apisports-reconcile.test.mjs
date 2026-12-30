import {describe,it,expect,vi} from 'vitest'
import {reconciliationObservation,reconcileApiSportsEvents} from '../../supabase/functions/_shared/apisports-reconcile.ts'

const raw={id:42,date:'2026-12-13T23:00:00Z',status:{short:'FT',long:'Finished'},league:{id:1,name:'Test'},teams:{home:{id:1,name:'Home'},away:{id:2,name:'Away'}},scores:{home:{total:8},away:{total:14}}}
const withEmptyResultCache = rpc => ({
  rpc,
  from: () => ({ select: () => ({ eq: () => ({ in: async () => ({ data: [], error: null }) }) }) }),
})
describe('older provider game reconciliation',()=>{
 it('backs off a transient provider outage without treating it as a permanent plan restriction',async()=>{
  vi.stubGlobal('fetch',vi.fn().mockResolvedValue(Response.json({errors:{server:'unavailable'}},{status:503})))
  try{
    const rpc=vi.fn().mockResolvedValueOnce({data:[{event_id:'event',external_id:'baseball:42',lease:'lease'}]})
      .mockResolvedValueOnce({data:true}).mockResolvedValueOnce({data:true})
    expect(await reconcileApiSportsEvents(withEmptyResultCache(rpc),'not-a-real-key',Date.now()+10000)).toEqual([{eventId:'event',outcome:'request_failed'}])
    expect(rpc.mock.calls[2][1].p_observation).toBe(null)
  }finally{vi.unstubAllGlobals()}
 })
 it('requires one exact source identity and an explicitly terminal provider status',()=>{
  expect(reconciliationObservation('baseball','baseball:42',[raw])).toMatchObject({external_id:'baseball:42',status:'finished',result:{home_score:8,away_score:14}})
  expect(reconciliationObservation('baseball','baseball:43',[raw])).toBe(null)
  expect(reconciliationObservation('baseball','baseball:42',[raw,raw])).toBe(null)
  expect(reconciliationObservation('baseball','baseball:42',[{...raw,status:{short:'IN9',long:'Inning 9'}}])).toBe(null)
 })
 it('does not make an unbudgeted request or invent a final outcome',async()=>{
  const fetch=vi.fn();vi.stubGlobal('fetch',fetch)
  try{
    const rpc=vi.fn().mockResolvedValueOnce({data:[{event_id:'event',external_id:'baseball:42',lease:'lease'}]})
      .mockResolvedValueOnce({data:false}).mockResolvedValueOnce({data:true})
    expect(await reconcileApiSportsEvents(withEmptyResultCache(rpc),'not-a-real-key',Date.now()+10000)).toEqual([{eventId:'event',outcome:'budget_exhausted'}])
    expect(fetch).not.toHaveBeenCalled()
    expect(rpc.mock.calls[2][1].p_observation).toBe(null)
  }finally{vi.unstubAllGlobals()}
 })
})
