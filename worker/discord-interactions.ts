// Standalone Discord HTTP interaction adapter. Not wired into the website Worker.
// Uses Discord's signed-request protocol and the existing public-only schedule RPC.
type Env = { DISCORD_PUBLIC_KEY?: string; DISCORD_APPLICATION_ID?: string; SUPABASE_URL: string; SUPABASE_PUBLISHABLE_KEY: string }
type Fixture = { event_id: string; title: string; starts_at: string | null; starts_at_tbd: boolean }

export const DISCORD_COMMANDS = ['next', 'schedule'].map(name => ({
  name, description: name === 'next' ? 'Find the next published event for a team, player or competition' : 'Find upcoming fixtures on Silbo Sports',
  type: 1, contexts: [0], integration_types: [0],
  options: [{ type: 3, name: 'query', description: 'Team, player or competition name', required: true, min_length: 2, max_length: 80 }],
}))

function bytes(hex: string) { return Uint8Array.from(hex.match(/../g) ?? [], byte => parseInt(byte, 16)) }
function message(content: string) {
  return Response.json({ type: 4, data: { content, flags: 64, allowed_mentions: { parse: [] } } })
}
function escape(text: string) { return text.replace(/[\\`*_~\[\]<>]/g, '\\$&').replace(/[\r\n]/g, ' ').slice(0, 160) }

async function boundedInteractionBody(request: Request): Promise<string | null> {
  const limit = 16_384
  if (Number(request.headers.get('content-length')) > limit) { await request.body?.cancel(); return null }
  const reader = request.body?.getReader()
  const chunks: Uint8Array[] = []; let size = 0
  if (reader) try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > limit) { await reader.cancel(); return null }
      chunks.push(value)
    }
  } finally { reader.releaseLock() }
  const body = new Uint8Array(size); let offset = 0
  for (const chunk of chunks) { body.set(chunk, offset); offset += chunk.byteLength }
  return new TextDecoder('utf-8', { fatal: true }).decode(body)
}

export function discordFixtureLines(rows: Fixture[]) {
  return rows.filter(row => /^[0-9a-f-]{36}$/i.test(row.event_id)).slice(0, 5).map(row => {
    const date = row.starts_at ? new Date(row.starts_at) : null
    const when = !date || !Number.isFinite(date.getTime()) ? 'Date unconfirmed'
      : row.starts_at_tbd ? `${date.toISOString().slice(0, 10)} · time unconfirmed`
      : `<t:${Math.floor(date.getTime() / 1000)}:f>`
    return `**${escape(row.title)}**\n${when}\nhttps://silbosports.com/events/${row.event_id}`
  }).join('\n\n')
}

export async function discordInteraction(request: Request, env: Env, fetcher: typeof fetch = fetch) {
  if (request.method !== 'POST' || new URL(request.url).pathname !== '/interactions') return new Response('Not found', { status: 404 })
  if (!/^[a-f0-9]{64}$/i.test(env.DISCORD_PUBLIC_KEY ?? '')) return new Response('Bot setup incomplete', { status: 503 })
  const signature = request.headers.get('X-Signature-Ed25519') ?? ''
  const timestamp = request.headers.get('X-Signature-Timestamp') ?? ''
  if (!/^[a-f0-9]{128}$/i.test(signature) || !/^\d{10}$/.test(timestamp) || Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return new Response('Invalid signature', { status: 401 })
  let raw: string | null
  try { raw = await boundedInteractionBody(request) } catch { return new Response('Invalid request body', { status: 400 }) }
  if (raw === null) return new Response('Request too large', { status: 413 })
  const key = await crypto.subtle.importKey('raw', bytes(env.DISCORD_PUBLIC_KEY!), { name: 'Ed25519' }, false, ['verify'])
  if (!await crypto.subtle.verify('Ed25519', key, bytes(signature), new TextEncoder().encode(timestamp + raw))) return new Response('Invalid signature', { status: 401 })
  let interaction
  try { interaction = JSON.parse(raw) } catch { return new Response('Invalid JSON', { status: 400 }) }
  if (env.DISCORD_APPLICATION_ID && interaction.application_id !== env.DISCORD_APPLICATION_ID) return new Response('Wrong application', { status: 401 })
  if (interaction.type === 1) return Response.json({ type: 1 })
  if (interaction.type !== 2 || !['next', 'schedule'].includes(interaction.data?.name)) return message('Use /next or /schedule with a team or competition name.')
  const query = interaction.data.options?.find((option: { name: string }) => option.name === 'query')?.value
  if (typeof query !== 'string' || query.trim().length < 2 || query.length > 80) return message('Enter a team, player or competition name, between 2 and 80 characters.')
  try {
    const response = await fetcher(`${env.SUPABASE_URL}/rest/v1/rpc/search_public_schedule`, { method: 'POST',
      headers: { apikey: env.SUPABASE_PUBLISHABLE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ query_text: query.trim() }), signal: AbortSignal.timeout(1500), redirect: 'error' })
    if (!response.ok) throw new Error('Schedule unavailable')
    const rows = await response.json() as Fixture[]
    if (!Array.isArray(rows)) throw new Error('Unexpected schedule response')
    const lines = discordFixtureLines(rows.slice(0, interaction.data.name === 'next' ? 1 : 5))
    return message(lines || 'No upcoming fixtures currently published for that search. Check https://silbosports.com/explore for available coverage.')
  } catch {
    return message('The schedule could not be refreshed right now. Try again, or visit https://silbosports.com/explore.')
  }
}

export default { fetch(request: Request, env: Env) { return discordInteraction(request, env) } }
