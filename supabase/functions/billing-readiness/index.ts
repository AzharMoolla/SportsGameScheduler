// Administrator-only, read-only verification of the deployed billing credentials.
import { authorizeMaintenance } from '../_shared/maintenance-auth.ts'
import { configured, liveMode, prices, stripeClient } from '../_shared/billing.ts'

Deno.serve(async request => {
  let secretKey: string | undefined
  try { const value = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default; if (typeof value === 'string' && value.startsWith('sb_secret_')) secretKey = value } catch { /* Legacy service-role authentication remains available. */ }
  const rejected = await authorizeMaintenance(request, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'), secretKey)
  if (rejected) return rejected
  if (!configured) return Response.json({ ready: false, reason: 'Server billing configuration incomplete' }, { status: 503 })
  try {
    const stripe = stripeClient()
    const account = await stripe.accounts.retrieve(null)
    const [month, year, portal] = await Promise.all([
      stripe.prices.retrieve(prices.month), stripe.prices.retrieve(prices.year),
      stripe.billingPortal.configurations.list({ active: true, is_default: true, limit: 1 }),
    ])
    // Exercise the read scopes reconciliation actually uses, without returning
    // customer/payment objects or making any payment mutation.
    await Promise.all([
      stripe.subscriptions.list({ limit: 1 }), stripe.invoices.list({ limit: 1 }),
      stripe.invoicePayments.list({ limit: 1 }), stripe.paymentIntents.list({ limit: 1 }),
      stripe.charges.list({ limit: 1 }), stripe.disputes.list({ limit: 1 }),
      stripe.customers.list({ limit: 1 }), stripe.checkout.sessions.list({ limit: 1 }),
    ])
    const accountMatches = account.id === (Deno.env.get('STRIPE_ACCOUNT_ID') ?? 'acct_1TF84XLPbJwd7wY2')
    const pricesValid = [month, year].every((price, i) => price.active && price.livemode === liveMode && price.currency === 'usd'
      && price.unit_amount === [500, 2500][i] && price.recurring?.interval === ['month','year'][i] && price.recurring?.interval_count === 1)
    return Response.json({ ready: accountMatches && pricesValid && !!account.charges_enabled && portal.data.length === 1,
      accountMatches, chargesEnabled: !!account.charges_enabled, pricesValid, portalActive: portal.data.length === 1, reconciliationReadScopes: true, liveMode })
  } catch (error) {
    return Response.json({ ready: false, reason: 'Stripe readiness request failed', type: error instanceof Error ? error.name : 'Unknown' }, { status: 503 })
  }
})
