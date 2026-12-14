import { discordInteraction } from '../../../worker/discord-interactions.ts'
import { DISCORD_APPLICATION_ID, DISCORD_PUBLIC_KEY, SUPABASE_PUBLISHABLE_KEY } from './config.ts'

Deno.serve((request: Request) => {
  const env = {
    DISCORD_PUBLIC_KEY: Deno.env.get('DISCORD_PUBLIC_KEY') ?? DISCORD_PUBLIC_KEY,
    DISCORD_APPLICATION_ID: Deno.env.get('DISCORD_APPLICATION_ID') ?? DISCORD_APPLICATION_ID,
    SUPABASE_URL: Deno.env.get('SUPABASE_URL')!,
    SUPABASE_PUBLISHABLE_KEY: Deno.env.get('SUPABASE_PUBLISHABLE_KEY') ?? SUPABASE_PUBLISHABLE_KEY,
    SUPABASE_SERVICE_ROLE_KEY: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
  }
  if (!env.DISCORD_APPLICATION_ID || !env.SUPABASE_SERVICE_ROLE_KEY) return new Response('Bot setup incomplete', { status: 503 })
  return discordInteraction(request, env)
})
