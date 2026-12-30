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
  const {data,error}=await db.rpc(procedure)
  if(error)throw error
  const claims:{event_id:string,external_id:string,lease:string}[]=data??[]
  if(!claims.length)return []

  const {data:stored,error:cacheReadError}=await db.from('provider_event_sources')
    .select('event_id,external_id,last_seen_at,raw_payload')
    .eq('provider_key','apisports').in('external_id',claims.map(claim=>claim.external_id))
  const storedByEvent=new Map((stored??[]).map(source=>[source.event_id,source]))
  const output=[]
  for(const claim of claims){
    const [endpoint,id]=claim.external_id.split(':')
    let outcome='deferred',observation=null
    let cacheError=Boolean(cacheReadError)
    if(Date.now()<deadline-8000){
      const cached=storedByEvent.get(claim.event_id)
      if(cached && cached.external_id===claim.external_id && cached.raw_payload){
        const prior=reconciliationObservation(endpoint,claim.external_id,[cached.raw_payload])
        if(prior?.status==='finished' && prior.source_starts_at && prior.result){
          const result=await db.rpc('reconcile_apisports_cached_final',{
            p_event_id:claim.event_id,p_lease:claim.lease,p_source_seen:cached.last_seen_at,p_observation:prior,
          })
          if(result.data===true){
            output.push({eventId:claim.event_id,outcome:'confirmed',evidence:'stored_observation'})
            continue
          }
          cacheError=cacheError||Boolean(result.error)
        }
      }
    }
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
    output.push({eventId:claim.event_id,outcome,...(cacheError?{cachedObservationError:true}:{})})
  }
  return output
}
