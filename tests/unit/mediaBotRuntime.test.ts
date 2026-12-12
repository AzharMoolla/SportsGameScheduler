import { describe, it, expect } from 'vitest'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { BotLedger } from '../../scripts/media-bot/detector.mjs'
import { PostizClient } from '../../scripts/media-bot/postiz-client.mjs'
import { fetchRecentAnnouncementItems } from '../../scripts/media-bot/cli.mjs'

describe('unattended media publishing boundaries', () => {
  it('creates a Postiz X draft with the documented required settings', async () => {
    let payload: { type: string; tags: unknown[]; posts: { settings: { __type: string; who_can_reply_post: string } }[] } | undefined
    const client = new PostizClient({ baseUrl: 'https://postiz.test', apiKey: 'placeholder', publishMode: 'draft', fetchImpl: async (_url: string, init: RequestInit) => {
      payload = JSON.parse(String(init.body))
      return Response.json([{ postId: 'draft-1' }])
    } })
    const result = await client.publishMultiPlatform({ targets: [{ platform: 'x', integrationId: 'x-test', content: 'Schedule' }], pngBuffer: null })
    expect(payload?.type).toBe('draft')
    expect(payload?.tags).toEqual([])
    expect(payload?.posts[0].settings).toMatchObject({ __type: 'x', who_can_reply_post: 'everyone' })
    expect(result.postId).toBe('draft-1')
  })
  it('fails closed on an invalid mode before making a network request', async () => {
    let requests = 0
    const client = new PostizClient({ publishMode: 'NOW', fetchImpl: async () => { requests++; return new Response() } })
    await expect(client.publishMultiPlatform({ targets: [], pngBuffer: null })).rejects.toThrow('Invalid publishing mode')
    expect(requests).toBe(0)
  })

  it('refuses to reset a damaged deduplication ledger', () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'silbo-ledger-'))
    try {
      const file = path.join(dir, 'ledger.json')
      writeFileSync(file, '{broken')
      expect(() => new BotLedger(file)).toThrow('restore it before publishing')
    } finally { rmSync(dir, { recursive: true, force: true }) }
  })

  it('retains exhausted retries so recent changes cannot requeue them indefinitely', () => {
    const ledger = new BotLedger(null, { maxRetries: 1 })
    const candidate = { fingerprint: 'test', event: { id: 'test' } }
    ledger.enqueueRetry(candidate, 'rate limited', new Date('2026-01-01'))
    expect(ledger.enqueueRetry(candidate, 'rate limited').queued).toBe(false)
    expect(ledger.state.retryQueue[0].exhausted).toBe(true)
    expect(ledger.dueRetries(new Date('2027-01-01'))).toEqual([])
  })

  it('surfaces database failures and never invents an announcement when the log is empty', async () => {
    const client = (failed: boolean) => ({
      from(table: string) {
        const query = {
          select() { return query }, eq() { return query }, gte() { return query }, order() { return query },
          async limit() { return { data: [], error: failed && table === 'event_change_log' ? { message: 'permission denied' } : null } },
        }
        return query
      },
    })
    await expect(fetchRecentAnnouncementItems(client(true), 24)).rejects.toThrow('change log select failed')
    expect(await fetchRecentAnnouncementItems(client(false), 24)).toEqual([])
  })
})
