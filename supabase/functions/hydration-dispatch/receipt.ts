export async function readWorkerReceipt(response: Response) {
  const body: unknown = await response.json().catch(() => null)
  if (!body || typeof body !== 'object' || !('ok' in body) || typeof body.ok !== 'boolean') {
    return { ok: false, result: { http_status: response.status, error: 'Worker returned an invalid receipt' } }
  }
  const ok = response.ok && body.ok
  return { ok, result: { ...body, http_status: response.status, ok } }
}
