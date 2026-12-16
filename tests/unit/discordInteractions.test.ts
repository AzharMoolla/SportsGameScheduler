import { expect, it } from 'vitest'
import { discordInteraction, discordFixtureLines, upcomingDiscordFixtures } from '../../worker/discord-interactions'

it('filters already-started exact fixtures before selecting the next result, preserving future date-only entries', () => {
  const rows = [
    {event_id:'a',title:'Already started',starts_at:'2026-12-14T00:00:00Z',starts_at_tbd:false},
    {event_id:'b',title:'Next actual start',starts_at:'2026-12-16T01:00:00Z',starts_at_tbd:false},
    {event_id:'c',title:'Tournament date only',starts_at:'2026-12-17T00:00:00Z',starts_at_tbd:true},
  ]
  expect(upcomingDiscordFixtures(rows,new Date('2026-12-14T04:00:00Z')).map(row=>row.event_id)).toEqual(['b','c'])
})

async function signedCommand(name: string, fetcher: typeof fetch, extra: Record<string,unknown> = {}) {
  const pair = await crypto.subtle.generateKey('Ed25519', true, ['sign','verify'])
  const key = Buffer.from(await crypto.subtle.exportKey('raw', pair.publicKey)).toString('hex')
  const stamp = String(Math.floor(Date.now()/1000))
  const body = JSON.stringify({ type: 2, id: '999900000000000010', application_id: '999900000000000001', member: { user: { id: '999900000000000002', username: 'Silbo test' } }, data: { name }, ...extra })
  const signature = Buffer.from(await crypto.subtle.sign('Ed25519', pair.privateKey, new TextEncoder().encode(stamp+body))).toString('hex')
  return discordInteraction(new Request('https://bot.test/interactions', { method: 'POST', body, headers: { 'X-Signature-Ed25519': signature, 'X-Signature-Timestamp': stamp } }),
    { DISCORD_PUBLIC_KEY: key, DISCORD_APPLICATION_ID: '999900000000000001', SUPABASE_URL: 'https://db.test', SUPABASE_PUBLISHABLE_KEY: 'public', SUPABASE_SERVICE_ROLE_KEY: 'test-only-placeholder' }, fetcher)
}

it('returns bounded sport-labeled autocomplete choices without accessing private account services', async () => {
  const requests: string[] = []
  const response = await signedCommand('next',async (url,init) => {
    requests.push(String(url))
    expect(JSON.parse(String(init?.body))).toEqual({query_text:'torontomaple'})
    return Response.json([{entity_kind:'team',entity_id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',name:'Toronto Maple Leafs',sport_key:'hockey'},
      {entity_kind:'team',entity_id:'invalid',name:'Ignore malformed IDs',sport_key:'hockey'}])
  },{type:4,data:{name:'next',options:[{name:'query',value:'torontomaple',focused:true}]}})
  expect(requests).toEqual(['https://db.test/rest/v1/rpc/discord_search_choices'])
  expect(await response.json()).toEqual({type:8,data:{choices:[{name:'Toronto Maple Leafs · hockey',value:'team:aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'}]}})
  expect(response.headers.get('cache-control')).toBe('no-store')
})

it('returns empty autocomplete for short, malformed or unavailable search instead of an invalid message response', async () => {
  let requests=0
  for (const options of [[{name:'query',value:'t',focused:true}],{}]) {
    const response=await signedCommand('next',async()=>{requests++;throw Error('must not request')},{type:4,data:{name:'next',options}})
    expect(await response.json()).toEqual({type:8,data:{choices:[]}})
  }
  expect(requests).toBe(0)
  const response=await signedCommand('next',async()=>Response.json({error:'unavailable'},{status:503}),{type:4,data:{name:'next',options:[{name:'query',value:'leafs',focused:true}]}})
  expect(await response.json()).toEqual({type:8,data:{choices:[]}})
})

it('offers typo alternatives privately rather than claiming an uncertain team is an exact match', async () => {
  const response=await signedCommand('schedule',async url => {
    if(String(url).endsWith('/discord_bot_action'))return Response.json({status:'ok'})
    if(String(url).endsWith('/search_discord_schedule'))return Response.json([])
    return Response.json([{entity_kind:'team',entity_id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',name:'Toronto Maple Leafs',sport_key:'hockey'}])
  },{data:{name:'schedule',options:[{name:'query',value:'toronto mapel leafs'}]}})
  const payload=await response.json()
  expect(payload.data.content).toContain('Did you mean:')
  expect(payload.data.content).toContain('Toronto Maple Leafs')
  expect(payload.data.content).toContain('choose a suggestion')
  expect(payload.data.flags).toBe(64)
  expect(payload.data.allowed_mentions.parse).toEqual([])
})

it('uses signed Discord identity and stores only the hash of a private link challenge', async () => {
  let argumentsSent: Record<string, string> = {}
  const response = await signedCommand('link', async (_url, init) => { argumentsSent = JSON.parse(String(init?.body)); return Response.json({ status: 'link_ready' }) })
  const payload = await response.json()
  const code = payload.data.content.match(/#discord=([a-f0-9]{48})/)[1]
  expect(argumentsSent.discord_id).toBe('999900000000000002')
  expect(argumentsSent.link_hash).toBe(Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code))).toString('hex'))
  expect(JSON.stringify(argumentsSent)).not.toContain(code)
  expect(payload.data.flags).toBe(64)
  expect(payload.data.allowed_mentions.parse).toEqual([])
  expect(response.headers.get('cache-control')).toBe('no-store')
  expect(payload.data.content).toContain('/confirm')
})

it('never fetches or reveals personal fixtures when the current Fan check fails or the interaction replays', async () => {
  for (const status of ['fan_required','not_linked','replay','rate_limited']) {
    let calls = 0
    const response = await signedCommand('myschedule', async () => { calls++; return Response.json({ status, events: [{ title: 'must not leak' }] }) })
    const payload = await response.json()
    expect(calls).toBe(1)
    expect(payload.data.content).not.toContain('must not leak')
    expect(payload.data.flags).toBe(64)
  }
})

it('renders only authorized saved fixtures in a private response and preserves local timestamps', async () => {
  const response = await signedCommand('myschedule', async () => Response.json({ status: 'ok', events: [{ event_id: 'aaaaaaaa-1111-4444-8888-bbbbbbbbbbbb', title: 'Saved match @everyone', starts_at: '2026-12-14T19:00:00Z', starts_at_tbd: false }] }))
  const payload = await response.json()
  expect(payload.data.content).toContain('Saved match')
  expect(payload.data.content).toContain('<t:')
  expect(payload.data.flags).toBe(64)
  expect(payload.data.allowed_mentions.parse).toEqual([])
})

it('rejects unsigned Discord traffic before reading schedules', async () => {
  let reads = 0
  const response = await discordInteraction(new Request('https://bot.test/interactions', { method: 'POST', body: '{}' }),
    { DISCORD_PUBLIC_KEY: 'a'.repeat(64), SUPABASE_URL: 'https://db.test', SUPABASE_PUBLISHABLE_KEY: 'public' }, async () => { reads++; return Response.json([]) })
  expect(response.status).toBe(401)
  expect(reads).toBe(0)
})

it('accepts a genuine signed ping and rejects a tampered body', async () => {
  const pair = await crypto.subtle.generateKey('Ed25519', true, ['sign', 'verify'])
  const pub = Buffer.from(await crypto.subtle.exportKey('raw', pair.publicKey)).toString('hex')
  const stamp = String(Math.floor(Date.now() / 1000)), body = JSON.stringify({ type: 1 })
  const signature = Buffer.from(await crypto.subtle.sign('Ed25519', pair.privateKey, new TextEncoder().encode(stamp + body))).toString('hex')
  const env = { DISCORD_PUBLIC_KEY: pub, SUPABASE_URL: 'https://db.test', SUPABASE_PUBLISHABLE_KEY: 'public' }
  const headers = { 'X-Signature-Ed25519': signature, 'X-Signature-Timestamp': stamp }
  expect(await (await discordInteraction(new Request('https://bot.test/interactions', { method: 'POST', headers, body }), env)).json()).toEqual({ type: 1 })
  expect((await discordInteraction(new Request('https://bot.test/interactions', { method: 'POST', headers, body: '{"type":2}' }), env)).status).toBe(401)
})

it('rejects excessive wire bytes before verifying or looking up schedules, including streamed Unicode', async () => {
  const env = { DISCORD_PUBLIC_KEY: 'a'.repeat(64), SUPABASE_URL: 'https://db.test', SUPABASE_PUBLISHABLE_KEY: 'public' }
  const headers = { 'X-Signature-Ed25519': 'a'.repeat(128), 'X-Signature-Timestamp': String(Math.floor(Date.now() / 1000)) }
  let reads = 0, cancelled = false
  const fetcher = async () => { reads++; return Response.json([]) }
  const stream = new ReadableStream({ start(controller) { controller.enqueue(new TextEncoder().encode('é'.repeat(9000))) }, cancel() { cancelled = true } })
  const request = new Request('https://bot.test/interactions', { method: 'POST', headers, body: stream, duplex: 'half' } as RequestInit)
  expect((await discordInteraction(request, env, fetcher)).status).toBe(413)
  expect(cancelled).toBe(true)
  const oversized = new Request('https://bot.test/interactions', { method: 'POST', headers: { ...headers, 'Content-Length': '20000' }, body: '{}' })
  expect((await discordInteraction(oversized, env, fetcher)).status).toBe(413)
  expect(reads).toBe(0)
})

it('uses viewer-local Discord timestamps only for confirmed starts and keeps unknown times explicit', () => {
  const id = 'aaaaaaaa-1111-4444-8888-bbbbbbbbbbbb'
  const lines = discordFixtureLines([{ event_id: id, title: '[Team] vs @everyone', starts_at: '2026-12-14T00:00:00Z', starts_at_tbd: false },
    { event_id: id, title: 'Tournament dates', starts_at: '2027-01-10T00:00:00Z', starts_at_tbd: true }])
  expect(lines).toContain('<t:1797206400:f>')
  expect(lines).toContain('2027-01-10 · time unconfirmed')
  expect(lines).toContain('\\[Team\\]')
  expect(lines).toContain(`https://silbosports.com/events/${id}`)
})
