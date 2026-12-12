// Shared self-hosted Postiz REST API client with strict safety rails:
// 1. Public publishing (`now` | `schedule`) is REFUSED unless `approvePublicPosting === true`
//    (or env `SILBO_BOT_APPROVE_PUBLIC_POSTING=true`), defaulting safely to `dry-run` or `draft`.
// 2. Caller supplies the persistent rate/budget ledger. Provider invoices require account caps too.
// 3. Never logs or prints API keys, headers, or bearer credentials.

export class PostizError extends Error {
  constructor(message, { status = 0, retryable = false, retryAfterSeconds = null } = {}) {
    super(message)
    this.name = 'PostizError'
    this.status = status
    this.retryable = retryable
    this.retryAfterSeconds = retryAfterSeconds
  }
}

const PLATFORM_SETTINGS_TYPE = {
  x: 'x',
  twitter: 'x',
  bluesky: 'bluesky',
  threads: 'threads',
  instagram: 'instagram',
  linkedin: 'linkedin',
  facebook: 'facebook',
  reddit: 'reddit',
}

export class PostizClient {
  constructor({
    baseUrl = process.env.POSTIZ_BASE_URL ?? '',
    apiKey = process.env.POSTIZ_API_KEY ?? '',
    publishMode = process.env.SILBO_BOT_PUBLISH_MODE ?? 'dry-run',
    approvePublicPosting = process.env.SILBO_BOT_APPROVE_PUBLIC_POSTING === 'true',
    timeoutMs = 15_000,
    fetchImpl = globalThis.fetch,
  } = {}) {
    this.baseUrl = String(baseUrl).replace(/\/+$/, '')
    this.apiKey = String(apiKey).trim()
    this.publishMode = publishMode // 'dry-run' | 'draft' | 'schedule' | 'now'
    this.approvePublicPosting = Boolean(approvePublicPosting)
    this.timeoutMs = timeoutMs
    this.fetchImpl = fetchImpl
  }

  isConfigured() {
    return Boolean(this.baseUrl && this.apiKey)
  }

  effectivePostType() {
    if (!['dry-run', 'draft', 'schedule', 'now'].includes(this.publishMode)) {
      throw new PostizError('Invalid publishing mode.', { status: 400 })
    }
    if (this.publishMode === 'dry-run') return 'dry-run'
    if ((this.publishMode === 'now' || this.publishMode === 'schedule') && !this.approvePublicPosting) {
      throw new PostizError(
        `Public posting mode "${this.publishMode}" blocked: SILBO_BOT_APPROVE_PUBLIC_POSTING=true is required before public publishing.`,
        { status: 403, retryable: false },
      )
    }
    return this.publishMode
  }

  async _request(endpoint, init = {}) {
    if (!this.isConfigured()) {
      throw new PostizError('Postiz client is not configured (missing POSTIZ_BASE_URL or POSTIZ_API_KEY).', {
        status: 0,
        retryable: false,
      })
    }
    const url = `${this.baseUrl}${endpoint}`
    let response
    try {
      response = await this.fetchImpl(url, {
        ...init,
        signal: AbortSignal.timeout(this.timeoutMs),
        headers: {
          Authorization: this.apiKey,
          ...(init.headers ?? {}),
        },
      })
    } catch (err) {
      throw new PostizError(`Postiz network failure on ${endpoint}: ${err instanceof Error ? err.message : 'timeout'}`, {
        status: 0,
        retryable: endpoint !== '/public/v1/posts',
      })
    }

    if (!response.ok) {
      const retryAfterRaw = response.headers?.get?.('retry-after')
      const retryAfterSeconds = retryAfterRaw && /^\d+$/.test(retryAfterRaw) ? Number(retryAfterRaw) : null
      const retryable = response.status === 429 || (endpoint !== '/public/v1/posts' && response.status >= 500)
      throw new PostizError(`Postiz HTTP ${response.status} on ${endpoint}`, {
        status: response.status,
        retryable,
        retryAfterSeconds,
      })
    }

    return response.json()
  }

  async listIntegrations() {
    return this._request('/public/v1/integrations', { method: 'GET' })
  }

  async uploadMedia(pngBuffer, filename = 'silbo-schedule.png') {
    const form = new FormData()
    const blob = new Blob([pngBuffer], { type: 'image/png' })
    form.append('file', blob, filename)
    const uploaded = await this._request('/public/v1/upload', {
      method: 'POST',
      body: form,
    })
    return {
      id: uploaded.id,
      path: uploaded.path,
    }
  }

  /**
   * Publishes or queues a multi-platform announcement via Postiz.
   * `targets` is an array of `{ platform: 'x' | 'bluesky' | ..., integrationId: string, content: string }`.
   */
  async publishMultiPlatform({
    targets,
    pngBuffer,
    filename = 'silbo-card.png',
    altText = 'Silbo Sports schedule graphic',
    scheduledAtIso = null,
    tags = [],
  }) {
    const postType = this.effectivePostType()
    if (postType === 'dry-run') {
      return {
        dryRun: true,
        postType: 'dry-run',
        postId: `dryrun-${Date.now()}`,
        platforms: targets.map((t) => t.platform),
      }
    }

    if (!Array.isArray(targets) || targets.length === 0) {
      throw new PostizError('At least one Postiz channel integration target is required.', { retryable: false })
    }

    const media = pngBuffer ? await this.uploadMedia(pngBuffer, filename) : null
    const dateIso = scheduledAtIso ?? new Date(Date.now() + 2 * 60_000).toISOString()

    const payload = {
      type: postType, // 'draft' | 'schedule' | 'now'
      date: dateIso,
      shortLink: false,
      tags,
      posts: targets.map((target) => ({
        integration: { id: target.integrationId },
        value: [
          {
            content: target.content,
            image: media
              ? [
                  {
                    id: media.id,
                    path: media.path,
                    alt: altText,
                  },
                ]
              : [],
          },
        ],
        settings: {
          __type: PLATFORM_SETTINGS_TYPE[target.platform] ?? target.platform,
          ...(['x', 'twitter'].includes(target.platform) ? { who_can_reply_post: 'everyone', made_with_ai: false, paid_partnership: false } : {}),
          ...(target.platform === 'instagram' ? { post_type: 'post' } : {}),
        },
      })),
    }

    const res = await this._request('/public/v1/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })

    const postId = Array.isArray(res) ? res[0]?.postId ?? res[0]?.id ?? null : res?.postId ?? res?.id ?? null
    if (!postId) throw new PostizError('Postiz returned no post ID; reconcile the request before retrying.', { retryable: false })
    return {
      dryRun: false,
      postType,
      postId,
      platforms: targets.map((t) => t.platform),
      rawCount: Array.isArray(res) ? res.length : 1,
    }
  }
}
