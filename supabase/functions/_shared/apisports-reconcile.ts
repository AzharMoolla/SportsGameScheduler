import type { SupabaseClient } from 'npm:@supabase/supabase-js@2'
import { normalizeApiSportsGame, apiSportsResultMetadata } from './apisports-normalize.ts'

export function reconciliationObservation(endpoint:string,externalId:string,rows:Record<string,unknown>[]) {
  const matches=rows.map(raw=>({raw,game:normalizeApiSportsGame(endpoint,raw)})).filter(entry=>entry.game?.id===externalId)
  if(matches.length!==1 || !matches[0].game)return null
  const {game,raw}=matches[0]
  if(!['finished','cancelled','postponed'].includes(game.status)
    && !(game.status==='scheduled' && game.startConfirmed && Date.parse(game.startsAt)>Date.now()))return null
  return {
    external_id:externalId, status:game.status, ...apiSportsResultMetadata(game), raw_payload:raw,
    source_starts_at:game.result?.ending==='awarded' ? null : game.startsAt,
    provider_league_id:game.league.id,
    home_provider_id:game.home.id, away_provider_id:game.away.id,
  }
}

export async function reconcileApiSportsEvents(db:SupabaseClient,key:string,deadline:number,expiringOnly=false) {
  const procedure=expiringOnly?'claim_expiring_apisports_reconciliations':'claim_event_reconciliations'
  const {data:claims,error}=await db.rpc(procedure)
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
            outcome=observation?.status==='scheduled'?'rescheduled':observation?'confirmed':'unconfirmed'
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
