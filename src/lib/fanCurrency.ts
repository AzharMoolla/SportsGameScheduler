export const FAN_CURRENCIES = ['USD','CAD','EUR','GBP','AUD'] as const
export type FanCurrency = typeof FAN_CURRENCIES[number]
export type FanRates = { date: string; rates: Record<string, number> }
export function currencyForRegion(region: string | undefined): FanCurrency {
  if (region === 'CA') return 'CAD'
  if (region === 'GB' || region === 'UK') return 'GBP'
  if (region === 'AU') return 'AUD'
  if (['AT','BE','CY','DE','EE','ES','FI','FR','GR','HR','IE','IT','LT','LU','LV','MT','NL','PT','SI','SK'].includes(region ?? '')) return 'EUR'
  return 'USD'
}
export function fanAmount(usd: number, currency: FanCurrency, rates: FanRates | null) {
  const rate = currency === 'USD' ? 1 : rates?.rates[currency]
  return rate && Number.isFinite(rate) && rate > 0 ? usd * rate : null
}
export function currencyLabel(usd: number, currency: FanCurrency, rates: FanRates | null) {
  if (currency === 'USD') return `US$${usd}`
  const amount = fanAmount(usd, currency, rates)
  return amount === null ? `US$${usd}` : new Intl.NumberFormat('en', { style: 'currency', currency, currencyDisplay: 'symbol', maximumFractionDigits: 2 }).format(amount)
}
