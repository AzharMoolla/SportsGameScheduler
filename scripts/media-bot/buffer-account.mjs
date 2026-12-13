import { appendFileSync } from 'node:fs'
import { BufferClient } from './buffer-client.mjs'

// Runs inside Actions with the encrypted secret. Never exports the credential or account email.
const expiry = process.env.SILBO_BUFFER_KEY_EXPIRES_AT
if (expiry && (!Number.isFinite(Date.parse(expiry)) || Date.parse(expiry) - Date.now() < 14 * 86400_000)) {
  throw new Error('Rotate the Silbo Buffer key: expiry is missing/invalid or less than two weeks away')
}
const account = await new BufferClient({ publishMode: 'draft' }).discoverAccount()
if (!process.env.GITHUB_OUTPUT) throw new Error('Use this discovery command inside the configured GitHub workflow')
appendFileSync(process.env.GITHUB_OUTPUT, `organization_id=${account.organizationId}\nchannel_id=${account.channelId}\n`)
console.log(`Verified dedicated Silbo Buffer destination ${process.env.SILBO_BUFFER_PLATFORM ?? 'x'}; runtime IDs configured without changing other Buffer connections.`)
