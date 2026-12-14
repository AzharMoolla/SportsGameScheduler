import { expect, it } from 'vitest'
import { spawnSync } from 'node:child_process'
import { BufferClient, BufferError, bufferLedgerFile } from '../../scripts/media-bot/buffer-client.mjs'

const channel = { id: 'silbo-x', name: '@SilboSports', service: 'twitter', organizationId: 'silbo-org', isDisconnected: false, isLocked: false, isQueuePaused: true }
const payload = { targets: [{ platform: 'x', integrationId: 'silbo-x', content: 'Your sports. Fan adds reminders. https://silbosports.com' }], pngBuffer: Buffer.from('test image bytes'), altText: 'Four upcoming games' }
const options = { apiKey: 'test-placeholder', organizationId: 'silbo-org', channelId: 'silbo-x', publishMode: 'draft' }

it('owns platform caption routing and isolates manual Buffer ledgers', () => {
  const client = new BufferClient({ ...options, platform: 'bluesky', channelId: 'silbo-bsky' })
  expect(client.resolveTargets({ x: 'X copy', bluesky: 'Bluesky copy' })).toEqual([{ platform: 'bluesky', integrationId: 'silbo-bsky', content: 'Bluesky copy' }])
  expect(bufferLedgerFile('x')).not.toBe(bufferLedgerFile('bluesky'))
  expect(bufferLedgerFile('x')).not.toBe('.cache/media-bot/ledger.json')
  expect(() => bufferLedgerFile('../../')).toThrow('Unsupported')
})

it('rejects missing account-discovery expiry/output configuration before network access', () => {
  const script = "globalThis.fetch = async () => { throw new Error('Unexpected network access') }; await import('./scripts/media-bot/buffer-account.mjs')"
  for (const [expiry, message] of [['', 'Rotate the Silbo Buffer key'], [new Date(Date.now() + 365 * 86400_000).toISOString(), 'configured GitHub workflow']]) {
    const result = spawnSync(process.execPath, ['--input-type=module', '-e', script], { cwd: process.cwd(), encoding: 'utf8', env: { ...process.env, SILBO_BUFFER_KEY_EXPIRES_AT: expiry, GITHUB_OUTPUT: '' } })
    expect(result.status).toBe(1)
    expect(result.stderr).toContain(message)
    expect(result.stderr).not.toContain('Unexpected network access')
  }
})

it('discovers and verifies only the dedicated Silbo organization and X handle', async () => {
  let count = 0
  const client = new BufferClient({ apiKey: options.apiKey, publishMode: 'draft', fetchImpl: async () => {
    count++
    return Response.json({ data: count === 1 ? { account: { organizations: [{ id: 'silbo-org', name: 'Silbo' }] } }
      : count === 2 ? { channels: [channel] } : { channel } })
  } })
  expect(await client.discoverAccount()).toEqual({ organizationId: 'silbo-org', channelId: 'silbo-x', organizationName: 'Silbo' })
  expect(count).toBe(3)
})

it('uses no credentials or requests in dry-run and blocks unapproved public posting', async () => {
  let requests = 0
  const fetchImpl = async () => { requests++; return Response.json({}) }
  expect((await new BufferClient({ fetchImpl }).publishMultiPlatform(payload)).dryRun).toBe(true)
  await expect(new BufferClient({ ...options, publishMode: 'now', fetchImpl }).publishMultiPlatform(payload)).rejects.toThrow('explicit approval')
  expect(requests).toBe(0)
})

it('refuses another brand or disconnected channel before uploading anything', async () => {
  let requests = 0
  const client = new BufferClient({ ...options, fetchImpl: async () => { requests++; return Response.json({ data: { channel: { ...channel, name: 'DubDubDone' } } }) } })
  await expect(client.publishMultiPlatform(payload)).rejects.toThrow(/@silbosports/i)
  expect(requests).toBe(1)
})

it('uploads a PNG using tus then creates an explicitly unpublished draft with matching alt text', async () => {
  const requests: { url: string; init: RequestInit }[] = []
  const client = new BufferClient({ ...options, fetchImpl: async (url: string, init: RequestInit) => {
    requests.push({ url, init })
    if (requests.length === 1) return Response.json({ data: { channel } })
    if (requests.length === 2) return Response.json({ id: 'asset-1', status: 'ready', type: 'image' }, { status: 201 })
    return Response.json({ data: { createPost: { post: { id: 'draft-1', status: 'draft' } } } })
  } })
  const result = await client.publishMultiPlatform(payload)
  expect(requests[1].url).toBe('https://uploads.buffer.com/uploads')
  expect(requests[1].init.headers).toMatchObject({ 'Tus-Resumable': '1.0.0', 'Upload-Length': String(payload.pngBuffer.length) })
  const input = JSON.parse(String(requests[2].init.body)).variables.input
  expect(input).toMatchObject({ channelId: 'silbo-x', mode: 'addToQueue', schedulingType: 'automatic', saveToDraft: true, needsApproval: false,
    assets: [{ image: { id: 'asset-1', metadata: { altText: payload.altText } } }] })
  expect(result).toMatchObject({ provider: 'buffer', postId: 'draft-1', postType: 'draft' })
})

it('does not retry an ambiguous create response or replace a failed graphic with text only', async () => {
  let creates = 0
  const client = new BufferClient({ ...options, fetchImpl: async (url: string, init: RequestInit) => {
    if (url.includes('uploads.')) return Response.json({ id: 'asset-1', status: 'ready', type: 'image' })
    if (String(init.body).includes('SilboChannel')) return Response.json({ data: { channel } })
    creates++
    throw new Error('network failure with secret test-placeholder')
  } })
  const error = await client.publishMultiPlatform(payload).catch((e: Error) => e)
  expect(error).toBeInstanceOf(BufferError)
  expect(error.retryable).toBe(false)
  expect(error.message).not.toContain('test-placeholder')
  expect(creates).toBe(1)
})

it('rejects a masked credential before making an HTTP request', async () => {
  let requests = 0
  const client = new BufferClient({ ...options, apiKey: 'masked••••credential', fetchImpl: async () => { requests++; return Response.json({}) } })
  await expect(client.discoverAccount()).rejects.toThrow('masked or non-ASCII')
  expect(requests).toBe(0)
})

it('sends every image page in one post and confirms public delivery before success', async () => {
  let uploads = 0, creates = 0, reads = 0
  const confirmations: Record<string, unknown>[] = []
  const client = new BufferClient({ ...options, publishMode: 'now', approvePublicPosting: true, xAutomationReady: true, wait: async () => {},
    deliveryStore: { unsettledPublic: async () => [], reserve: async () => ({ claim: { key: 'public:first' } }), confirm: async (_claim: unknown, result: unknown) => { confirmations.push({ ...result as object }) } },
    fetchImpl: async (url: string, init: RequestInit) => {
      const body = String(init.body)
      if (url.includes('uploads.')) { uploads++; return Response.json({ id: `asset-${uploads}`, status: 'ready', type: 'image' }) }
      if (body.includes('SilboChannel')) return Response.json({ data: { channel: { ...channel, isQueuePaused: false } } })
      if (body.includes('SilboReceipt')) { reads++; return Response.json({ data: { post: { id: 'post', channelId: channel.id, status: reads === 1 ? 'sending' : 'sent', externalLink: 'https://x.com/SilboSports/status/1' } } }) }
      creates++; expect(JSON.parse(body).variables.input.assets).toHaveLength(2)
      return Response.json({ data: { createPost: { post: { id: 'post', status: 'sending' } } } })
    } })
  const result = await client.publishMultiPlatform({ ...payload, deliveryKey: 'first', images: [{ buffer: Buffer.from('a'), altText: 'Page 1' }, { buffer: Buffer.from('b'), altText: 'Page 2' }] })
  expect(result.deliveryStatus).toBe('sent')
  expect(uploads).toBe(2); expect(creates).toBe(1)
  expect(confirmations.at(-1)).toMatchObject({ deliveryStatus: 'sent' })
})

it('blocks X live publishing until its automation label is ready and validates all pages before HTTP', async () => {
  let requests = 0
  const fetchImpl = async () => { requests++; return Response.json({}) }
  expect(() => new BufferClient({ ...options, publishMode: 'now', approvePublicPosting: true, xAutomationReady: false, deliveryStore: {}, fetchImpl }).effectivePostType()).toThrow('automation label')
  await expect(new BufferClient({ ...options, fetchImpl }).publishMultiPlatform({ ...payload, images: [{ buffer: Buffer.from('a'), altText: 'Page 1' }, { buffer: null, altText: 'Page 2' }] })).rejects.toThrow('complete PNG pages')
  expect(requests).toBe(0)
})

it('discovers Bluesky without selecting the X channel or another Bluesky brand', async () => {
  const bluesky = { ...channel, id: 'silbo-bsky', service: 'bluesky', name: 'silbosports.bsky.social' }
  let count = 0
  const client = new BufferClient({ apiKey: options.apiKey, platform: 'bluesky', publishMode: 'draft', fetchImpl: async () => {
    count++
    return Response.json({ data: count === 1 ? { account: { organizations: [{ id: 'silbo-org', name: 'Silbo' }] } }
      : count === 2 ? { channels: [channel, { ...bluesky, name: 'another.bsky.social' }, bluesky] } : { channel: bluesky } })
  } })
  expect((await client.discoverAccount()).channelId).toBe('silbo-bsky')
  expect(count).toBe(3)
})

it('creates a Bluesky draft independently and refuses mixed destination batches', async () => {
  const bluesky = { ...channel, id: 'silbo-bsky', service: 'bluesky', name: 'silbosports.bsky.social' }
  const requests: RequestInit[] = []
  const client = new BufferClient({ ...options, platform: 'bluesky', channelId: bluesky.id, fetchImpl: async (url: string, init: RequestInit) => {
    requests.push(init)
    if (url.includes('uploads.')) return Response.json({ id: 'asset-bsky', status: 'ready', type: 'image' })
    if (String(init.body).includes('SilboChannel')) return Response.json({ data: { channel: bluesky } })
    return Response.json({ data: { createPost: { post: { id: 'draft-bsky', status: 'draft' } } } })
  } })
  const target = { platform: 'bluesky', integrationId: bluesky.id, content: 'Bluesky caption' }
  await expect(client.publishMultiPlatform({ ...payload, targets: [target, ...payload.targets] })).rejects.toThrow('Exactly one')
  expect(requests).toHaveLength(0)
  expect(await client.publishMultiPlatform({ ...payload, targets: [target] })).toMatchObject({ postId: 'draft-bsky', platforms: ['bluesky'] })
  expect(JSON.parse(String(requests[2].body)).variables.input).toMatchObject({ channelId: bluesky.id, text: 'Bluesky caption', saveToDraft: true })
})
