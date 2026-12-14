import { expect, it } from 'vitest'
import { discordInteraction, discordFixtureLines } from '../../worker/discord-interactions'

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
