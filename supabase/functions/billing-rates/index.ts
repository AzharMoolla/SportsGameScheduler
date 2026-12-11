const source = 'https://www.bankofcanada.ca/valet/observations/FXUSDCAD,FXEURCAD,FXGBPCAD,FXAUDCAD/json?recent=1'
let cached: { date: string; rates: Record<string, number> } | null = null
let expires = 0
Deno.serve(async req => {
  const headers = { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=3600', 'Content-Type': 'application/json' }
  if (req.method !== 'GET') return new Response('Method not allowed', { status: 405, headers })
  try {
    if (!cached || expires < Date.now()) {
      const response = await fetch(source, { signal: AbortSignal.timeout(8000) })
      if (!response.ok) throw new Error('Rates unavailable')
      const data = await response.json()
      const observation = data.observations?.at(-1)
      const date = Date.parse(observation?.d ?? '')
      const usd = Number(observation?.FXUSDCAD?.v)
      if (!Number.isFinite(date) || Date.now() - date > 7 * 86400_000 || date > Date.now() || !(usd > 0)) throw new Error('Stale rates')
      const rates: Record<string, number> = { USD: 1, CAD: usd }
      for (const code of ['EUR','GBP','AUD']) {
        const cadValue = Number(observation[`FX${code}CAD`]?.v)
        if (!(cadValue > 0)) throw new Error('Incomplete rates')
        rates[code] = usd / cadValue
      }
      cached = { date: observation.d, rates }; expires = Date.now() + 3600_000
    }
    return Response.json(cached, { headers })
  } catch { return Response.json({ error: 'Currency estimates temporarily unavailable' }, { status: 503, headers: { ...headers, 'Cache-Control': 'no-store' } }) }
})
