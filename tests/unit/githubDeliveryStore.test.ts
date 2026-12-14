import { expect, it } from 'vitest'
import { GitHubDeliveryStore } from '../../scripts/media-bot/github-delivery-store.mjs'
import { BufferClient, SILBO_BUFFER_LIMITS } from '../../scripts/media-bot/buffer-client.mjs'

function repository() {
  let state = { schemaVersion: 1, deliveries: [] as Record<string, unknown>[] }, sha = 0, writes = 0
  const fetchImpl = async (_url: string, init: RequestInit) => {
    if (init.method === 'GET') return Response.json({ encoding: 'base64', sha: String(sha), size: 100, content: Buffer.from(JSON.stringify(state)).toString('base64') })
    const body = JSON.parse(String(init.body))
    if (body.sha !== String(sha)) return Response.json({}, { status: 409 })
    expect(body.branch).toBe('silbo-bot-state')
    state = JSON.parse(Buffer.from(body.content, 'base64').toString()); sha++; writes++
    return Response.json({ content: { sha: String(sha) }, commit: { sha: `commit-${sha}` } })
  }
  const store = () => new GitHubDeliveryStore({ platform: 'x', token: 'placeholder', fetchImpl, limits: SILBO_BUFFER_LIMITS, now: () => Date.parse('2026-12-14T13:23:00Z') })
  return { store, state: () => state, writes: () => writes }
}

it('survives a fresh process/cache and reconciles a confirmed delivery without repeating it', async () => {
  const repo = repository(), store = repo.store()
  const { claim } = await store.reserve('roundup:daily:2026-12-14', 'now')
  await store.confirm(claim, { postId: 'post-1', platforms: ['x'], deliveryStatus: 'sent' })
  expect((await repo.store().reserve('roundup:daily:2026-12-14', 'schedule')).existing.postId).toBe('post-1')
  expect(repo.writes()).toBe(2)
  await expect(repo.store().reserve('other-fingerprint', 'now')).rejects.toThrow('quota')
})

it('holds an interrupted reservation and blocks new public writes while it is unresolved', async () => {
  const repo = repository()
  await repo.store().reserve('first', 'now')
  await expect(repo.store().reserve('first', 'now')).rejects.toThrow('unresolved reservation')
  await expect(repo.store().reserve('different', 'now')).rejects.toThrow('reconciliation')
  expect(repo.state().deliveries).toHaveLength(1)
})

it('never uploads again when the same durable draft is retried with no local ledger', async () => {
  const repo = repository(); let creates = 0, uploads = 0
  const fetchImpl = async (url: string, init: RequestInit) => {
    if (url.includes('uploads.')) { uploads++; return Response.json({ id: 'asset', type: 'image', status: 'ready' }) }
    if (String(init.body).includes('SilboChannel')) return Response.json({ data: { channel: { id: 'x', organizationId: 'org', name: 'SilboSports', service: 'twitter' } } })
    creates++; return Response.json({ data: { createPost: { post: { id: 'post', status: 'draft' } } } })
  }
  const opts = { apiKey: 'placeholder', organizationId: 'org', channelId: 'x', publishMode: 'draft', fetchImpl }
  const input = { targets: [{ platform: 'x', integrationId: 'x', content: 'Fixtures' }], pngBuffer: Buffer.from('image'), altText: 'Fixture details', deliveryKey: 'daily:2026-12-14' }
  await new BufferClient({ ...opts, deliveryStore: repo.store() }).publishMultiPlatform(input)
  expect((await new BufferClient({ ...opts, deliveryStore: repo.store() }).publishMultiPlatform(input)).reconciled).toBe(true)
  expect(creates).toBe(1); expect(uploads).toBe(1)
})

it('fails closed when durable state is missing or its commit is unacknowledged', async () => {
  const missing = new GitHubDeliveryStore({ platform: 'x', token: 'placeholder', limits: SILBO_BUFFER_LIMITS, fetchImpl: async () => new Response(null, { status: 404 }) })
  await expect(missing.reserve('first', 'draft')).rejects.toThrow('HTTP 404')
  const unacknowledged = new GitHubDeliveryStore({ platform: 'x', token: 'placeholder', limits: SILBO_BUFFER_LIMITS, fetchImpl: async (_url: string, init: RequestInit) => init.method === 'GET'
    ? Response.json({ sha: 'initial', encoding: 'base64', size: 100, content: Buffer.from('{"schemaVersion":1,"deliveries":[]}').toString('base64') }) : Response.json({}) })
  await expect(unacknowledged.reserve('first', 'draft')).rejects.toThrow('not acknowledged')
})

it('does not create a partial carousel or retry its upload after an interrupted image set', async () => {
  const repo = repository(); let uploads = 0, creates = 0
  const fetchImpl = async (url: string, init: RequestInit) => {
    if (url.includes('uploads.')) { uploads++; return uploads === 1 ? Response.json({ id: 'asset', status: 'ready', type: 'image' }) : new Response(null, { status: 500 }) }
    if (String(init.body).includes('SilboChannel')) return Response.json({ data: { channel: { id: 'x', organizationId: 'org', name: 'SilboSports', service: 'twitter' } } })
    creates++; return Response.json({})
  }
  const options = { apiKey: 'placeholder', organizationId: 'org', channelId: 'x', publishMode: 'draft', fetchImpl }
  const input = { targets: [{ platform: 'x', integrationId: 'x', content: 'Fixtures' }], altText: 'Fixtures', deliveryKey: 'daily', images: [{ buffer: Buffer.from('a'), altText: 'First page' }, { buffer: Buffer.from('b'), altText: 'Second page' }] }
  await expect(new BufferClient({ ...options, deliveryStore: repo.store() }).publishMultiPlatform(input)).rejects.toThrow('HTTP 500')
  await expect(new BufferClient({ ...options, deliveryStore: repo.store() }).publishMultiPlatform(input)).rejects.toThrow('unresolved reservation')
  expect(uploads).toBe(2); expect(creates).toBe(0)
})
