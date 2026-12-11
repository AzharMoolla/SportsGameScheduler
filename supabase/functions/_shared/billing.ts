import Stripe from 'npm:stripe@23.0.0'
import { createClient } from 'npm:@supabase/supabase-js@2.108.1'

export const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false, autoRefreshToken: false } })
export const APP_URL = 'https://silbosports.com'
export const liveMode = Deno.env.get('STRIPE_MODE') !== 'test'
export const prices = {
  month: Deno.env.get('STRIPE_PRICE_MONTHLY') ?? (liveMode ? 'price_1UTO78LPbJwd7wY2hyWIuxBQ' : ''),
  year: Deno.env.get('STRIPE_PRICE_YEARLY') ?? (liveMode ? 'price_1UTO7TLPbJwd7wY25hJvN270' : ''),
}
export const configured = Boolean(Deno.env.get('STRIPE_SECRET_KEY') && Deno.env.get('STRIPE_WEBHOOK_SECRET') && prices.month && prices.year)
export function stripeClient() {
  return new Stripe(Deno.env.get('STRIPE_SECRET_KEY') ?? '', { apiVersion: '2026-09-30.endive', httpClient: Stripe.createFetchHttpClient(), maxNetworkRetries: 1, timeout: 15000 })
}

export { objectId, requireResult } from './billing-service.ts'
import { createBillingService } from './billing-service.ts'
export const { withBillingLock, assertStripeAccount, reconcileCustomer, cancelCustomerBilling } = createBillingService({ admin, liveMode, prices, accountId: Deno.env.get('STRIPE_ACCOUNT_ID') ?? 'acct_1TF84XLPbJwd7wY2' })
