import { useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, BellRing, CalendarSync, Check, Clock3 } from 'lucide-react'
import { useAppState } from '../app/state-context'
import { Button, LinkButton } from '../components/ui'
import { SilboBrandMark } from '../components/SilboMark'
import { billingInterval, FAN_FEATURES, stripeRedirectAllowed } from '../lib/fanPlan'
import { getSupabaseClient } from '../lib/supabase'
import { useDocumentMeta } from '../lib/seo'
import { useFanAccess } from '../lib/useFanAccess'
import { currencyForRegion, currencyLabel, fanAmount, FAN_CURRENCIES, type FanCurrency, type FanRates } from '../lib/fanCurrency'

export function PricingPage() {
  const [params, setParams] = useSearchParams()
  const [interval, setInterval] = useState(() => billingInterval(params.get('interval')))
  function chooseInterval(next: 'year' | 'month') { setInterval(next); setParams({ interval: next }, { replace: true }) }
  const yearly = interval === 'year'
  const { auth, prefs } = useAppState()
  const [currency, setCurrency] = useState<FanCurrency>(() => {
    const saved = localStorage.getItem('silbo.displayCurrency')
    return FAN_CURRENCIES.includes(saved as FanCurrency) ? saved as FanCurrency : currencyForRegion(prefs.regionCode)
  })
  const [rates, setRates] = useState<FanRates | null>(null)
  const access = useFanAccess()
  const [billingStatus, setBillingStatus] = useState<{ userId?: string; enabled: boolean; checked: boolean }>({ enabled: false, checked: false })
  const available = billingStatus.userId === auth.user?.id && billingStatus.enabled
  const checked = billingStatus.userId === auth.user?.id && billingStatus.checked
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [email, setEmail] = useState('')
  const [signIn, setSignIn] = useState(false)
  useDocumentMeta({ title: 'Silbo Fan — plans for every sports fan', description: 'Choose Silbo Fan for US$5/month or US$25/year. Managed reminders and live calendar sync, with free schedules for everyone.', canonicalPath: '/pricing' })

  useEffect(() => {
    let cancelled = false
    async function checkAvailability() {
      const client = await getSupabaseClient()
      const session = client ? (await client.auth.getSession()).data.session : null
      return fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/billing`, {
        signal: AbortSignal.timeout(10000),
        headers: session ? { Authorization: `Bearer ${session.access_token}` } : undefined,
      })
    }
    checkAvailability()
      .then(r => r.ok ? r.json() : null).then(data => { if (!cancelled) setBillingStatus({ userId: auth.user?.id, enabled: data?.checkoutEnabled === true, checked: true }) })
      .catch(() => { if (!cancelled) setBillingStatus({ userId: auth.user?.id, enabled: false, checked: true }) })
    return () => { cancelled = true }
  }, [auth.user?.id])

  useEffect(() => {
    let cancelled = false
    fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/billing-rates`, { signal: AbortSignal.timeout(10000) }).then(r => r.ok ? r.json() : null).then(data => { if (!cancelled && data?.date && data?.rates) setRates(data) }).catch(() => {})
    return () => { cancelled = true }
  }, [])
  useEffect(() => {
    if (localStorage.getItem('silbo.displayCurrency')) return
    let cancelled = false
    fetch('/api/display-country', { signal: AbortSignal.timeout(10000), cache: 'no-store' })
      .then(r => r.ok ? r.json() : null).then(data => {
        if (!cancelled && !localStorage.getItem('silbo.displayCurrency') && typeof data?.country === 'string') setCurrency(currencyForRegion(data.country))
      }).catch(() => {})
    return () => { cancelled = true }
  }, [])
  const estimate = fanAmount(yearly ? 25 : 5, currency, rates)
  const shownCurrency = estimate === null ? 'USD' : currency

  async function checkout(portal = false) {
    if (!auth.user) { setSignIn(true); setMessage('Sign in to keep your Fan plan with your schedule.'); return }
    setBusy(true); setMessage('')
    try {
      const client = await getSupabaseClient()
      if (!client) throw new Error('Account services are temporarily unavailable.')
      const { data, error } = await client.functions.invoke('billing', { body: { action: portal ? 'portal' : 'checkout', interval } })
      if (error || !stripeRedirectAllowed(data?.url)) throw new Error('Checkout is temporarily unavailable. You have not been charged here. Please try again later.')
      window.location.assign(data.url)
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not open checkout.'); setBusy(false) }
  }

  async function sendLink(event: FormEvent) {
    event.preventDefault(); setBusy(true); setMessage('')
    try { await auth.signInWithMagicLink(email.trim()); setMessage('Check your inbox for your sign-in link. Return here to choose your plan.') }
    catch { setMessage('Could not send your sign-in link. Please try again.') }
    finally { setBusy(false) }
  }

  return <div className="fan-store mx-auto max-w-6xl">
    <header className="fan-intro">
      <p className="board-label text-primary">Built in Canada. For fans everywhere.</p>
      <h1>Be there for<br />the next <span className="text-primary">big moment.</span></h1>
      <p className="mt-5 max-w-xl text-base leading-relaxed text-ink/75">Your teams are worth keeping up with. Get reminders before they play, a heads-up when plans change, and a calendar that keeps pace.</p>
    </header>

    <section className="fan-offer" aria-labelledby="fan-plan-heading">
      <div className="fan-offer-story">
        <div className="flex items-center justify-between gap-4"><span className="board-label text-primary">Your season ticket to a better schedule</span><SilboBrandMark size={48} color="var(--mp-primary)" /></div>
        <h2 id="fan-plan-heading" className="mt-8 font-display text-4xl text-ink sm:text-5xl">Silbo Fan</h2>
        <p className="mt-3 max-w-sm text-muted">Less checking. More watching.</p>
        <div className="mt-8 space-y-6">{FAN_FEATURES.map((feature, i) => { const Icon = [BellRing, Clock3, CalendarSync][i]; return <div className="flex gap-4" key={feature.title}><Icon className="mt-1 shrink-0 text-primary" size={21} aria-hidden="true" /><div><h3 className="font-bold text-ink">{feature.title}</h3><p className="mt-1 max-w-sm text-sm leading-relaxed text-muted">{feature.body}</p></div></div> })}</div>
        <p className="mt-8 border-t border-primary/20 pt-4 text-xs leading-relaxed text-muted">Coverage varies by sport and competition. <Link to="/explore" className="underline">Check your teams and upcoming games</Link> before subscribing; reminders cannot cover missing fixtures. Push needs a supported device and your permission. Calendar refresh and reminder support depend on your calendar app.</p>
      </div>
      <div className="fan-offer-price">
        <label className="mb-5 flex items-center justify-between gap-3 text-sm text-muted">Display currency<select aria-label="Display currency" value={currency} onChange={e => { const next = e.target.value as FanCurrency; setCurrency(next); localStorage.setItem('silbo.displayCurrency', next) }} className="rounded-lg border border-primary/30 bg-surface px-3 py-2 text-ink">{FAN_CURRENCIES.map(code => <option key={code} value={code}>{code}</option>)}</select></label>
        <fieldset className="fan-period"><legend className="sr-only">Billing frequency</legend>
          <label className={yearly ? 'selected' : ''}><input type="radio" name="billing-period" value="year" checked={yearly} onChange={() => chooseInterval('year')} /><span>Yearly</span><span className="fan-saving-tag">Save {currencyLabel(35, shownCurrency, rates)}</span></label>
          <label className={!yearly ? 'selected' : ''}><input type="radio" name="billing-period" value="month" checked={!yearly} onChange={() => chooseInterval('month')} /><span>Monthly</span></label>
        </fieldset>
        <div className="fan-price-display" aria-live="polite" aria-atomic="true">
          <p className="board-label text-muted">{yearly ? 'One year. Every season.' : 'One month at a time.'}</p>
          <p className="fan-amount"><span className="fan-currency">{shownCurrency === 'USD' ? 'US$' : `≈ ${shownCurrency}`}</span>{estimate === null ? yearly ? '25' : '5' : estimate.toLocaleString('en', { minimumFractionDigits: shownCurrency === 'USD' ? 0 : 2, maximumFractionDigits: shownCurrency === 'USD' ? 0 : 2 })}<span className="fan-price-period">/{yearly ? 'year' : 'month'}</span></p>
          <p className="min-h-12 text-sm leading-relaxed text-muted">{yearly ? <>About US$2.08/month, billed as US$25 yearly. Save US$35 compared with 12 monthly payments (US$60).</> : <>US$5 billed monthly. Choose yearly to pay US$25 instead of US$60 over 12 months.</>}</p>
        </div>
        {currency !== 'USD' && <p className="mb-5 text-xs leading-relaxed text-muted">{estimate === null ? 'Local currency estimates are temporarily unavailable. Base USD pricing is shown.' : `Estimated using Bank of Canada rates from ${rates?.date}. Base price: US$${yearly ? '25/year' : '5/month'}. Checkout confirms available payment currencies and the final total; bank or conversion fees may differ.`}</p>}
        <ul className="mb-6 space-y-3 text-sm text-ink/80"><li className="flex items-center gap-2"><Check size={16} className="text-primary" aria-hidden="true" /> Same Fan benefits on either plan</li><li className="flex items-center gap-2"><Check size={16} className="text-primary" aria-hidden="true" /> Cancel renewal from your account</li><li className="flex items-center gap-2"><Check size={16} className="text-primary" aria-hidden="true" /> Secure checkout with Stripe</li></ul>
        {params.get('checkout') === 'success' && !access.allowed && <p className="mb-4 text-sm text-ink/75" role="status">Confirming your payment. Fan access appears after payment is verified. <Link to="/account" className="underline">Check your account</Link>.</p>}
        {params.get('checkout') === 'cancelled' && <p className="mb-4 text-sm text-ink/75">Checkout was cancelled. Choose a plan whenever you’re ready.</p>}
        <Button className="w-full" disabled={busy || !checked || (!available && !access.allowed)} onClick={() => void checkout(access.allowed)}>{busy ? 'Opening…' : access.allowed ? 'Manage your subscription' : !checked ? 'Checking availability…' : !available ? 'Subscriptions open soon' : `Get Fan ${yearly ? 'yearly' : 'monthly'}`}<ArrowRight size={16} aria-hidden="true" /></Button>
        <p className="mt-3 text-xs leading-relaxed text-muted">Prices in USD. Applicable taxes are shown at checkout. Renews at US${yearly ? '25/year' : '5/month'} until cancelled. Cancellation stops future renewals; paid access continues to the end of your billing period.</p>
        {signIn && !auth.user && <form onSubmit={sendLink} className="mt-5 border-t border-primary/20 pt-4"><label htmlFor="fan-email" className="mb-2 block text-sm font-semibold">Sign in with your email</label><input id="fan-email" type="email" autoComplete="email" enterKeyHint="send" required value={email} onChange={e => setEmail(e.target.value)} className="w-full rounded-lg border border-primary/30 bg-page px-3 py-3 text-base text-ink sm:text-sm" /><Button className="mt-2 w-full" disabled={busy} type="submit">Send sign-in link</Button></form>}
        {message && <p className="mt-4 text-sm text-ink/80" role="status">{message}</p>}
      </div>
    </section>

    <section className="fan-free" aria-labelledby="free-plan-heading"><div><p className="board-label text-muted">Always a place for every fan</p><h2 id="free-plan-heading" className="mt-2 font-display text-2xl text-ink">Just need a schedule? Keep it free.</h2><p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">Explore supported sports, follow teams, see games in your local time and download a one-time calendar. No subscription needed.</p></div><LinkButton to="/explore" variant="ghost">Build a free schedule <ArrowRight size={16} aria-hidden="true" /></LinkButton></section>
    <section className="mt-10 grid gap-6 border-t border-primary/20 pt-8 sm:grid-cols-2" aria-label="Subscription questions"><div><h2 className="font-bold text-ink">Why is yearly less?</h2><p className="mt-2 text-sm leading-relaxed text-muted">US$25 covers a full year. Monthly is US$5 per month, or US$60 across twelve payments. Pick the cadence that suits you.</p></div><div><h2 className="font-bold text-ink">Can I keep my schedule if I cancel?</h2><p className="mt-2 text-sm leading-relaxed text-muted">Yes. Your follows and free schedule remain. Paid reminders and live calendar sync end when your paid access ends. <Link to="/terms" className="text-primary underline">Read the terms</Link>.</p></div><div><h2 className="font-bold text-ink">Can I request a refund?</h2><p className="mt-2 text-sm leading-relaxed text-muted">Request a full refund of your first Fan payment within seven days. Service failures and billing mistakes are reviewed individually after that. <Link to="/terms" className="text-primary underline">See the refund policy</Link>.</p></div></section>
  </div>
}

