// Deployed through the Discord Edge Function; identities come from signed interactions.
type Env = { DISCORD_PUBLIC_KEY?: string; DISCORD_APPLICATION_ID?: string; SUPABASE_URL: string; SUPABASE_PUBLISHABLE_KEY: string; SUPABASE_SERVICE_ROLE_KEY?: string }
type Fixture = { event_id: string; title: string; starts_at: string | null; starts_at_tbd: boolean }

export const DISCORD_COMMANDS = [...['next', 'schedule'].map(name => ({
  name, description: name === 'next' ? 'Find the next published event for a team, player or competition' : 'Find upcoming fixtures on Silbo Sports',
  type: 1, contexts: [0], integration_types: [0],
  options: [{ type: 3, name: 'query', description: 'Team, player or competition name — choose a suggestion', required: true, autocomplete: true, min_length: 2, max_length: 80 }],
})), ...[
  ['link', 'Privately link your Discord identity to your existing Silbo account'],
  ['confirm', 'Confirm the Silbo account link you approved on the website'],
  ['unlink', 'Disconnect your Silbo account from Discord'],
  ['myschedule', 'Silbo Fan: privately show your next five saved public fixtures'],
  ['status', 'Check your linked Silbo Fan access'],
  ['leagues', 'Open the Silbo community league builder and sharing tools'],
  ['help', 'See available commands and account linking instructions'],
].map(([name, description]) => ({ name, description, type: 1, contexts: [0], integration_types: [0] }))]

function bytes(hex: string) { return Uint8Array.from(hex.match(/../g) ?? [], byte => parseInt(byte, 16)) }
function message(content: string) {
  return Response.json({ type: 4, data: { content, flags: 64, allowed_mentions: { parse: [] } } }, { headers: { 'Cache-Control': 'no-store' } })
}
function escape(text: string) { return text.replace(/[\\`*_~\[\]<>]/g, '\\$&').replace(/[\r\n]/g, ' ').slice(0, 160) }

type SearchChoice = { entity_kind: string; entity_id: string; name: string; sport_key: string }
const entityId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
function validChoices(value: unknown): SearchChoice[] {
  if (!Array.isArray(value)) return []
  return value.filter(row => row && ['team','league'].includes(row.entity_kind) && entityId.test(row.entity_id)
    && typeof row.name === 'string' && row.name.trim() && typeof row.sport_key === 'string').slice(0,10)
}
function autocomplete(rows: SearchChoice[]) {
  return Response.json({ type: 8, data: { choices: rows.map(row => ({
    name: `${row.name} · ${row.sport_key.replaceAll('_',' ')}${row.entity_kind === 'league' ? ' · competition' : ''}`.slice(0,100),
    value: `${row.entity_kind}:${row.entity_id}`,
  })) } }, { headers: { 'Cache-Control': 'no-store' } })
}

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

export function upcomingDiscordFixtures(rows: Fixture[], now = new Date()) {
  return rows.filter(row => row.starts_at && (row.starts_at_tbd
    ? row.starts_at.slice(0,10) >= now.toISOString().slice(0,10)
    : Date.parse(row.starts_at) >= now.getTime()))
}

export async function discordInteraction(request: Request, env: Env, fetcher: typeof fetch = fetch) {
  const deadline = Date.now()+2600
  if (request.method !== 'POST' || !['/interactions','/discord-bot','/functions/v1/discord-bot'].includes(new URL(request.url).pathname)) return new Response('Not found', { status: 404 })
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
  if (!interaction || typeof interaction !== 'object' || Array.isArray(interaction)) return new Response('Invalid interaction', { status: 400 })
  if (env.DISCORD_APPLICATION_ID && interaction.application_id !== env.DISCORD_APPLICATION_ID) return new Response('Wrong application', { status: 401 })
  if (interaction.type === 1) return Response.json({ type: 1 })
  const readSearch = async (rpc: string, query: string) => {
    const response = await fetcher(`${env.SUPABASE_URL}/rest/v1/rpc/${rpc}`, { method: 'POST',
      headers: { apikey: env.SUPABASE_PUBLISHABLE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ query_text: query }), signal: AbortSignal.timeout(Math.max(1,Math.min(1000,deadline-Date.now()))), redirect: 'error' })
    if (!response.ok) throw Error('Search unavailable')
    return response.json()
  }
  // Autocomplete discovers only public fixtures; it never calls the account-link service or consumes its command quota.
  if (interaction.type === 4) {
    if (!['next','schedule'].includes(interaction.data?.name)) return autocomplete([])
    const option = Array.isArray(interaction.data?.options) ? interaction.data.options.find((entry: { name: string; focused?: boolean }) => entry?.name === 'query' && entry.focused) : null
    if (typeof option?.value !== 'string' || option.value.trim().length<2 || option.value.length>80) return autocomplete([])
    try { return autocomplete(validChoices(await readSearch('discord_search_choices',option.value.trim()))) }
    catch { return autocomplete([]) }
  }
  if (interaction.type !== 2 || !DISCORD_COMMANDS.some(command => command.name === interaction.data?.name)) return message('Use /help to see Silbo commands.')
  const command = interaction.data.name
  if (command === 'help') return message('**Silbo Sports**\n/next query · next published fixture\n/schedule query · upcoming fixtures\n/link → approve on Silbo → /confirm\n/myschedule · your next five saved public fixtures (Fan)\n/status · check Fan access\n/unlink · disconnect\n/leagues · league builder and share links\n\nAll responses are private. Existing Fan subscribers use the same subscription. https://silbosports.com')
  // The service-only RPC applies durable replay/rate gates and current Stripe-backed access.
  if (env.SUPABASE_SERVICE_ROLE_KEY) {
    const user = interaction.member?.user ?? interaction.user
    if (!/^[0-9]{17,20}$/.test(user?.id ?? '') || !/^[0-9]{17,20}$/.test(interaction.id ?? '')) return message('Discord identity was missing. Run the command again.')
    try {
      const code = command === 'link' ? Array.from(crypto.getRandomValues(new Uint8Array(24)), byte => byte.toString(16).padStart(2,'0')).join('') : null
      const hash = code ? Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code))), byte => byte.toString(16).padStart(2,'0')).join('') : null
      const result = await fetcher(`${env.SUPABASE_URL}/rest/v1/rpc/discord_bot_action`, { method: 'POST',
        headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ action_name: ['next','schedule'].includes(command) ? 'search' : command, discord_id: user.id, interaction_id: interaction.id, link_hash: hash, discord_name: String(user.global_name || user.username || 'Discord user').slice(0,80) }),
        signal: AbortSignal.timeout(1200), redirect: 'error' })
      if (!result.ok) throw Error('Discord account service unavailable')
      const data = await result.json() as { status: string; events?: Fixture[] }
      const replies: Record<string,string> = {
        rate_limited: 'Please wait a minute before running more commands.', replay: 'This interaction was already handled. Run the command again if needed.',
        already_linked: 'Your Discord identity is already linked. Use /status or /unlink.',
        not_pending: 'Run /link, approve the account on Silbo, then return here and run /confirm within ten minutes.',
        conflict: 'An account is already linked. Disconnect it before linking another.',
        linked: 'Account linked. Existing Silbo Fan access is recognized automatically. Try /myschedule or /status.',
        unlinked: 'Your Discord account is disconnected. Your Silbo subscription has not been cancelled.',
        not_linked: 'Run /link to connect your Silbo account first.',
        fan_required: 'Your account is linked, but active Silbo Fan access is required for this command. Manage your existing subscription or subscribe at https://silbosports.com/pricing',
        fan_active: 'Your linked Silbo Fan access is active. No additional Discord subscription is needed. Try /myschedule.',
      }
      if (replies[data.status]) return message(replies[data.status])
      if (command === 'link' && data.status === 'link_ready') return message(`Open this private link, sign in to your existing Silbo account and approve it. Then return here and run /confirm within ten minutes. Do not share this link.\nhttps://silbosports.com/account#discord=${code}`)
      if (data.status !== 'ok') throw Error('Unexpected account response')
      if (command === 'myschedule') return message(discordFixtureLines(Array.isArray(data.events) ? data.events : []) || 'No saved public fixtures in the next seven days. Save teams, leagues or games at https://silbosports.com/my-schedule. Private community fixtures are not included in this first version.')
    } catch { return message('Silbo account services are temporarily unavailable. Try again shortly. No subscription or link change should be assumed; check /status before retrying.') }
  } else if (!['next','schedule','leagues'].includes(command)) return message('Account linking is not configured yet.')
  if (command === 'leagues') return message('Create a community league, add teams and fixtures, then enable its share link when ready:\nhttps://silbosports.com/custom-leagues\n\nRegistration, standings, result approval and trophy commands are planned; they are not available in this version.')
  const query = Array.isArray(interaction.data.options) ? interaction.data.options.find((option: { name: string }) => option?.name === 'query')?.value : null
  if (typeof query !== 'string' || query.trim().length < 2 || query.length > 80) return message('Enter a team, player or competition name, between 2 and 80 characters.')
  try {
    const rows = await readSearch('search_discord_schedule',query.trim()) as Fixture[]
    if (!Array.isArray(rows)) throw new Error('Unexpected schedule response')
    const lines = discordFixtureLines(upcomingDiscordFixtures(rows).slice(0, interaction.data.name === 'next' ? 1 : 5))
    if (lines) return message(lines)
    let suggestions: SearchChoice[] = []
    try { suggestions = validChoices(await readSearch('discord_search_choices',query.trim())) } catch { /* Keep the useful empty-coverage response if suggestions time out. */ }
    return message(suggestions.length
      ? `No exact match. Did you mean:\n${suggestions.slice(0,5).map(row => `• **${escape(row.name)}** (${escape(row.sport_key.replaceAll('_',' '))})`).join('\n')}\n\nRun /${command} again and choose a suggestion in the query field.`
      : 'No recently verified upcoming fixtures currently published for that search. Try part of a name or choose a query suggestion. Coverage: https://silbosports.com/explore')
  } catch {
    return message('The schedule could not be refreshed right now. Try again, or visit https://silbosports.com/explore.')
  }
}

export default { fetch(request: Request, env: Env) { return discordInteraction(request, env) } }
