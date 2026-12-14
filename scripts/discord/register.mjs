import { DISCORD_COMMANDS } from '../../worker/discord-interactions.ts'
import { DISCORD_APPLICATION_ID } from '../../supabase/functions/discord-bot/config.ts'

// Deliberately guild-scoped until the owner completes real Discord acceptance.
const guild = process.env.DISCORD_TEST_GUILD_ID
const token = process.env.DISCORD_BOT_TOKEN
if (!/^\d{17,20}$/.test(guild ?? '') || !token || /\s/.test(token)) throw Error('Configure the test Server ID and encrypted bot token first')
const headers = { Authorization: `Bot ${token}`, 'Content-Type': 'application/json' }
async function discord(route, init = {}) {
  const response = await fetch(`https://discord.com/api/v10${route}`, { ...init, headers, signal: AbortSignal.timeout(10000), redirect: 'error' })
  if (!response.ok) throw Error(`Discord setup failed with HTTP ${response.status}; no credentials or response body logged`)
  return response.json()
}
const application = await discord('/oauth2/applications/@me')
if (application.id !== DISCORD_APPLICATION_ID) throw Error('Bot token belongs to another Discord application; stopped')
const definitions = DISCORD_COMMANDS.map(command => ({ name: command.name, description: command.description, type: command.type, ...('options' in command ? { options: command.options } : {}) }))
const commands = await discord(`/applications/${DISCORD_APPLICATION_ID}/guilds/${guild}/commands`, { method: 'PUT', body: JSON.stringify(definitions) })
if (!Array.isArray(commands) || commands.length !== DISCORD_COMMANDS.length) throw Error('Discord command registration was incomplete')
console.log(`Registered ${commands.length} commands in the private test server: ${commands.map(command => command.name).join(', ')}`)
