import { expect, it } from 'vitest'
import { BufferClient, BufferError } from '../../scripts/media-bot/buffer-client.mjs'

const channel = { id: 'silbo-x', name: '@SilboSports', service: 'twitter', organizationId: 'silbo-org', isDisconnected: false, isLocked: false, isQueuePaused: true }
const payload = { targets: [{ platform: 'x', integrationId: 'silbo-x', content: 'Your sports. Fan adds reminders. https://silbosports.com' }], pngBuffer: Buffer.from('test image bytes'), altText: 'Four upcoming games' }
const options = { apiKey: 'test-placeholder', organizationId: 'silbo-org', channelId: 'silbo-x', publishMode: 'draft' }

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
  await expect(client.publishMultiPlatform(payload)).rejects.toThrow('@SilboSports')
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
