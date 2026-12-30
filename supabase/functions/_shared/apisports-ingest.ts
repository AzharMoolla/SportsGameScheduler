import type { SupabaseClient } from 'npm:@supabase/supabase-js@2'
import { normalizeApiSportsGame, sameApiSportsResult, apiSportsResultMetadata } from './apisports-normalize.ts'
import { normalizeText } from './provider-reconcile.ts'
import { canonicalLeagueId } from './league-identity.ts'

type League = { id: string; name: string; country: string | null; provider_key: string | null; provider_league_id: string | null }
export type ApiSportsCatalog = Map<string, { sportId: string; leagues: League[] }>

export async function ingestApiSportsGames(
  db: SupabaseClient,
  endpoint: string,
  sportKey: string,
  date: string,
  raw: Record<string, unknown>[],
  observedAt: string,
  sourceMode: 'staged' | 'cached',
  catalogs: ApiSportsCatalog = new Map(),
) {
  if(!Number.isFinite(Date.parse(observedAt))) throw new Error('Invalid source observation time')
  // MMA records remain source evidence until card grouping/order has been verified.
  if(endpoint==='mma') return {created:0,updated:0,linked:0,staged:raw.length}
  const games=raw.map(row=>normalizeApiSportsGame(endpoint,row)).filter(row=>row!==null).filter(game=>{
    // EASL voided Abra's remaining 2026–27 games. Keep the upstream observations in staging.
    // https://www.gmanetwork.com/news/sports/basketball/1014146/easl-acknowledges-abra-s-exit-but-remains-mum-on-alleged-unpaid-financial-obligations/story/
    return !(game.league.id==='basketball:386' &&
      (game.home.id==='basketball:7347' || game.away.id==='basketball:7347') &&
      game.startsAt>='2026-12-30' && game.startsAt<'2027-04-01')
  })
  if(!games.length) return {created:0,updated:0,linked:0,staged:raw.length}
  const check=<T>(result:{data:T,error:unknown})=>{if(result.error) throw result.error;return result.data}
  let catalog = catalogs.get(sportKey)
  if (!catalog) {
    const sport = check(await db.from('sports').select('id').eq('key',sportKey).single())
    if (!sport) throw new Error('Unknown canonical sport')
    const leagues = check(await db.from('leagues').select('id,name,country,provider_key,provider_league_id')
      .eq('sport_id',sport.id).eq('is_public',true)) ?? []
    catalog = { sportId: sport.id, leagues }
    catalogs.set(sportKey, catalog)
  }
  const { sportId, leagues } = catalog
  const leagueMap=new Map<string,string>()
  for(const game of games){
    if(leagueMap.has(game.league.id)) continue
    const direct=leagues.find(row=>row.provider_key==='apisports' && row.provider_league_id===game.league.id)
    if(direct){leagueMap.set(game.league.id,canonicalLeagueId(direct.id));continue}
    const matches=leagues.filter(row=>normalizeText(row.name)===normalizeText(game.league.name) &&
      (!row.country || !game.league.country || normalizeText(row.country)===normalizeText(game.league.country)))
    if(matches.length===1){leagueMap.set(game.league.id,matches[0].id);continue}
    const row=check(await db.from('leagues').upsert({sport_id:sportId,provider_key:'apisports',provider_league_id:game.league.id,
      name:game.league.name,country:game.league.country,is_public:true},{onConflict:'provider_key,provider_league_id'}).select('id').single())
    if(!row) throw new Error('League write returned no identity')
    leagues.push({ id: row.id, name: game.league.name, country: game.league.country ?? null,
      provider_key: 'apisports', provider_league_id: game.league.id })
    leagueMap.set(game.league.id,canonicalLeagueId(row.id))
  }
  const seeds=[...new Map(games.flatMap(game=>[game.home,game.away]).map(team=>[team.id,team])).values()]
  // Names and identity only: importing provider logos requires a separate media-rights review.
  const competitorMap = new Map<string, string>()
  for (let offset = 0; offset < seeds.length; offset += 500) {
    const teams = seeds.slice(offset, offset + 500).map(team => ({ external_id: team.id, name: team.name }))
    const competitors = check(await db.rpc('resolve_apisports_team_identifiers', {
      p_sport_id: sportId,
      p_teams: teams,
    })) ?? []
    for (const row of competitors) competitorMap.set(row.provider_competitor_id, row.id)
  }
  if (competitorMap.size !== seeds.length) throw new Error('Team write returned incomplete identities')
  const from=new Date(Date.parse(`${date}T00:00:00Z`)-12*3600000).toISOString()
  const to=new Date(Date.parse(`${date}T00:00:00Z`)+36*3600000).toISOString()
  const identities=check(await db.from('event_external_ids').select('external_id,event_id').eq('provider_key','apisports').in('external_id',games.map(game=>game.id)))??[]
  const identityMap=new Map(identities.map(row=>[row.external_id,row.event_id]))
  const candidates = () => db.from('events')
    .select('id,provider_key,provider_event_id,league_id,title,starts_at,status,last_checked_at,result:metadata->result,result_source_url:metadata->>result_source_url')
    .eq('sport_id',sportId).eq('visibility','public').is('canonical_event_id',null).is('custom_league_id',null)
    .in('provider_key',['thesportsdb','apisports','pandascore','openf1','apisports_f1','ics'])
    .gte('starts_at',from).lte('starts_at',to)
  const unlinkedGame = games.some(game => !identityMap.has(game.id))
  const existing = []
  if (unlinkedGame) {
    const window = check(await candidates().limit(1000)) ?? []
    if (window.length === 1000) throw new Error('Candidate window needs pagination before importing')
    existing.push(...window)
  } else {
    // Bound URL length while retaining the same status, visibility and time-window checks.
    const eventIds = [...new Set(identityMap.values())]
    for (let offset = 0; offset < eventIds.length; offset += 125) {
      const matches = check(await candidates().in('id',eventIds.slice(offset, offset + 125))) ?? []
      existing.push(...matches)
    }
  }
  const newEvents:Record<string,unknown>[]=[]
  const resultChanges:Record<string,unknown>[]=[]
  const startChanges:Record<string,unknown>[]=[]
  const links:Record<string,unknown>[]=[]
  const participants:Record<string,unknown>[]=[]
  const checkedIds:string[]=[]
  let linked=0
  for(const game of games){
    const identity=identityMap.get(game.id)
    const matches=existing.filter(row=>identity ? row.id===identity :
      (row.provider_key==='apisports' && row.provider_event_id===game.id) ||
      (normalizeText(row.title)===normalizeText(game.title) && canonicalLeagueId(row.league_id)===leagueMap.get(game.league.id) &&
        Math.abs(Date.parse(row.starts_at)-Date.parse(game.startsAt))<=10*60000))
    if(matches.length>1) continue // Ambiguous matches are kept in source staging.
    const old=matches[0]
    const resultMetadata=apiSportsResultMetadata(game)
    const changedStart=identity && game.startConfirmed && (!old || (
      old.provider_key==='apisports' && old.provider_event_id===game.id
      && ['scheduled','postponed'].includes(old.status)
      && Date.parse(old.starts_at)!==Date.parse(game.startsAt)
    ))
    if(changedStart){
      startChanges.push({
        event_id:identity, provider_id:game.id, starts_at:game.startsAt, status:game.status,
        league_id:leagueMap.get(game.league.id), home_id:competitorMap.get(game.home.id),
        away_id:competitorMap.get(game.away.id), ...resultMetadata,
      })
    }
    if(identity && !old) continue
    const eventId=old?.id??crypto.randomUUID()
    if(old){
      checkedIds.push(old.id)
      linked++
      if (!changedStart && (old.status !== 'finished' || game.status === 'finished' && !old.result_source_url)
          && !(Date.parse(old.last_checked_at) > Date.parse(observedAt))) {
        if (old.status !== game.status || resultMetadata.result && !sameApiSportsResult(old.result, resultMetadata.result)) {
          resultChanges.push({event_id:eventId,status:game.status,...resultMetadata})
        }
      }
    }else{
      newEvents.push({id:eventId,sport_id:sportId,league_id:leagueMap.get(game.league.id),provider_key:'apisports',provider_event_id:game.id,
        kind:'match',title:game.title,status:game.status,starts_at:game.startsAt,starts_at_tbd:false,timezone:'UTC',visibility:'public',
        home_competitor_id:competitorMap.get(game.home.id),away_competitor_id:competitorMap.get(game.away.id),
        metadata:{source_endpoint:endpoint,...resultMetadata},version:1,source_confidence:'provider',last_checked_at:observedAt})
    }
    if(!old || old.provider_key==='apisports') participants.push(
      {event_id:eventId,competitor_id:competitorMap.get(game.home.id),role:'home',position:1},
      {event_id:eventId,competitor_id:competitorMap.get(game.away.id),role:'away',position:2})
    links.push({provider_key:'apisports',external_id:game.id,event_id:eventId,source_confidence:'provider',match_confidence:100,
      last_seen_at:observedAt,metadata:{endpoint}})
  }
  if (newEvents.length) check(await db.from('events').upsert(newEvents,{onConflict:'id'}))
  // Recheck status, observation time and official result precedence in the write transaction.
  const updated = resultChanges.length ? check(await db.rpc('apply_apisports_result_observations',{
    p_observed_at:observedAt,p_observations:resultChanges,
  })) : 0
  const retimed = startChanges.length ? check(await db.rpc('apply_apisports_fixture_time_observations',{
    p_observed_at:observedAt,p_observations:startChanges,
  })) : 0
  // Freshness records an actual provider observation, including unchanged games.
  // Keep calendar SEQUENCE/version unchanged when only the check time advances.
  for(let offset=0;offset<checkedIds.length;offset+=200){
    check(await db.from('events').update({last_checked_at:observedAt}).in('id',checkedIds.slice(offset,offset+200))
      .or(`last_checked_at.is.null,last_checked_at.lt.${observedAt}`))
  }
  for (let offset = 0; offset < participants.length; offset += 1000) {
    check(await db.rpc('apply_apisports_fixture_participants', {
      p_participants: participants.slice(offset, offset + 1000),
    }))
  }
  if(links.length) check(await db.from('event_external_ids').upsert(links,{onConflict:'provider_key,external_id'}))
  const byIdentity=new Map(links.map(row=>[row.external_id,row.event_id]))
  const sourceUpdates = games.filter(game => byIdentity.has(game.id)).map(game => ({
    external_id: game.id,
    event_id: byIdentity.get(game.id),
    provider_league_id: game.league.id,
    normalized_title: normalizeText(game.title),
    starts_at: game.startsAt,
    status: game.status,
  }))
  if (sourceMode === 'staged') {
    for (let offset = 0; offset < sourceUpdates.length; offset += 1000) {
      check(await db.rpc('attach_apisports_staged_fixture_sources', {
        p_observed_at: observedAt,
        p_sources: sourceUpdates.slice(offset, offset + 1000),
      }))
    }
  } else if (sourceUpdates.length) {
    const replayedSources = sourceUpdates.map(source => ({
      ...source, provider_key: 'apisports', sport_key: sportKey,
      raw_payload: raw.find(row => normalizeApiSportsGame(endpoint, row)?.id === source.external_id) ?? {},
      metadata: { endpoint, queried_date: date }, last_seen_at: observedAt,
    }))
    check(await db.from('provider_event_sources').upsert(replayedSources, { onConflict: 'provider_key,external_id' }))
  }
  return {created:newEvents.length,updated:updated+retimed,linked,staged:raw.length-games.length}
}
