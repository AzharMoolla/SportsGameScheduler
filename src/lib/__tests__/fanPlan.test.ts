import { describe, expect, it } from 'vitest'
import { billingInterval, stripeRedirectAllowed } from '../fanPlan'
import { currencyForRegion, fanAmount } from '../fanCurrency'

describe('Fan checkout boundaries', () => {
  it('defaults to annual and accepts only explicit monthly selection', () => {
    expect(billingInterval(null)).toBe('year')
    expect(billingInterval('year')).toBe('year')
    expect(billingInterval('month')).toBe('month')
    expect(billingInterval('https://attacker.invalid')).toBe('year')
  })
  it('allows only HTTPS Stripe checkout and portal destinations', () => {
    expect(stripeRedirectAllowed('https://checkout.stripe.com/c/pay/cs_live_example')).toBe(true)
    expect(stripeRedirectAllowed('https://billing.stripe.com/p/session/example')).toBe(true)
    for (const value of ['javascript:alert(1)','http://checkout.stripe.com','https://checkout.stripe.com.attacker.invalid','https://attacker.invalid','https://user:pass@checkout.stripe.com',null]) expect(stripeRedirectAllowed(value)).toBe(false)
  })
  it('keeps base USD intact while converting display estimates', () => {
    expect(currencyForRegion('CA')).toBe('CAD')
    expect(currencyForRegion('GB')).toBe('GBP')
    expect(currencyForRegion('FR')).toBe('EUR')
    expect(fanAmount(25,'USD',null)).toBe(25)
    expect(fanAmount(25,'CAD',null)).toBeNull()
    expect(fanAmount(25,'CAD',{date:'2026-10-21',rates:{CAD:1.4057}})).toBeCloseTo(35.1425)
    expect(fanAmount(25,'CAD',{date:'2026-10-21',rates:{CAD:-1}})).toBeNull()
  })
})
