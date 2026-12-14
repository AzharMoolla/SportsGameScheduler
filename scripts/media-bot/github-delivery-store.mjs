import { randomUUID } from 'node:crypto'

const REPO = 'AzharMoolla/SportsGameScheduler'
export const DELIVERY_BRANCH = 'silbo-bot-state'

// Durable write-ahead reservations. An uncertain Buffer write stays reserved for review.
// This branch stores only public-post IDs/timestamps/fingerprints, never credentials or fan data.
export class GitHubDeliveryStore {
  constructor({ platform, token = process.env.GITHUB_TOKEN ?? '', fetchImpl = fetch, now = () => Date.now(), limits } = {}) {
    if (!['x', 'bluesky'].includes(platform)) throw new Error('Invalid delivery destination')
    Object.assign(this, { platform, token, fetchImpl, now, limits })
    this.path = `.silbo-state/${platform}.json`
    this.requests = 0
  }

  async request(method, body) {
    if (!this.token) throw new Error('The ephemeral GitHub publishing token is missing')
    if (++this.requests > 24) throw new Error('Delivery-state request budget reached')
    let response
    try {
      response = await this.fetchImpl(`https://api.github.com/repos/${REPO}/contents/${this.path}${method === 'GET' ? `?ref=${DELIVERY_BRANCH}` : ''}`, {
        method, redirect: 'error', signal: AbortSignal.timeout(20_000),
        headers: { Authorization: `Bearer ${this.token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2026-03-10', 'Content-Type': 'application/json' },
        ...(body ? { body: JSON.stringify(body) } : {}),
      })
    } catch { throw new Error('Delivery-state response interrupted; reconcile before retrying') }
    if (response.status === 409) return { conflict: true }
    if (!response.ok) throw new Error(`Delivery-state HTTP ${response.status}; no Buffer write authorized`)
    return response.json()
  }

  async read() {
    const file = await this.request('GET')
    if (!file.sha || file.encoding !== 'base64' || file.size > 1_000_000 || typeof file.content !== 'string') throw new Error('Invalid delivery-state file')
    const state = JSON.parse(Buffer.from(file.content, 'base64').toString('utf8'))
    if (state.schemaVersion !== 1 || !Array.isArray(state.deliveries) || state.deliveries.length > 2000 || state.deliveries.some(row =>
      typeof row.key !== 'string' || !['draft', 'public'].includes(row.scope) || !['reserved', 'confirmed'].includes(row.status) || !Number.isFinite(Date.parse(row.claimedAt)))) {
      throw new Error('Invalid delivery ledger; review it before publishing')
    }
    return { state, sha: file.sha }
  }

  async write(state, sha) {
    const result = await this.request('PUT', { branch: DELIVERY_BRANCH, sha,
      message: `Record Silbo ${this.platform} delivery state [skip ci]`, content: Buffer.from(JSON.stringify(state, null, 2) + '\n').toString('base64') })
    if (result.conflict) return false
    if (!result.content?.sha || !result.commit?.sha) throw new Error('Delivery-state commit was not acknowledged; no Buffer write authorized')
    return true
  }

  async reserve(fingerprint, mode) {
    if (!/^[a-zA-Z0-9:_-]{1,160}$/.test(fingerprint ?? '')) throw new Error('A stable delivery fingerprint is required')
    const scope = mode === 'draft' ? 'draft' : 'public', key = `${scope}:${fingerprint}`
    for (let attempt = 0; attempt < 3; attempt++) {
      const { state, sha } = await this.read()
      const prior = state.deliveries.find(row => row.key === key)
      if (prior?.status === 'confirmed') {
        if (!prior.result?.postId) throw new Error('Confirmed delivery has no remote ID; review required')
        return { existing: prior.result }
      }
      if (prior) throw new Error('This delivery has an unresolved reservation; inspect Buffer before retrying')
      const now = this.now(), recent = state.deliveries.filter(row => row.scope === scope)
      if (scope === 'public' && recent.some(row => row.status !== 'confirmed' || row.result?.deliveryStatus !== 'sent')) throw new Error('A prior public delivery needs reconciliation before new posts')
      const inHour = recent.filter(row => Date.parse(row.claimedAt) > now - 3600_000)
      const inDay = recent.filter(row => Date.parse(row.claimedAt) > now - 86400_000)
      const latest = Math.max(0, ...recent.map(row => Date.parse(row.claimedAt)))
      const month = new Date(now).toISOString().slice(0, 7)
      if (inHour.length >= this.limits.maxPostsPerHour || inDay.length >= this.limits.maxPostsPerDay ||
        latest && now - latest < this.limits.minMinutesBetweenPosts * 60_000 || this.platform === 'x' && recent.filter(row => row.claimedAt.startsWith(month)).length >= this.limits.monthlyXPostCap) {
        throw new Error('Durable delivery quota reached; wait for the next permitted window')
      }
      const claim = { key, scope, status: 'reserved', nonce: randomUUID(), claimedAt: new Date(now).toISOString() }
      if (await this.write({ schemaVersion: 1, deliveries: [...state.deliveries.filter(row => Date.parse(row.claimedAt) >= now - 180 * 86400_000), claim] }, sha)) return { claim }
    }
    throw new Error('Concurrent delivery-state updates; retry after reviewing the active job')
  }

  async unsettledPublic() {
    const { state } = await this.read()
    const pending = state.deliveries.filter(row => row.scope === 'public' && (row.status !== 'confirmed' || row.result?.deliveryStatus !== 'sent'))
    if (pending.length > 4) throw new Error('Multiple unresolved deliveries require review')
    return pending
  }

  async confirm(claim, result) {
    if (!claim || !result?.postId || result.platforms?.[0] !== this.platform) throw new Error('Invalid delivery confirmation')
    for (let attempt = 0; attempt < 3; attempt++) {
      const { state, sha } = await this.read()
      const entry = state.deliveries.find(row => row.key === claim.key)
      if (!entry || entry.nonce !== claim.nonce) throw new Error('Delivery reservation changed; review required')
      entry.status = 'confirmed'; entry.result = result; entry.confirmedAt = new Date(this.now()).toISOString()
      if (await this.write(state, sha)) return
    }
    throw new Error('Post created but confirmation could not be recorded; reservation held for review')
  }
}
