export type BillingInterval = 'year' | 'month'

export const FAN_PLAN = {
  currency: 'USD',
  monthly: 5,
  yearly: 25,
  yearlySaving: 35,
  yearlySavingPercent: 58,
} as const

export const FAN_FEATURES = [
  { title: 'Reminders before kickoff', body: 'Email and opt-in push alerts for the teams and events you follow.' },
  { title: 'A heads-up when plans change', body: 'Choose alerts for time changes, cancellations and other supported fixture updates.' },
  { title: 'A calendar that stays in sync', body: 'Subscribe to your schedule in Google Calendar, Apple Calendar or Outlook.' },
] as const

export function billingInterval(value: string | null): BillingInterval {
  return value === 'month' ? 'month' : 'year'
}

export function stripeRedirectAllowed(value: unknown): value is string {
  if (typeof value !== 'string') return false
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && ['checkout.stripe.com','billing.stripe.com'].includes(url.hostname) && !url.username && !url.password
  } catch { return false }
}
