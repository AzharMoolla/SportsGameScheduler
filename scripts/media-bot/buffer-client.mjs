import { GitHubDeliveryStore } from './github-delivery-store.mjs'

// One destination per job: independent ledgers prevent partial cross-platform retries.
export const BUFFER_DESTINATIONS = {
  x: { service: 'twitter', handle: 'silbosports', channelEnv: 'SILBO_BUFFER_X_CHANNEL_ID' },
  bluesky: { service: 'bluesky', handle: 'silbosports.bsky.social', channelEnv: 'SILBO_BUFFER_BLUESKY_CHANNEL_ID' },
}

export function bufferLedgerFile(platform = process.env.SILBO_BUFFER_PLATFORM ?? 'x') {
  if (!BUFFER_DESTINATIONS[platform]) throw new BufferError('Unsupported Silbo Buffer destination')
  return `.cache/media-bot/buffer-${platform}-ledger.json`
}
export const SILBO_BUFFER_LIMITS = {
  maxPostsPerHour: 1, maxPostsPerDay: 2, maxPostsPerSportPerDay: 1,
  minMinutesBetweenPosts: 90, monthlyXPostCap: 60, monthlySpendCapUsd: 0,
}

export class BufferError extends Error {
  constructor(message, { retryable = false } = {}) {
    super(message)
    this.name = 'BufferError'
    this.retryable = retryable
  }
}

export class BufferClient {
  constructor({ apiKey = process.env.SILBO_BUFFER_API_KEY ?? '', organizationId = process.env.SILBO_BUFFER_ORGANIZATION_ID ?? '',
    platform = process.env.SILBO_BUFFER_PLATFORM ?? 'x',
    channelId = process.env[BUFFER_DESTINATIONS[platform]?.channelEnv] ?? '', publishMode = process.env.SILBO_BOT_PUBLISH_MODE ?? 'dry-run',
    approvePublicPosting = process.env.SILBO_BOT_APPROVE_PUBLIC_POSTING === 'true', xAutomationReady = process.env.SILBO_X_AUTOMATION_READY === 'true', fetchImpl = globalThis.fetch,
    deliveryStore = process.env.SILBO_BOT_DURABLE_STATE === 'true' ? new GitHubDeliveryStore({ platform, limits: SILBO_BUFFER_LIMITS }) : null,
    wait = ms => new Promise(resolve => setTimeout(resolve, ms)) } = {}) {
    if (!BUFFER_DESTINATIONS[platform]) throw new BufferError('Unsupported Silbo Buffer destination')
    Object.assign(this, { apiKey, organizationId, channelId, platform, publishMode, approvePublicPosting, xAutomationReady, fetchImpl, deliveryStore, wait })
    this.destination = BUFFER_DESTINATIONS[platform]
    this.requests = 0
    this.verifiedChannel = false
  }

  effectivePostType() {
    if (!['dry-run', 'draft', 'schedule', 'now'].includes(this.publishMode)) throw new BufferError('Invalid publishing mode')
    if (['schedule', 'now'].includes(this.publishMode) && !this.approvePublicPosting) throw new BufferError('Public Buffer publishing requires explicit approval')
    if (['schedule', 'now'].includes(this.publishMode) && !this.deliveryStore) throw new BufferError('Public publishing requires durable delivery state')
    if (['schedule', 'now'].includes(this.publishMode) && this.platform === 'x' && !this.xAutomationReady) throw new BufferError('X automation label and public managing-account connection must be verified first')
    return this.publishMode
  }

  resolveTargets(captions) {
    return this.channelId ? [{ platform: this.platform, integrationId: this.channelId, content: captions[this.platform] }] : []
  }

  async request(url, init) {
    if (!this.apiKey) throw new BufferError('Dedicated Silbo Buffer credentials are not configured')
    if (!/^[\x21-\x7e]+$/.test(this.apiKey)) throw new BufferError('The stored Buffer credential contains masked or non-ASCII characters; securely replace it with the actual copied key')
    if (++this.requests > 12) throw new BufferError('Buffer request budget reached')
    let response
    try {
      response = await this.fetchImpl(url, { ...init, redirect: 'error', signal: AbortSignal.timeout(30_000),
        headers: { Authorization: `Bearer ${this.apiKey}`, ...init.headers } })
    } catch (error) {
      // A write may have succeeded before the connection dropped. Never blindly repeat it.
      const code = String(error?.cause?.code ?? error?.name ?? 'network').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40)
      throw new BufferError(`Buffer response was interrupted (${code}); reconcile the remote state before retrying`)
    }
    if (!response.ok) throw new BufferError(`Buffer HTTP ${response.status}`, { retryable: response.status === 429 })
    return response.json()
  }

  async graphql(query, variables) {
    const result = await this.request('https://api.buffer.com', { method: 'POST',
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query, variables }) })
    if (result.errors?.length || !result.data) {
      const reason = String(result.errors?.[0]?.message ?? 'No response data').replaceAll(this.apiKey, '[redacted]').slice(0, 200)
      throw new BufferError(`Buffer GraphQL request failed: ${reason}`)
    }
    return result.data
  }

  async assertChannel() {
    if (this.verifiedChannel) return
    if (!this.organizationId || !this.channelId) throw new BufferError('Dedicated Silbo Buffer organization and channel IDs are required')
    const { channel } = await this.graphql(`query SilboChannel($input: ChannelInput!) {
      channel(input: $input) { id name service organizationId isDisconnected isLocked isQueuePaused }
    }`, { input: { id: this.channelId } })
    if (!channel || channel.id !== this.channelId || channel.organizationId !== this.organizationId ||
      channel.service !== this.destination.service || channel.name.replace(/^@/, '').toLowerCase() !== this.destination.handle ||
      channel.isDisconnected || channel.isLocked || (this.publishMode !== 'draft' && channel.isQueuePaused)) {
      throw new BufferError(`Buffer channel must be the connected, unlocked @${this.destination.handle} account in the configured organization`)
    }
    this.verifiedChannel = true
  }

  async discoverAccount() {
    const { account } = await this.graphql('query SilboOrganizations { account { organizations { id name } } }', {})
    const organizations = (account?.organizations ?? []).filter(org => !this.organizationId || org.id === this.organizationId)
    if (organizations.length !== 1) throw new BufferError('Choose the dedicated Silbo Buffer organization explicitly')
    const organization = organizations[0]
    const { channels } = await this.graphql(`query SilboChannels($input: ChannelsInput!) {
      channels(input: $input) { id name service organizationId }
    }`, { input: { organizationId: organization.id } })
    const matches = (channels ?? []).filter(channel => channel.service === this.destination.service &&
      channel.name.replace(/^@/, '').toLowerCase() === this.destination.handle && (!this.channelId || channel.id === this.channelId))
    if (matches.length !== 1) throw new BufferError(`Exactly one connected @${this.destination.handle} ${this.platform} channel is required`)
    this.organizationId = organization.id
    this.channelId = matches[0].id
    await this.assertChannel()
    return { organizationId: this.organizationId, channelId: this.channelId, organizationName: organization.name }
  }

  async uploadMedia(bytes, filename) {
    if (!Buffer.isBuffer(bytes) || !bytes.length || bytes.length > 10 * 1024 * 1024 || !/\.png$/i.test(filename)) {
      throw new BufferError('A PNG image under 10 MB is required')
    }
    const asset = await this.request('https://uploads.buffer.com/uploads', { method: 'POST', headers: {
      'Tus-Resumable': '1.0.0', 'Content-Type': 'application/offset+octet-stream', 'Upload-Length': String(bytes.length),
      'Upload-Metadata': `filename ${Buffer.from(filename).toString('base64')},organizationId ${Buffer.from(this.organizationId).toString('base64')}`,
    }, body: bytes })
    if (!asset.id || asset.status !== 'ready' || asset.type !== 'image') throw new BufferError('Buffer image is not ready; do not create a text-only replacement')
    return asset.id
  }

  async receipt(postId) {
    const { post } = await this.graphql(`query SilboReceipt($input: PostInput!) { post(input: $input) { id channelId status externalLink } }`, { input: { id: postId } })
    if (!post || post.id !== postId || post.channelId !== this.channelId) throw new BufferError('Delivery receipt does not match the configured channel')
    return post
  }

  async reconcilePublic() {
    for (const entry of await this.deliveryStore.unsettledPublic()) {
      if (!entry.result?.postId) throw new BufferError('An earlier delivery has an ambiguous reservation; inspect Buffer before retrying')
      const post = await this.receipt(entry.result.postId)
      await this.deliveryStore.confirm(entry, { ...entry.result, deliveryStatus: post.status, externalLink: post.externalLink })
      if (post.status !== 'sent') throw new BufferError('An earlier public post is not confirmed sent; inspect Buffer before continuing')
    }
  }

  async publishMultiPlatform({ targets, pngBuffer, images, filename = 'silbo-schedule.png', altText, scheduledAtIso = null, deliveryKey }) {
    const postType = this.effectivePostType()
    if (postType === 'dry-run') return { dryRun: true, postType, provider: 'buffer', platforms: targets.map(t => t.platform) }
    if (targets.length !== 1 || targets[0].platform !== this.platform || targets[0].integrationId !== this.channelId || !targets[0].content || !altText) {
      throw new BufferError('Exactly one configured Silbo target, caption and image description are required')
    }
    if (scheduledAtIso && (!Number.isFinite(Date.parse(scheduledAtIso)) || Date.parse(scheduledAtIso) <= Date.now())) throw new BufferError('Scheduled publishing time must be in the future')
    const media = images ?? [{ buffer: pngBuffer, altText }]
    if (!media.length || media.length > 4 || media.some(image => !Buffer.isBuffer(image.buffer) || !image.buffer.length || image.buffer.length > 10 * 1024 * 1024 || !image.altText)) throw new BufferError('One to four complete PNG pages with alt text are required')
    await this.assertChannel()
    if (['now', 'schedule'].includes(postType)) await this.reconcilePublic()
    const reservation = this.deliveryStore ? await this.deliveryStore.reserve(deliveryKey, postType) : null
    if (reservation?.existing) return { ...reservation.existing, reconciled: true }
    const assets = []
    for (const [index, image] of media.entries()) {
      const assetId = await this.uploadMedia(image.buffer, index ? filename.replace(/\.png$/i, `-${index + 1}.png`) : filename)
      assets.push({ image: { id: assetId, metadata: { altText: image.altText } } })
    }
    const input = { channelId: this.channelId, text: targets[0].content, schedulingType: 'automatic',
      mode: postType === 'now' ? 'shareNow' : scheduledAtIso ? 'customScheduled' : 'addToQueue',
      saveToDraft: postType === 'draft', needsApproval: false,
      assets,
      ...(scheduledAtIso ? { dueAt: scheduledAtIso } : {}),
    }
    const { createPost } = await this.graphql(`mutation SilboPost($input: CreatePostInput!) {
      createPost(input: $input) { __typename ... on PostActionSuccess { post { id status text } } ... on MutationError { message } }
    }`, { input })
    if (!createPost?.post?.id || (postType === 'draft' && createPost.post.status !== 'draft')) {
      const reason = String(createPost?.message ?? createPost?.__typename ?? 'Unknown result').replaceAll(this.apiKey, '[redacted]').slice(0, 200)
      throw new BufferError(`Buffer did not confirm the requested post state (${reason}); reconcile before retrying`)
    }
    const result = { dryRun: false, postType, provider: 'buffer', postId: createPost.post.id, platforms: [this.platform], costUsd: 0, deliveryStatus: createPost.post.status }
    if (reservation) await this.deliveryStore.confirm(reservation.claim, result)
    if (postType === 'now') {
      for (let attempt = 0; attempt < 6 && this.requests < 12; attempt++) {
        const post = await this.receipt(result.postId)
        result.deliveryStatus = post.status; result.externalLink = post.externalLink
        await this.deliveryStore.confirm(reservation.claim, result)
        if (post.status === 'sent') return result
        if (post.status === 'error' || post.status === 'draft' || post.status === 'needs_approval') break
        await this.wait(2000)
      }
      throw new BufferError('Post accepted but public delivery is not confirmed; recorded for reconciliation, do not repost')
    }
    return result
  }
}
