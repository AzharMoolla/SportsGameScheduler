import { coversViewer } from '../lib/watchTerritory'
import { useEffect, useState } from 'react'
import { WATCH_PROVIDERS, safeWatchUrl, watchLinkFor } from '../lib/watchProviders'
import { getPublicScheduleClient } from '../lib/supabase'

export type WatchOption = {
  // A routing match alone does not establish playback rights.
  countryMatched: boolean
  key: string
  name: string
  href: string
  affiliate: boolean
  network?: string
  source: 'db' | 'catalog' | 'fallback'
  priority: number
  scope?: 'event' | 'league' | 'directory'
}

type ProviderRow = {
  key: string
  name: string
  network: string
  direct_url: string
  priority: number
  is_active?: boolean
}

export type WatchLinkRow = {
  provider_key: string
  label: string | null
  event_id: string | null
  league_id: string | null
  country_codes: string[]
  excluded_country_codes?: string[]
  sport_keys: string[]
  link_kind: 'official' | 'affiliate' | 'sponsored' | 'free'
  url: string | null
  priority: number
  watch_providers: ProviderRow | null
  starts_at?: string | null
  ends_at?: string | null
}

type WatchQuery = {
  eventId?: string | null
  exactEventRows?: WatchLinkRow[]
  leagueId?: string | null
  leagueName?: string | null
  sportKey?: string | null
  regionCode?: string | null
  limit?: number
}

const watchRowsCache = new Map<string, { expiresAt: number; promise: Promise<WatchLinkRow[]> }>()
const pendingEvents = new Map<string, { resolve: (rows: WatchLinkRow[]) => void; reject: (error: unknown) => void }>()
let eventBatchScheduled = false
export const WATCH_FIELDS = 'provider_key, label, event_id, league_id, country_codes, sport_keys, link_kind, url, priority, starts_at, ends_at, watch_providers(key, name, network, direct_url, priority, is_active)'

function cachedRows(key: string, fetchRows: () => Promise<WatchLinkRow[]>) {
  const cached = watchRowsCache.get(key)
  if (cached && cached.expiresAt > Date.now()) return cached.promise
  const promise = fetchRows().catch(error => { watchRowsCache.delete(key); throw error })
  if (watchRowsCache.size >= 150) watchRowsCache.delete(watchRowsCache.keys().next().value!)
  watchRowsCache.set(key, { expiresAt: Date.now() + 5 * 60_000, promise })
  return promise
}

function eventRows(eventId: string): Promise<WatchLinkRow[]> {
  return cachedRows(`event:${eventId}`, () => new Promise((resolve, reject) => {
    pendingEvents.set(eventId, { resolve, reject })
    if (eventBatchScheduled) return
    eventBatchScheduled = true
    setTimeout(async () => {
      eventBatchScheduled = false
      const requests = new Map(pendingEvents)
      pendingEvents.clear()
      try {
        const supabase = await getPublicScheduleClient()
        if (!supabase) throw new Error('Watch data unavailable')
        const ids = [...requests.keys()].sort()
        for (let i = 0; i < ids.length; i += 50) {
          const group = ids.slice(i, i + 50)
          const rows: WatchLinkRow[] = []
          for (let offset = 0; ; offset += 1000) {
            const { data, error } = await supabase.from('watch_links').select(WATCH_FIELDS)
              .eq('is_active', true).in('event_id', group).order('id').range(offset, offset + 999)
            if (error) throw error
            const page = (data ?? []) as unknown as WatchLinkRow[]
            rows.push(...page)
            if (page.length < 1000) break
          }
          for (const id of group) requests.get(id)!.resolve(rows.filter(row => row.event_id === id))
        }
      } catch (error) { for (const request of requests.values()) request.reject(error) }
    }, 0)
  }))
}

type CatalogRule = {
  ruleKey: string
  providerKey: string
  label: string
  countryCodes: string[]
  sportKeys: string[]
  leagueNamePattern?: RegExp
  priority: number
}

const WORLD_CUP_2026 = /(?:fifa\s+)?world cup(?:\s+2026)?/i

const CATALOG_RULES: CatalogRule[] = [
  { ruleKey: 'wc2026_us_fox', providerKey: 'fox_sports', label: 'FOX Sports', countryCodes: ['US'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 1 },
  { ruleKey: 'wc2026_us_telemundo', providerKey: 'telemundo', label: 'Telemundo Deportes', countryCodes: ['US'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 2 },
  { ruleKey: 'wc2026_ca_bell', providerKey: 'ctv_tsn_rds', label: 'CTV / TSN / RDS', countryCodes: ['CA'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 1 },
  { ruleKey: 'wc2026_gb_bbc', providerKey: 'bbc_iplayer', label: 'BBC iPlayer', countryCodes: ['GB'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 1 },
  { ruleKey: 'wc2026_gb_itv', providerKey: 'itvx', label: 'ITVX', countryCodes: ['GB'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 2 },
  { ruleKey: 'wc2026_ie_rte', providerKey: 'rte_player', label: 'RTE Player', countryCodes: ['IE'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 1 },
  { ruleKey: 'wc2026_fr_m6', providerKey: 'm6', label: 'M6+', countryCodes: ['FR'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 1 },
  { ruleKey: 'wc2026_fr_bein', providerKey: 'bein_sports', label: 'beIN SPORTS', countryCodes: ['FR'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 2 },
  { ruleKey: 'wc2026_de_ard', providerKey: 'ard', label: 'ARD Mediathek', countryCodes: ['DE'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 1 },
  { ruleKey: 'wc2026_de_zdf', providerKey: 'zdf', label: 'ZDF', countryCodes: ['DE'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 2 },
  { ruleKey: 'wc2026_de_magenta', providerKey: 'magenta_sport', label: 'MagentaSport', countryCodes: ['DE'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 3 },
  { ruleKey: 'wc2026_it_rai', providerKey: 'rai_play', label: 'RaiPlay', countryCodes: ['IT'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 1 },
  { ruleKey: 'wc2026_it_dazn', providerKey: 'dazn_it', label: 'DAZN Italy', countryCodes: ['IT'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 2 },
  { ruleKey: 'wc2026_es_rtve', providerKey: 'rtve', label: 'RTVE Play', countryCodes: ['ES'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 1 },
  { ruleKey: 'wc2026_es_dazn', providerKey: 'dazn_es', label: 'DAZN Spain', countryCodes: ['ES'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 2 },
  { ruleKey: 'wc2026_nl_nos', providerKey: 'nos', label: 'NOS', countryCodes: ['NL'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 1 },
  { ruleKey: 'wc2026_be_vrt', providerKey: 'vrt_max', label: 'VRT MAX', countryCodes: ['BE'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 1 },
  { ruleKey: 'wc2026_be_rtbf', providerKey: 'rtbf_auvio', label: 'RTBF Auvio', countryCodes: ['BE'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 2 },
  { ruleKey: 'wc2026_pt_sporttv', providerKey: 'sport_tv_pt', label: 'Sport TV', countryCodes: ['PT'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 1 },
  { ruleKey: 'wc2026_pt_tvi', providerKey: 'tvi', label: 'TVI', countryCodes: ['PT'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 2 },
  { ruleKey: 'wc2026_pt_rtp', providerKey: 'rtp_play', label: 'RTP Play', countryCodes: ['PT'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 3 },
  { ruleKey: 'wc2026_dk_dr', providerKey: 'dr_tv', label: 'DR TV', countryCodes: ['DK'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 1 },
  { ruleKey: 'wc2026_dk_tv2', providerKey: 'tv2_dk', label: 'TV 2 Denmark', countryCodes: ['DK'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 2 },
  { ruleKey: 'wc2026_se_svt', providerKey: 'svt_play', label: 'SVT Play', countryCodes: ['SE'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 1 },
  { ruleKey: 'wc2026_se_tv4', providerKey: 'tv4_play', label: 'TV4 Play', countryCodes: ['SE'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 2 },
  { ruleKey: 'wc2026_no_tv2', providerKey: 'tv2_play_no', label: 'TV 2 Play Norway', countryCodes: ['NO'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 1 },
  { ruleKey: 'wc2026_no_nrk', providerKey: 'nrk_tv', label: 'NRK TV', countryCodes: ['NO'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 2 },
  { ruleKey: 'wc2026_fi_yle', providerKey: 'yle_areena', label: 'Yle Areena', countryCodes: ['FI'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 1 },
  { ruleKey: 'wc2026_fi_mtv', providerKey: 'mtv_katsomo', label: 'MTV Katsomo', countryCodes: ['FI'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 2 },
  { ruleKey: 'wc2026_at_orf', providerKey: 'orf_on', label: 'ORF ON', countryCodes: ['AT'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 1 },
  { ruleKey: 'wc2026_at_servus', providerKey: 'servus_tv', label: 'ServusTV', countryCodes: ['AT'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 2 },
  { ruleKey: 'wc2026_ch_srg', providerKey: 'srg_ssr', label: 'SRG SSR', countryCodes: ['CH'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 1 },
  { ruleKey: 'wc2026_pl_tvp', providerKey: 'tvp_sport', label: 'TVP Sport', countryCodes: ['PL'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 1 },
  { ruleKey: 'wc2026_mx_televisa', providerKey: 'televisa', label: 'Televisa / TUDN', countryCodes: ['MX'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 1 },
  { ruleKey: 'wc2026_mx_azteca', providerKey: 'tv_azteca', label: 'TV Azteca Deportes', countryCodes: ['MX'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 2 },
  { ruleKey: 'wc2026_br_globo', providerKey: 'globo', label: 'Globo / ge', countryCodes: ['BR'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 1 },
  { ruleKey: 'wc2026_br_cazetv', providerKey: 'cazetv', label: 'CazeTV', countryCodes: ['BR'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 2 },
  { ruleKey: 'wc2026_ar_telefe', providerKey: 'telefe', label: 'Telefe', countryCodes: ['AR'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 1 },
  { ruleKey: 'wc2026_ar_tyc', providerKey: 'tyc_sports', label: 'TyC Sports', countryCodes: ['AR'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 2 },
  { ruleKey: 'wc2026_au_sbs', providerKey: 'sbs_on_demand', label: 'SBS On Demand', countryCodes: ['AU'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 1 },
  { ruleKey: 'wc2026_nz_tvnz', providerKey: 'tvnz', label: 'TVNZ+', countryCodes: ['NZ'], sportKeys: ['soccer', 'world_cup'], leagueNamePattern: WORLD_CUP_2026, priority: 1 },
  { ruleKey: 'soccer_mls_global_apple', providerKey: 'apple_mls', label: 'MLS on Apple TV', countryCodes: ['US', 'CA', 'GB', 'AU'], sportKeys: ['soccer', 'mls'], leagueNamePattern: /\bmls\b|major league soccer/i, priority: 15 },
  { ruleKey: 'football_international_nfl_game_pass_dazn', providerKey: 'nfl_game_pass_dazn', label: 'NFL Game Pass on DAZN', countryCodes: ['CA', 'GB', 'DE', 'FR', 'IT', 'ES'], sportKeys: ['american_football', 'football', 'nfl'], leagueNamePattern: /\bnfl\b|national football league/i, priority: 18 },
  { ruleKey: 'hockey_international_nhl_tv_dazn', providerKey: 'nhl_tv_dazn', label: 'NHL.TV on DAZN', countryCodes: ['GB', 'IE', 'DE', 'FR', 'AT'], sportKeys: ['hockey'], leagueNamePattern: /\bnhl\b|national hockey league/i, priority: 18 },
  { ruleKey: 'nhl_current_broadcast_guide', providerKey: 'nhl_watch_guide', label: 'NHL broadcast guide', countryCodes: [], sportKeys: ['hockey'], leagueNamePattern: /\bnhl\b|national hockey league/i, priority: 19 },
  { ruleKey: 'nba_current_broadcast_guide', providerKey: 'nba_watch_guide', label: 'NBA broadcast guide', countryCodes: [], sportKeys: ['basketball'], leagueNamePattern: /\bnba\b|national basketball/i, priority: 6 },
  { ruleKey: 'ucl_current_broadcast_guide', providerKey: 'uefa_watch_guide', label: 'UEFA broadcast guide', countryCodes: [], sportKeys: ['soccer'], leagueNamePattern: /uefa champions league|^champions league\b/i, priority: 6 },
  { ruleKey: 'cricket_us_ca_willow', providerKey: 'willow_tv', label: 'Willow TV', countryCodes: ['US', 'CA'], sportKeys: ['cricket'], priority: 10 },
  { ruleKey: 'table_tennis_wtt_live', providerKey: 'wtt_live', label: 'World Table Tennis', countryCodes: ['US', 'CA', 'GB', 'DE', 'FR', 'IT', 'ES'], sportKeys: ['table_tennis'], priority: 30 },

  // --- Broader supported-sport official routes. Prefer official league/federation watch hubs when
  // rights are event-specific, geo-restricted, or not reliably exposed by our DB feed yet.
  // WNBA
  { ruleKey: 'wnba_global_leaguepass', providerKey: 'wnba_league_pass', label: 'WNBA League Pass', countryCodes: ['US', 'CA', 'GB', 'AU'], sportKeys: ['basketball', 'wnba'], leagueNamePattern: /\bwnba\b|women'?s national basketball/i, priority: 4 },
  { ruleKey: 'wnba_us_prime', providerKey: 'prime_video', label: 'Prime Video', countryCodes: ['US'], sportKeys: ['basketball', 'wnba'], leagueNamePattern: /\bwnba\b|women'?s national basketball/i, priority: 1 },
  { ruleKey: 'wnba_us_peacock', providerKey: 'peacock', label: 'Peacock', countryCodes: ['US'], sportKeys: ['basketball', 'wnba'], leagueNamePattern: /\bwnba\b|women'?s national basketball/i, priority: 2 },
  { ruleKey: 'wnba_us_paramount', providerKey: 'paramount_plus', label: 'Paramount+', countryCodes: ['US'], sportKeys: ['basketball', 'wnba'], leagueNamePattern: /\bwnba\b|women'?s national basketball/i, priority: 3 },
  { ruleKey: 'wnba_us_ion', providerKey: 'ion', label: 'ION', countryCodes: ['US'], sportKeys: ['basketball', 'wnba'], leagueNamePattern: /\bwnba\b|women'?s national basketball/i, priority: 5 },
  { ruleKey: 'wnba_us_cbs', providerKey: 'cbs_sports', label: 'CBS Sports', countryCodes: ['US'], sportKeys: ['basketball', 'wnba'], leagueNamePattern: /\bwnba\b|women'?s national basketball/i, priority: 6 },
  // CFL
  { ruleKey: 'cfl_ca_tsn', providerKey: 'tsn', label: 'TSN', countryCodes: ['CA'], sportKeys: ['american_football', 'football', 'cfl'], leagueNamePattern: /\bcfl\b|canadian football league/i, priority: 1 },
  { ruleKey: 'cfl_us_cbs', providerKey: 'cbs_sports', label: 'CBS Sports', countryCodes: ['US'], sportKeys: ['american_football', 'football', 'cfl'], leagueNamePattern: /\bcfl\b|canadian football league/i, priority: 1 },
  { ruleKey: 'cfl_intl_cflplus', providerKey: 'cfl_plus', label: 'CFL+', countryCodes: ['US', 'GB', 'IE', 'DE', 'FR', 'IT', 'ES', 'MX', 'AU'], sportKeys: ['american_football', 'football', 'cfl'], leagueNamePattern: /\bcfl\b|canadian football league/i, priority: 2 },
  // PWHL
  { ruleKey: 'pwhl_ca_tsn', providerKey: 'tsn', label: 'TSN / RDS', countryCodes: ['CA'], sportKeys: ['hockey', 'pwhl'], leagueNamePattern: /\bpwhl\b|professional women'?s hockey/i, priority: 1 },
  { ruleKey: 'pwhl_ca_cbc', providerKey: 'cbc_gem', label: 'CBC Gem', countryCodes: ['CA'], sportKeys: ['hockey', 'pwhl'], leagueNamePattern: /\bpwhl\b|professional women'?s hockey/i, priority: 2 },
  { ruleKey: 'pwhl_ca_prime', providerKey: 'prime_video', label: 'Prime Video', countryCodes: ['CA'], sportKeys: ['hockey', 'pwhl'], leagueNamePattern: /\bpwhl\b|professional women'?s hockey/i, priority: 3 },
  { ruleKey: 'pwhl_ca_sportsnet', providerKey: 'sportsnet_plus', label: 'Sportsnet+', countryCodes: ['CA'], sportKeys: ['hockey', 'pwhl'], leagueNamePattern: /\bpwhl\b|professional women'?s hockey/i, priority: 4 },
  { ruleKey: 'pwhl_us_site', providerKey: 'pwhl_site', label: 'thePWHL.com', countryCodes: ['US'], sportKeys: ['hockey', 'pwhl'], leagueNamePattern: /\bpwhl\b|professional women'?s hockey/i, priority: 1 },
  { ruleKey: 'pwhl_us_youtube', providerKey: 'pwhl_youtube', label: 'PWHL YouTube', countryCodes: ['US'], sportKeys: ['hockey', 'pwhl'], leagueNamePattern: /\bpwhl\b|professional women'?s hockey/i, priority: 2 },
  { ruleKey: 'pwhl_us_ion', providerKey: 'ion', label: 'ION', countryCodes: ['US'], sportKeys: ['hockey', 'pwhl'], leagueNamePattern: /\bpwhl\b|professional women'?s hockey/i, priority: 3 },
  { ruleKey: 'pwhl_global_site', providerKey: 'pwhl_site', label: 'thePWHL.com', countryCodes: ['GB', 'IE', 'DE', 'FR', 'IT', 'ES', 'AU', 'NZ'], sportKeys: ['hockey', 'pwhl'], leagueNamePattern: /\bpwhl\b|professional women'?s hockey/i, priority: 1 },
  // Golf
  { ruleKey: 'golf_global_pga', providerKey: 'pga_tour', label: 'PGA TOUR', countryCodes: [], sportKeys: ['golf'], leagueNamePattern: /pga|golf|masters|open championship|ryder cup|presidents cup/i, priority: 8 },
  { ruleKey: 'golf_us_espn', providerKey: 'espn_plus', label: 'ESPN+', countryCodes: ['US'], sportKeys: ['golf'], leagueNamePattern: /pga|golf|masters|open championship|ryder cup|presidents cup/i, priority: 1 },
  { ruleKey: 'golf_us_golfchannel', providerKey: 'golf_channel', label: 'Golf Channel', countryCodes: ['US'], sportKeys: ['golf'], leagueNamePattern: /pga|golf|masters|open championship|ryder cup|presidents cup/i, priority: 2 },
  { ruleKey: 'golf_ca_tsn', providerKey: 'tsn', label: 'TSN', countryCodes: ['CA'], sportKeys: ['golf'], leagueNamePattern: /pga|golf|masters|open championship|ryder cup|presidents cup/i, priority: 1 },
  { ruleKey: 'golf_gb_sky', providerKey: 'sky_sports', label: 'Sky Sports Golf', countryCodes: ['GB', 'IE'], sportKeys: ['golf'], leagueNamePattern: /pga|golf|masters|open championship|ryder cup|presidents cup/i, priority: 1 },
  // Rugby
  { ruleKey: 'rugby_global_rugbypass', providerKey: 'rugbypass_tv', label: 'RugbyPass TV', countryCodes: [], sportKeys: ['rugby'], priority: 12 },
  { ruleKey: 'rugby_gb_itv', providerKey: 'itvx', label: 'ITVX', countryCodes: ['GB'], sportKeys: ['rugby'], priority: 8 },
  // Tennis
  { ruleKey: 'tennis_atp_tennistv', providerKey: 'tennis_tv', label: 'Tennis TV', countryCodes: [], sportKeys: ['tennis'], leagueNamePattern: /atp|masters|tour|open|tennis/i, priority: 10 },
  { ruleKey: 'tennis_ca_tsn', providerKey: 'tsn', label: 'TSN', countryCodes: ['CA'], sportKeys: ['tennis'], leagueNamePattern: /atp|wta|grand slam|tennis|open|masters/i, priority: 3 },
  { ruleKey: 'tennis_gb_sky', providerKey: 'sky_sports', label: 'Sky Sports Tennis', countryCodes: ['GB', 'IE'], sportKeys: ['tennis'], leagueNamePattern: /atp|wta|tennis|open|masters/i, priority: 3 },
  // Volleyball
  { ruleKey: 'volleyball_global_vbtv', providerKey: 'vbtv', label: 'VBTV', countryCodes: [], sportKeys: ['volleyball'], priority: 10 },
  // Snooker
  { ruleKey: 'snooker_global_wst', providerKey: 'wst_play', label: 'WST Play', countryCodes: [], sportKeys: ['snooker'], priority: 10 },
  { ruleKey: 'snooker_eu_discovery', providerKey: 'discovery_plus', label: 'Discovery+ / Eurosport', countryCodes: ['GB', 'IE', 'DE', 'FR', 'IT', 'ES', 'NL', 'SE', 'NO', 'DK', 'FI', 'PL'], sportKeys: ['snooker'], priority: 2 },
  // Darts
  { ruleKey: 'darts_global_pdc', providerKey: 'pdc_tv', label: 'PDC TV', countryCodes: [], sportKeys: ['darts'], priority: 10 },
  { ruleKey: 'darts_gb_sky', providerKey: 'sky_sports', label: 'Sky Sports', countryCodes: ['GB', 'IE'], sportKeys: ['darts'], priority: 1 },
  { ruleKey: 'darts_ca_dazn', providerKey: 'dazn', label: 'DAZN', countryCodes: ['CA'], sportKeys: ['darts'], priority: 1 },
  // Track / athletics and Olympic-event fallbacks
  { ruleKey: 'athletics_global_worldathletics', providerKey: 'world_athletics_watch', label: 'World Athletics Watch', countryCodes: [], sportKeys: ['athletics', 'track'], priority: 10 },
  { ruleKey: 'olympic_us_peacock', providerKey: 'peacock', label: 'Peacock', countryCodes: ['US'], sportKeys: ['olympic_sports', 'olympic', 'track'], leagueNamePattern: /olympic|paralympic|world athletics|diamond league/i, priority: 1 },
  { ruleKey: 'olympic_us_nbc', providerKey: 'nbc_olympics', label: 'NBC Olympics', countryCodes: ['US'], sportKeys: ['olympic_sports', 'olympic', 'track'], leagueNamePattern: /olympic|paralympic/i, priority: 2 },
  { ruleKey: 'olympic_ca_cbc', providerKey: 'cbc_gem', label: 'CBC Gem', countryCodes: ['CA'], sportKeys: ['olympic_sports', 'olympic', 'track'], leagueNamePattern: /olympic|paralympic/i, priority: 1 },
  { ruleKey: 'olympic_gb_bbc', providerKey: 'bbc_iplayer', label: 'BBC iPlayer', countryCodes: ['GB'], sportKeys: ['olympic_sports', 'olympic', 'track'], leagueNamePattern: /olympic|paralympic/i, priority: 1 },
  { ruleKey: 'olympic_eu_discovery', providerKey: 'discovery_plus', label: 'Discovery+ / Eurosport', countryCodes: ['GB', 'IE', 'DE', 'FR', 'IT', 'ES', 'NL', 'SE', 'NO', 'DK', 'FI', 'PL'], sportKeys: ['olympic_sports', 'olympic'], leagueNamePattern: /olympic|paralympic/i, priority: 2 },
  { ruleKey: 'olympic_global_official', providerKey: 'olympics_com', label: 'Olympics.com', countryCodes: [], sportKeys: ['olympic_sports', 'olympic'], leagueNamePattern: /olympic|paralympic/i, priority: 9 },
  // Combat sports / UFC
  { ruleKey: 'ufc_us_paramount', providerKey: 'paramount_plus', label: 'Paramount+', countryCodes: ['US'], sportKeys: ['combat_sports', 'combat', 'mma'], leagueNamePattern: /\bufc\b|ultimate fighting/i, priority: 1 },
  { ruleKey: 'ufc_global_fightpass', providerKey: 'ufc_fight_pass', label: 'UFC Fight Pass', countryCodes: [], sportKeys: ['combat_sports', 'combat', 'mma'], leagueNamePattern: /\bufc\b|ultimate fighting/i, priority: 3 },
  // Esports
  { ruleKey: 'esports_lol', providerKey: 'lolesports', label: 'LoL Esports', countryCodes: [], sportKeys: ['esports'], leagueNamePattern: /league of legends|\blol\b|mid-season invitational|\bmsi\b|worlds/i, priority: 1 },
  { ruleKey: 'esports_valorant', providerKey: 'valorant_twitch', label: 'VALORANT Twitch', countryCodes: [], sportKeys: ['esports'], leagueNamePattern: /valorant|\bvct\b/i, priority: 1 },
  { ruleKey: 'esports_blast', providerKey: 'blastpremier_twitch', label: 'BLAST Premier Twitch', countryCodes: [], sportKeys: ['esports'], leagueNamePattern: /counter-strike|cs2|blast/i, priority: 1 },
  { ruleKey: 'esports_esl', providerKey: 'eslcs_twitch', label: 'ESL CS Twitch', countryCodes: [], sportKeys: ['esports'], leagueNamePattern: /\besl\b|\biem\b/i, priority: 2 },

  // --- Soccer leagues (docs/where-to-watch-rights-truth.md "Soccer Leagues And Competitions").
  // Official rights holders per market; matched on league name so no DB league_id is required.
  // English Premier League
  { ruleKey: 'epl_us_nbc', providerKey: 'nbc_sports', label: 'NBC Sports', countryCodes: ['US'], sportKeys: ['soccer'], leagueNamePattern: /^(?:english )?premier league\b/i, priority: 1 },
  { ruleKey: 'epl_us_peacock', providerKey: 'peacock', label: 'Peacock', countryCodes: ['US'], sportKeys: ['soccer'], leagueNamePattern: /^(?:english )?premier league\b/i, priority: 2 },
  { ruleKey: 'epl_us_fubo', providerKey: 'fubo', label: 'Fubo', countryCodes: ['US'], sportKeys: ['soccer'], leagueNamePattern: /^(?:english )?premier league\b/i, priority: 3 },
  { ruleKey: 'epl_ca_fubo', providerKey: 'fubo', label: 'Fubo', countryCodes: ['CA'], sportKeys: ['soccer'], leagueNamePattern: /^(?:english )?premier league\b/i, priority: 1 },
  { ruleKey: 'epl_gb_sky', providerKey: 'sky_sports', label: 'Sky Sports', countryCodes: ['GB', 'IE'], sportKeys: ['soccer'], leagueNamePattern: /^(?:english )?premier league\b/i, priority: 1 },
  { ruleKey: 'epl_gb_tnt', providerKey: 'tnt_sports_uk', label: 'TNT Sports', countryCodes: ['GB', 'IE'], sportKeys: ['soccer'], leagueNamePattern: /^(?:english )?premier league\b/i, priority: 2 },
  { ruleKey: 'epl_gb_bbc', providerKey: 'bbc_iplayer', label: 'BBC (highlights)', countryCodes: ['GB'], sportKeys: ['soccer'], leagueNamePattern: /^(?:english )?premier league\b/i, priority: 3 },
  { ruleKey: 'epl_fr_canal', providerKey: 'canal_plus', label: 'CANAL+', countryCodes: ['FR'], sportKeys: ['soccer'], leagueNamePattern: /^(?:english )?premier league\b/i, priority: 1 },
  { ruleKey: 'epl_de_sky', providerKey: 'sky_de', label: 'Sky Deutschland', countryCodes: ['DE', 'AT'], sportKeys: ['soccer'], leagueNamePattern: /^(?:english )?premier league\b/i, priority: 1 },
  { ruleKey: 'epl_it_sky', providerKey: 'sky_it', label: 'Sky Italia', countryCodes: ['IT'], sportKeys: ['soccer'], leagueNamePattern: /^(?:english )?premier league\b/i, priority: 1 },
  { ruleKey: 'epl_es_dazn', providerKey: 'dazn_es', label: 'DAZN', countryCodes: ['ES'], sportKeys: ['soccer'], leagueNamePattern: /^(?:english )?premier league\b/i, priority: 1 },
  { ruleKey: 'epl_nl_viaplay', providerKey: 'viaplay', label: 'Viaplay', countryCodes: ['NL'], sportKeys: ['soccer'], leagueNamePattern: /^(?:english )?premier league\b/i, priority: 1 },
  // UEFA Champions League
  { ruleKey: 'ucl_us_paramount', providerKey: 'paramount_plus', label: 'Paramount+', countryCodes: ['US'], sportKeys: ['soccer'], leagueNamePattern: /uefa champions league|^champions league\b/i, priority: 1 },
  { ruleKey: 'ucl_us_tudn', providerKey: 'tudn', label: 'TUDN', countryCodes: ['US'], sportKeys: ['soccer'], leagueNamePattern: /uefa champions league|^champions league\b/i, priority: 2 },
  { ruleKey: 'ucl_ca_dazn', providerKey: 'dazn', label: 'DAZN', countryCodes: ['CA'], sportKeys: ['soccer'], leagueNamePattern: /uefa champions league|^champions league\b/i, priority: 1 },
  { ruleKey: 'ucl_gb_tnt', providerKey: 'tnt_sports_uk', label: 'TNT Sports', countryCodes: ['GB'], sportKeys: ['soccer'], leagueNamePattern: /uefa champions league|^champions league\b/i, priority: 1 },
  { ruleKey: 'ucl_gb_prime', providerKey: 'prime_video', label: 'Prime Video', countryCodes: ['GB'], sportKeys: ['soccer'], leagueNamePattern: /uefa champions league|^champions league\b/i, priority: 2 },
  { ruleKey: 'ucl_ie_premier', providerKey: 'premier_sports', label: 'Premier Sports', countryCodes: ['IE'], sportKeys: ['soccer'], leagueNamePattern: /uefa champions league|^champions league\b/i, priority: 1 },
  { ruleKey: 'ucl_ie_rte', providerKey: 'rte_player', label: 'RTE Player', countryCodes: ['IE'], sportKeys: ['soccer'], leagueNamePattern: /uefa champions league|^champions league\b/i, priority: 2 },
  { ruleKey: 'ucl_fr_canal', providerKey: 'canal_plus', label: 'CANAL+', countryCodes: ['FR'], sportKeys: ['soccer'], leagueNamePattern: /uefa champions league|^champions league\b/i, priority: 1 },
  { ruleKey: 'ucl_de_dazn', providerKey: 'dazn', label: 'DAZN', countryCodes: ['DE'], sportKeys: ['soccer'], leagueNamePattern: /uefa champions league|^champions league\b/i, priority: 1 },
  { ruleKey: 'ucl_de_prime', providerKey: 'prime_video', label: 'Prime Video', countryCodes: ['DE'], sportKeys: ['soccer'], leagueNamePattern: /uefa champions league|^champions league\b/i, priority: 2 },
  { ruleKey: 'ucl_it_sky', providerKey: 'sky_it', label: 'Sky Italia', countryCodes: ['IT'], sportKeys: ['soccer'], leagueNamePattern: /uefa champions league|^champions league\b/i, priority: 1 },
  { ruleKey: 'ucl_it_prime', providerKey: 'prime_video', label: 'Prime Video', countryCodes: ['IT'], sportKeys: ['soccer'], leagueNamePattern: /uefa champions league|^champions league\b/i, priority: 2 },
  { ruleKey: 'ucl_es_movistar', providerKey: 'movistar_plus', label: 'Movistar Plus+', countryCodes: ['ES'], sportKeys: ['soccer'], leagueNamePattern: /uefa champions league|^champions league\b/i, priority: 1 },
  { ruleKey: 'ucl_nl_ziggo', providerKey: 'ziggo_sport', label: 'Ziggo Sport', countryCodes: ['NL'], sportKeys: ['soccer'], leagueNamePattern: /uefa champions league|^champions league\b/i, priority: 1 },
  // LaLiga
  { ruleKey: 'laliga_us_espn', providerKey: 'espn_plus', label: 'ESPN+', countryCodes: ['US'], sportKeys: ['soccer'], leagueNamePattern: /la\s?liga/i, priority: 1 },
  { ruleKey: 'laliga_gb_premier', providerKey: 'premier_sports', label: 'Premier Sports', countryCodes: ['GB', 'IE'], sportKeys: ['soccer'], leagueNamePattern: /la\s?liga/i, priority: 1 },
  { ruleKey: 'laliga_es_movistar', providerKey: 'movistar_plus', label: 'Movistar Plus+', countryCodes: ['ES'], sportKeys: ['soccer'], leagueNamePattern: /la\s?liga/i, priority: 1 },
  // Bundesliga
  { ruleKey: 'bundesliga_us_espn', providerKey: 'espn_plus', label: 'ESPN+', countryCodes: ['US'], sportKeys: ['soccer'], leagueNamePattern: /^(?:german )?bundesliga\b/i, priority: 1 },
  { ruleKey: 'bundesliga_de_sky', providerKey: 'sky_de', label: 'Sky Deutschland', countryCodes: ['DE', 'AT'], sportKeys: ['soccer'], leagueNamePattern: /^(?:german )?bundesliga\b/i, priority: 1 },
  // Serie A
  { ruleKey: 'seriea_us_paramount', providerKey: 'paramount_plus', label: 'Paramount+', countryCodes: ['US'], sportKeys: ['soccer'], leagueNamePattern: /^(?:italian )?serie a\b/i, priority: 1 },
  { ruleKey: 'seriea_ca_fubo', providerKey: 'fubo', label: 'Fubo', countryCodes: ['CA'], sportKeys: ['soccer'], leagueNamePattern: /^(?:italian )?serie a\b/i, priority: 1 },
  { ruleKey: 'seriea_gb_dazn', providerKey: 'dazn', label: 'DAZN', countryCodes: ['GB', 'IE'], sportKeys: ['soccer'], leagueNamePattern: /^(?:italian )?serie a\b/i, priority: 1 },
  { ruleKey: 'seriea_it_dazn', providerKey: 'dazn_it', label: 'DAZN', countryCodes: ['IT'], sportKeys: ['soccer'], leagueNamePattern: /^(?:italian )?serie a\b/i, priority: 1 },
  // Ligue 1
  { ruleKey: 'ligue1_ca_bein', providerKey: 'bein_sports', label: 'beIN SPORTS', countryCodes: ['CA'], sportKeys: ['soccer'], leagueNamePattern: /ligue 1/i, priority: 1 },
  { ruleKey: 'ligue1_us_bein', providerKey: 'bein_sports', label: 'beIN SPORTS', countryCodes: ['US'], sportKeys: ['soccer'], leagueNamePattern: /ligue 1/i, priority: 1 },
  { ruleKey: 'ligue1_fr_plus', providerKey: 'ligue1_plus', label: 'Ligue 1+', countryCodes: ['FR'], sportKeys: ['soccer'], leagueNamePattern: /ligue 1/i, priority: 1 },

  // --- Major multi-sport routes (docs "Major Multi-Sport Watch Routes").
  // NBA
  { ruleKey: 'nba_global_leaguepass', providerKey: 'nba_league_pass', label: 'NBA League Pass', countryCodes: ['US', 'CA', 'GB', 'AU', 'IN'], sportKeys: ['basketball'], leagueNamePattern: /\bnba\b|national basketball/i, priority: 4 },
  { ruleKey: 'nba_us_prime', providerKey: 'prime_video', label: 'Prime Video', countryCodes: ['US'], sportKeys: ['basketball'], leagueNamePattern: /\bnba\b|national basketball/i, priority: 2 },
  { ruleKey: 'nba_us_espn', providerKey: 'espn_watch', label: 'ABC / ESPN', countryCodes: ['US'], sportKeys: ['basketball'], leagueNamePattern: /\bnba\b|national basketball/i, priority: 3 },
  { ruleKey: 'nba_us_nbc', providerKey: 'nbc_sports', label: 'NBC Sports', countryCodes: ['US'], sportKeys: ['basketball'], leagueNamePattern: /\bnba\b|national basketball/i, priority: 1 },
  { ruleKey: 'nba_us_peacock', providerKey: 'peacock', label: 'Peacock', countryCodes: ['US'], sportKeys: ['basketball'], leagueNamePattern: /\bnba\b|national basketball/i, priority: 2 },
  // MLB
  { ruleKey: 'mlb_global_mlbtv', providerKey: 'mlb_tv', label: 'MLB.TV', countryCodes: ['US', 'CA', 'GB', 'AU', 'JP'], sportKeys: ['baseball'], leagueNamePattern: /\bmlb\b|major league baseball/i, priority: 4 },
  // Formula 1 (US is Apple TV from 2026; canonical country/broadcaster table on formula1.com)
  { ruleKey: 'f1_global_f1tv', providerKey: 'formula1_tv', label: 'F1 TV', countryCodes: [], sportKeys: ['motorsport'], leagueNamePattern: /formula 1|formula one|\bf1\b/i, priority: 5 },
  { ruleKey: 'f1_us_apple', providerKey: 'apple_tv', label: 'Apple TV', countryCodes: ['US'], sportKeys: ['motorsport'], leagueNamePattern: /formula 1|formula one|\bf1\b/i, priority: 1 },
  { ruleKey: 'f1_ca_tsn', providerKey: 'tsn', label: 'TSN / RDS', countryCodes: ['CA'], sportKeys: ['motorsport'], leagueNamePattern: /formula 1|formula one|\bf1\b/i, priority: 1 },
  { ruleKey: 'f1_gb_sky', providerKey: 'sky_sports', label: 'Sky Sports F1', countryCodes: ['GB', 'IE'], sportKeys: ['motorsport'], leagueNamePattern: /formula 1|formula one|\bf1\b/i, priority: 1 },
  { ruleKey: 'f1_gb_c4', providerKey: 'channel4', label: 'Channel 4 (highlights)', countryCodes: ['GB'], sportKeys: ['motorsport'], leagueNamePattern: /formula 1|formula one|\bf1\b/i, priority: 2 },
  { ruleKey: 'f1_es_dazn', providerKey: 'dazn_es', label: 'DAZN', countryCodes: ['ES'], sportKeys: ['motorsport'], leagueNamePattern: /formula 1|formula one|\bf1\b/i, priority: 1 },
  { ruleKey: 'f1_fr_canal', providerKey: 'canal_plus', label: 'CANAL+', countryCodes: ['FR'], sportKeys: ['motorsport'], leagueNamePattern: /formula 1|formula one|\bf1\b/i, priority: 1 },
  { ruleKey: 'f1_de_sky', providerKey: 'sky_de', label: 'Sky Deutschland', countryCodes: ['DE', 'AT'], sportKeys: ['motorsport'], leagueNamePattern: /formula 1|formula one|\bf1\b/i, priority: 1 },
  // Tennis — Wimbledon official coverage page (Slam-specific rights)
  { ruleKey: 'tennis_wimbledon', providerKey: 'wimbledon_tv', label: 'Wimbledon', countryCodes: [], sportKeys: ['tennis'], leagueNamePattern: /wimbledon/i, priority: 2 },
]

function sportAliases(sportKey: string | null | undefined) {
  const key = sportKey?.toLowerCase()
  if (!key) return []
  const aliases: Record<string, string[]> = {
    combat_sports: ['combat_sports', 'combat', 'mma', 'boxing'],
    american_football: ['american_football', 'football', 'nfl', 'cfl'],
    athletics: ['athletics', 'track', 'track_field'],
    olympic_sports: ['olympic_sports', 'olympic'],
    motorsport: ['motorsport'],
  }
  return aliases[key] ?? [key]
}

function includesOrGlobal(values: string[] | null | undefined, value: string | null | undefined) {
  if (!values?.length) return true
  if (!value) return false
  return coversViewer(value.toUpperCase(), values.map(code => code.toUpperCase()))
}

function includesSportOrGlobal(values: string[] | null | undefined, sportKey: string | null | undefined) {
  if (!values?.length) return true
  return sportAliases(sportKey).some((alias) => values.includes(alias))
}

function catalogWatchOptions(query: WatchQuery, limit: number): WatchOption[] {
  const region = (query.regionCode ?? '').toUpperCase()
  const leagueName = query.leagueName?.trim() ?? ''
  const seen = new Set<string>()

  return CATALOG_RULES
    .filter((rule) => {
      if (!includesOrGlobal(rule.countryCodes, region)) return false
      if (!includesSportOrGlobal(rule.sportKeys, query.sportKey)) return false
      return !rule.leagueNamePattern || rule.leagueNamePattern.test(leagueName)
    })
    .sort((a, b) => a.priority - b.priority || a.label.localeCompare(b.label))
    .flatMap((rule) => {
      const link = watchLinkFor(rule.providerKey)
      if (!link) return []
      return [{
        key: rule.ruleKey,
        countryMatched: rule.countryCodes.length > 0,
        name: rule.label || link.name,
        href: link.href,
        affiliate: link.affiliate,
        network: undefined,
        source: 'catalog' as const,
        priority: rule.priority,
        scope: 'league' as const,
      }]
    })
    .filter((option) => {
      const dedupeKey = `${option.name}:${option.href}`
      if (seen.has(dedupeKey)) return false
      seen.add(dedupeKey)
      return true
    })
    .slice(0, limit)
}

export function fallbackWatchOptions(regionCode?: string | null, sportKey?: string | null, limit = 5, leagueName?: string | null): WatchOption[] {
  if (!regionCode?.trim()) return []
  const catalog = catalogWatchOptions({ regionCode, sportKey, leagueName }, limit)
  if (catalog.length) return catalog

  const region = (regionCode ?? '').toUpperCase()
  const exact = WATCH_PROVIDERS.filter(
    (p) =>
      coversViewer(region, p.regions) &&
      includesSportOrGlobal(p.sports, sportKey),
  )
  const global = WATCH_PROVIDERS.filter(p => !p.regions.length && includesSportOrGlobal(p.sports, sportKey))
  const providers = (exact.length ? exact : global).slice(0, limit)

  return providers.flatMap((provider, index) => {
    const link = watchLinkFor(provider.key)
    if (!link) return []
    return [{
      key: provider.key,
      countryMatched: provider.regions.length > 0,
      name: link.name,
      href: link.href,
      affiliate: link.affiliate,
      network: undefined,
      source: 'fallback' as const,
      priority: index + 100,
      scope: 'directory' as const,
    }]
  })
}

export function mapWatchRows(rows: WatchLinkRow[], query: WatchQuery): WatchOption[] {
  const region = (query.regionCode ?? '').toUpperCase()
  const leagueName = query.leagueName?.trim() ?? ''
  const wantsWorldCup = WORLD_CUP_2026.test(leagueName)
  const seen = new Set<string>()

  return rows
    .filter((row) => {
      if (!row.watch_providers || row.watch_providers.is_active === false) return false
      if (row.starts_at && !(Date.parse(row.starts_at) <= Date.now())) return false
      if (row.ends_at && !(Date.parse(row.ends_at) > Date.now())) return false
      if (row.event_id && row.event_id !== query.eventId) return false
      if (row.league_id && row.league_id !== query.leagueId) {
        const isWorldCupLeague = wantsWorldCup && row.sport_keys.includes('world_cup')
        if (!isWorldCupLeague) return false
      }
      if (!region) return false
      if (row.country_codes?.length) {
        if (!coversViewer(region, row.country_codes.map(c => c.toUpperCase()), row.excluded_country_codes?.map(c => c.toUpperCase()))) return false
      } else if (row.excluded_country_codes?.length) return false
      if (!includesSportOrGlobal(row.sport_keys, query.sportKey)) return false
      if (wantsWorldCup && !row.event_id && !row.sport_keys.includes('world_cup')) return false
      return true
    })
    .flatMap((row) => {
      const provider = row.watch_providers!
      // Old paid rows may contain tracking URLs; use the provider's direct destination.
      const href = safeWatchUrl(row.link_kind === 'affiliate' || row.link_kind === 'sponsored'
        ? provider.direct_url
        : row.url ?? provider.direct_url)
      if (!href) return []
      const exactBoost = row.event_id ? -1000 : row.league_id ? -500 : 0
      const affiliate = false
      return [{
        key: `${row.provider_key}:${href}`,
        countryMatched: Boolean(row.country_codes?.length),
        name: row.label ?? provider.name,
        href,
        affiliate,
        network: undefined,
        source: 'db' as const,
        priority: row.priority + provider.priority + exactBoost,
        scope: row.event_id && row.country_codes?.length && row.url && row.link_kind !== 'affiliate' && row.link_kind !== 'sponsored'
          ? 'event' as const : row.league_id ? 'league' as const : 'directory' as const,
      }]
    })
    .sort((a, b) => Number(b.countryMatched) - Number(a.countryMatched) || a.priority - b.priority || a.name.localeCompare(b.name))
    .filter((option) => {
      const dedupeKey = `${option.name}:${option.href}`
      if (seen.has(dedupeKey)) return false
      seen.add(dedupeKey)
      return true
    })
}

async function loadWatchLinkRows(query: WatchQuery): Promise<{ rows: WatchLinkRow[]; configured: boolean }> {
  const supabase = await getPublicScheduleClient()
  if (!supabase) return { rows: [], configured: false }

  try {
    // Share league/directory data across cards, and batch event-specific reads.
    // A growing TV feed must not truncate the exact event behind a global limit.
    const common = cachedRows('common', async () => {
      const rows: WatchLinkRow[] = []
      for (let offset = 0; ; offset += 1000) {
        const { data, error } = await supabase.from('watch_links').select(WATCH_FIELDS)
          .eq('is_active', true).is('event_id', null).order('id').range(offset, offset + 999)
        if (error) throw error
        const page = (data ?? []) as unknown as WatchLinkRow[]
        rows.push(...page)
        if (page.length < 1000) break
      }
      return rows
    })
    const exact = query.exactEventRows ?? (query.eventId && /^[0-9a-f-]{36}$/i.test(query.eventId) ? eventRows(query.eventId) : [])
    const [commons, events] = await Promise.all([common, exact])
    return { rows: [...commons, ...events], configured: true }
  } catch {
    return { rows: [], configured: true }
  }
}

export function useWatchOptions(query: WatchQuery): { links: WatchOption[]; loading: boolean; configured: boolean } {
  const limit = query.limit ?? 5
  const fallback = fallbackWatchOptions(query.regionCode, query.sportKey, limit, query.leagueName)
  const [state, setState] = useState<{
    key: string
    links: WatchOption[]
    configured: boolean
  }>({ key: '', links: fallback, configured: true })
  const key = [
    query.eventId ?? '',
    query.leagueId ?? '',
    query.leagueName ?? '',
    query.sportKey ?? '',
    query.regionCode ?? '',
    limit,
  ].join('|')

  useEffect(() => {
    let cancelled = false
    loadWatchLinkRows(query).then(({ rows, configured }) => {
      if (cancelled) return
      // League-specific routes take precedence over old sport-wide broadcaster rows.
      const scopedRows = rows.filter(row => (row.event_id === query.eventId && Boolean(row.event_id)) || (row.league_id === query.leagueId && Boolean(row.league_id)))
      const scopedLinks = mapWatchRows(scopedRows, query).slice(0, limit)
      const links = scopedLinks.length ? scopedLinks : query.leagueName ? fallback : mapWatchRows(rows, query).slice(0, limit)
      setState({ key, links: links.length ? links : fallback, configured })
    })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, query.exactEventRows])

  const loading = state.key !== key
  return {
    links: loading ? fallback : state.links,
    loading,
    configured: state.configured,
  }
}
