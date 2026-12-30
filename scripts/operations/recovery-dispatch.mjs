const hour = 3_600_000
const repository = 'AzharMoolla/silbo-recovery'
const workflow = '/repos/' + repository + '/actions/workflows/backup.yml'
const checkpoint = 'control/github-backup-dispatch.json'

function base64url(data) {
  return btoa(String.fromCharCode(...data)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

async function appJwt(privateKey, clientId, now) {
  const pem = privateKey.match(/^\s*-----BEGIN PRIVATE KEY-----([\s\S]+)-----END PRIVATE KEY-----\s*$/)
  if (!pem) throw new Error('Recovery GitHub App key must use PKCS #8')
  const bytes = Uint8Array.from(atob(pem[1].replace(/\s/g, '')), char => char.charCodeAt(0))
  const algorithm = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }
  const key = await crypto.subtle.importKey('pkcs8', bytes, algorithm, false, ['sign'])
  const encode = value => base64url(new TextEncoder().encode(JSON.stringify(value)))
  const issued = Math.floor(now / 1000)
  const message = encode({ alg: 'RS256', typ: 'JWT' }) + '.' +
    encode({ iat: issued - 60, exp: issued + 480, iss: clientId })
  const signature = await crypto.subtle.sign(algorithm.name, key, new TextEncoder().encode(message))
  return message + '.' + base64url(new Uint8Array(signature))
}

async function github(token, path, body) {
  const res = await fetch('https://api.github.com' + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: {
      Authorization: 'Bearer ' + token,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2026-03-10',
      'User-Agent': 'Silbo-Recovery-Monitor',
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(12_000),
    redirect: 'error',
  })
  if (!res.ok) throw new Error('Recovery GitHub request failed (' + res.status + ')')
  return res.status === 204 ? null : res.json()
}

export async function dispatchRecovery(env, archive, now = Date.now()) {
  const day = new Date(now).toISOString().slice(0, 10)
  if (archive && (archive.key === 'daily/' + day + '.slb' || now - archive.uploaded.getTime() < 22 * hour)) {
    return { state: 'fresh' }
  }
  const { RECOVERY: bucket, RECOVERY_GITHUB_CLIENT_ID: clientId,
    RECOVERY_GITHUB_INSTALLATION_ID: installation, RECOVERY_GITHUB_PRIVATE_KEY: privateKey } = env
  if (!clientId && !installation && !privateKey) return { state: 'unconfigured' }
  if (!clientId || !/^\d+$/.test(installation ?? '') || !privateKey) {
    throw new Error('Recovery GitHub App configuration is incomplete')
  }

  const previous = await bucket.head(checkpoint)
  const metadata = previous?.customMetadata
  if (previous && (!/^\d{4}-\d\d-\d\d$/.test(metadata?.day ?? '') ||
      !/^[12]$/.test(metadata?.attempts ?? '') || !/^\d{13}$/.test(metadata?.retryAfter ?? ''))) {
    throw new Error('Recovery dispatch checkpoint is invalid')
  }
  const attempts = metadata?.day === day ? Number(metadata.attempts) : 0
  if (attempts >= 2 || now < Number(metadata?.retryAfter ?? 0)) return { state: 'cooldown' }

  const jwt = await appJwt(privateKey, clientId, now)
  const issued = await github(jwt, '/app/installations/' + installation + '/access_tokens', {
    repositories: ['silbo-recovery'], permissions: { actions: 'write' },
  })
  if (typeof issued?.token !== 'string' || issued.permissions?.actions !== 'write') {
    throw new Error('Recovery GitHub App did not receive Actions access')
  }
  const queue = await github(issued.token, workflow + '/runs?per_page=10')
  if (!Array.isArray(queue?.workflow_runs)) throw new Error('Recovery workflow queue response is invalid')
  if (queue.workflow_runs.some(run => run.status !== 'completed')) return { state: 'already_running' }

  const next = { day, attempts: String(attempts + 1), retryAfter: String(now + 2 * hour) }
  const claim = await bucket.put(checkpoint, JSON.stringify(next), {
    onlyIf: previous ? { etagMatches: previous.etag } : { etagDoesNotMatch: '*' },
    customMetadata: next,
  })
  if (!claim) return { state: 'already_claimed' }

  const run = await github(issued.token, workflow + '/dispatches', { ref: 'main' })
  return { state: 'dispatched', runId: Number.isSafeInteger(run?.workflow_run_id) ? run.workflow_run_id : null }
}
