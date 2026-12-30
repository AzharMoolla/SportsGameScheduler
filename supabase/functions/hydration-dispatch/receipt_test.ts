import { readWorkerReceipt } from './receipt.ts'

Deno.test('dispatch requires an explicit success receipt and a successful response', async () => {
  const samples: Array<[Response, boolean]> = [
    [Response.json({ ok: true, fetched: 10 }), true],
    [Response.json({ ok: false }), false],
    [Response.json({ ok: true }, { status: 503 }), false],
    [Response.json({ ok: 'true' }), false],
    [Response.json({}), false],
    [Response.json(null), false],
    [new Response('wrong endpoint'), false],
    [new Response(null, { status: 204 }), false],
  ]
  for (const [response, expected] of samples) {
    const { ok, result } = await readWorkerReceipt(response)
    if (ok !== expected || result.http_status !== response.status) throw new Error('Incorrect receipt')
    if (expected && (!('fetched' in result) || result.fetched !== 10)) throw new Error('Missing worker result')
  }
})
