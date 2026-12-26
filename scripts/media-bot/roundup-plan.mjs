import { appendFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { GitHubDeliveryStore } from './github-delivery-store.mjs'
import { roundupFingerprint } from './roundups.mjs'

export async function pendingPlatforms(platforms, mode, now = new Date(), read = async platform => {
  const { state } = await new GitHubDeliveryStore({ platform }).read()
  return state.deliveries
}) {
  if (platforms.some(platform => !['x', 'bluesky'].includes(platform))) throw new Error('Invalid social destination')
  if (mode === 'check' || mode === 'dry-run') return platforms
  if (mode !== 'now' && mode !== 'draft') throw new Error('Invalid social mode')
  const scope = mode === 'draft' ? 'draft' : 'public'
  const key = scope + ':' + roundupFingerprint('daily', now)
  const pending = await Promise.all(platforms.map(async platform => {
    const deliveries = await read(platform)
    const complete = deliveries.some(row => row.key === key && row.status === 'confirmed' &&
      row.result?.postId && (scope === 'draft' || row.result.deliveryStatus === 'sent'))
    return complete ? null : platform
  }))
  return pending.filter(Boolean)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const platforms = await pendingPlatforms(JSON.parse(process.env.SILBO_SOCIAL_DESTINATIONS), process.env.SILBO_BOT_PUBLISH_MODE)
  appendFileSync(process.env.GITHUB_OUTPUT, 'platforms=' + JSON.stringify(platforms) + '\nneeded=' + Boolean(platforms.length) + '\n')
  console.log(platforms.length ? 'Daily roundup pending for ' + platforms.join(', ') : 'Daily roundup already delivered to all selected destinations')
}
