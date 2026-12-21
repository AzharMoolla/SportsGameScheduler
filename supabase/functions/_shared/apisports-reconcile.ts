import type { SupabaseClient } from 'npm:@supabase/supabase-js@2'
import { normalizeApiSportsGame, apiSportsResultMetadata } from './apisports-normalize.ts'

export function reconciliationObservation(endpoint:string,externalId:string,rows:Record<string,unknown>[]) {
  const matches=rows.map(row=>normalizeApiSportsGame(endpoint,row)).filter(game=>game?.id===externalId)
  if(matches.length!==1||!matches[0]||!['finished','cancelled','postponed'].includes(matches[0].status))return null
  return {external_id:externalId,status:matches[0].status,...apiSportsResultMetadata(matches[0]),
    raw_payload:rows.find(row=>normalizeApiSportsGame(endpoint,row)?.id===externalId)}
}

export async function reconcileApiSportsEvents(db:SupabaseClient,key:string,deadline:number) {
  const {data:claims,error}=await db.rpc('claim_event_reconciliations')
  if(error)throw error
  const output=[]
  for(const claim of claims??[]){
    const [endpoint,id]=claim.external_id.split(':')
    let outcome='deferred',observation=null
    if(Date.now()<deadline-8000){
      const {data:reserved,error:budgetError}=await db.rpc('reserve_apisports_request',{endpoint_name:endpoint})
      if(budgetError)throw budgetError
      outcome='budget_exhausted'
      if(reserved){
        try{
          const host=endpoint==='nfl'?'american-football':endpoint
          const response=await fetch(`https://v1.${host}.api-sports.io/games?id=${id}`,{
            headers:{'x-apisports-key':key},signal:AbortSignal.timeout(6000)})
          const json=await response.json()
          if(response.status===429||response.status>=500)outcome='request_failed'
          else if(!response.ok||json.errors&&Object.keys(json.errors).length)outcome='provider_rejected'
          else{
            observation=reconciliationObservation(endpoint,claim.external_id,Array.isArray(json.response)?json.response:[])
            outcome=observation?'confirmed':'unconfirmed'
          }
        }catch{outcome='request_failed'}
        await new Promise(resolve=>setTimeout(resolve,700))
      }
    }
    const {data:finished,error:finishError}=await db.rpc('finish_event_reconciliation',{
      p_event_id:claim.event_id,p_lease:claim.lease,p_outcome:outcome,p_observation:observation})
    if(finishError||!finished)throw Error('Reconciliation lease could not be completed')
    output.push({eventId:claim.event_id,outcome})
  }
  return output
}
