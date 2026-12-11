import { describe, expect, it, vi } from 'vitest'
import { createBillingHandler, type BillingHandlerRuntime } from '../../supabase/functions/_shared/billing-handler'

function setup({ signedIn = true, enabled = false } = {}) {
  const stripeClient = vi.fn(() => { throw new Error('Stripe must not be called for a rejected request') })
  const runtime = { admin: { auth: { getUser: async () => ({ data: { user: signedIn ? { id: 'qa-user' } : null }, error: null }) } }, APP_URL: 'https://silbosports.com', configured: true, liveMode: true,
    prices: { month: 'price-month', year: 'price-year' }, stripeClient, getCheckoutEnabled: async () => enabled } as unknown as BillingHandlerRuntime
  return { handler: createBillingHandler(runtime), stripeClient }
}

describe('billing request boundary', () => {
  it('reports the closed purchase gate without reaching Stripe', async () => {
    const { handler, stripeClient } = setup()
    expect(await (await handler(new Request('https://example.invalid', { method: 'GET' }))).json()).toEqual({ checkoutEnabled: false })
    expect(stripeClient).not.toHaveBeenCalled()
  })
  it.each([
    [{ signedIn: false }, { action: 'checkout', interval: 'year' }, 401],
    [{}, { action: 'checkout', interval: 'year' }, 503],
    [{ enabled: true }, { action: 'checkout', interval: 'daily' }, 400],
    [{ enabled: true }, { action: 'refund' }, 400],
  ])('rejects unauthorized, closed or malformed actions before provider mutation', async (options, body, status) => {
    const { handler, stripeClient } = setup(options)
    const response = await handler(new Request('https://example.invalid', { method: 'POST', body: JSON.stringify(body) }))
    expect(response.status).toBe(status)
    expect(stripeClient).not.toHaveBeenCalled()
  })
  it('rejects another origin and oversized bodies', async () => {
    const { handler, stripeClient } = setup({ enabled: true })
    expect((await handler(new Request('https://example.invalid', { method: 'POST', headers: { origin: 'https://evil.invalid' }, body: '{}' }))).status).toBe(403)
    expect((await handler(new Request('https://example.invalid', { method: 'POST', body: 'x'.repeat(1001) }))).status).toBe(413)
    expect(stripeClient).not.toHaveBeenCalled()
  })
})

