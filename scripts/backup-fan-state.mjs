import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import zlib from 'node:zlib'
import { createClient } from '@supabase/supabase-js'

// Off-site encrypted backup utility for paid Silbo Fan user & entitlement tables.
//
// Why: Supabase Free projects provide no automatic point-in-time or daily DB backups.
// Running this on a nightly schedule (GitHub Actions cron -> private R2/S3 bucket, or
// local Windows Task Scheduler) exports all user-state and billing tables into an
// AES-256-GCM encrypted gzip snapshot + non-PII SHA-256 verification manifest.
//
// Security invariants:
// - Never prints secret values, emails, tokens, or row payloads.
// - Refuses to target anything other than restored project `bgbkqxdsjnbsizwkslsr` unless
//   explicitly overridden in isolated unit tests.
// - Encrypts output with scrypt + AES-256-GCM using FAN_BACKUP_PASSPHRASE (>= 16 chars).

const EXPECTED_PROJECT_REF = 'bgbkqxdsjnbsizwkslsr'
const MAGIC_HEADER = Buffer.from('SLB1', 'ascii') // 4-byte format tag
const SALT_BYTES = 16
const IV_BYTES = 12
const TAG_BYTES = 16
const PAGE_SIZE = 1000

export const FAN_BACKUP_TABLES = [
  { table: 'profiles', orderBy: 'user_id' },
  { table: 'user_follows', orderBy: 'id' },
  { table: 'calendar_feeds', orderBy: 'id' },
  { table: 'alert_preferences', orderBy: 'id' },
  { table: 'push_subscriptions', orderBy: 'id' },
  { table: 'custom_leagues', orderBy: 'id' },
  { table: 'billing_customers', orderBy: 'user_id' },
  { table: 'billing_subscriptions', orderBy: 'stripe_subscription_id' },
  { table: 'billing_events', orderBy: 'event_id' },
]

export function sha256Hex(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex')
}

export function encryptSnapshotPayload(payloadObject, passphrase) {
  if (typeof passphrase !== 'string' || passphrase.trim().length < 16) {
    throw new Error('FAN_BACKUP_PASSPHRASE must be at least 16 characters.')
  }
  const jsonBytes = Buffer.from(JSON.stringify(payloadObject), 'utf8')
  const compressed = zlib.gzipSync(jsonBytes, { level: 9 })
  const salt = crypto.randomBytes(SALT_BYTES)
  const iv = crypto.randomBytes(IV_BYTES)
  const key = crypto.scryptSync(passphrase, salt, 32, { N: 16384, r: 8, p: 1 })
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv)
  const ciphertext = Buffer.concat([cipher.update(compressed), cipher.final()])
  const tag = cipher.getAuthTag()
  const envelope = Buffer.concat([MAGIC_HEADER, salt, iv, tag, ciphertext])
  return {
    envelope,
    plaintextSha256: sha256Hex(jsonBytes),
    ciphertextSha256: sha256Hex(envelope),
    plaintextBytes: jsonBytes.length,
    ciphertextBytes: envelope.length,
  }
}

export function decryptSnapshotBuffer(envelope, passphrase) {
  if (!Buffer.isBuffer(envelope) || envelope.length < 4 + SALT_BYTES + IV_BYTES + TAG_BYTES + 1) {
    throw new Error('Invalid encrypted backup envelope.')
  }
  if (!envelope.subarray(0, 4).equals(MAGIC_HEADER)) {
    throw new Error('Unsupported backup header magic.')
  }
  const salt = envelope.subarray(4, 4 + SALT_BYTES)
  const iv = envelope.subarray(4 + SALT_BYTES, 4 + SALT_BYTES + IV_BYTES)
  const tag = envelope.subarray(4 + SALT_BYTES + IV_BYTES, 4 + SALT_BYTES + IV_BYTES + TAG_BYTES)
  const ciphertext = envelope.subarray(4 + SALT_BYTES + IV_BYTES + TAG_BYTES)
  const key = crypto.scryptSync(passphrase, salt, 32, { N: 16384, r: 8, p: 1 })
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv)
  decipher.setAuthTag(tag)
  const compressed = Buffer.concat([decipher.update(ciphertext), decipher.final()])
  const jsonBytes = zlib.gunzipSync(compressed)
  return {
    payload: JSON.parse(jsonBytes.toString('utf8')),
    plaintextSha256: sha256Hex(jsonBytes),
  }
}

export async function exportFanTables(supabase, tableSpecs = FAN_BACKUP_TABLES) {
  const tables = {}
  const counts = {}
  for (const { table, orderBy } of tableSpecs) {
    const rows = []
    for (let offset = 0; ; offset += PAGE_SIZE) {
      const { data, error } = await supabase
        .from(table)
        .select('*')
        .order(orderBy, { ascending: true })
        .range(offset, offset + PAGE_SIZE - 1)
      if (error) {
        throw new Error(`Failed reading ${table}: ${error.code ?? 'ERR'}`)
      }
      const batch = data ?? []
      rows.push(...batch)
      if (batch.length < PAGE_SIZE) break
      if (offset >= 200_000) throw new Error(`Table ${table} exceeded safe pagination bound`)
    }
    tables[table] = rows
    counts[table] = rows.length
  }
  return { tables, counts }
}

function parseArgs(argv) {
  const out = { outDir: '.cache/backups/fan-state', verifyFile: null }
  for (const arg of argv) {
    if (arg.startsWith('--out-dir=')) out.outDir = arg.slice('--out-dir='.length)
    else if (arg.startsWith('--verify=')) out.verifyFile = arg.slice('--verify='.length)
  }
  return out
}

async function main() {
  const args = parseArgs(process.argv.slice(2))
  const passphrase = process.env.FAN_BACKUP_PASSPHRASE ?? ''
  if (passphrase.trim().length < 16) throw new Error('FAN_BACKUP_PASSPHRASE must be at least 16 characters.')

  if (args.verifyFile) {
    const raw = await fs.readFile(args.verifyFile)
    const { payload, plaintextSha256 } = decryptSnapshotBuffer(raw, passphrase)
    const summary = Object.fromEntries(
      Object.entries(payload.tables ?? {}).map(([k, rows]) => [k, Array.isArray(rows) ? rows.length : 0]),
    )
    console.log(
      JSON.stringify(
        {
          verified: true,
          projectRef: payload.projectRef,
          exportedAt: payload.exportedAt,
          plaintextSha256,
          counts: summary,
        },
        null,
        2,
      ),
    )
    return
  }

  const supabaseUrl = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL ?? ''
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''
  if (!supabaseUrl || !serviceKey) {
    throw new Error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (plus FAN_BACKUP_PASSPHRASE >= 16 chars) in server env.')
  }
  if (supabaseUrl.replace(/\/$/, '') !== `https://${EXPECTED_PROJECT_REF}.supabase.co`) {
    throw new Error(`Refusing backup against unexpected Supabase URL (expected project ${EXPECTED_PROJECT_REF}).`)
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const exportedAt = new Date().toISOString()
  const { tables, counts } = await exportFanTables(supabase)
  const snapshot = {
    schemaVersion: 1,
    scope: 'application-state-only; Auth identities, schema, and object storage require separate recovery',
    projectRef: EXPECTED_PROJECT_REF,
    exportedAt,
    counts,
    tables,
  }

  const encrypted = encryptSnapshotPayload(snapshot, passphrase)
  // Round-trip verify in memory before writing so a corrupt archive is never persisted.
  const verified = decryptSnapshotBuffer(encrypted.envelope, passphrase)
  if (verified.plaintextSha256 !== encrypted.plaintextSha256) {
    throw new Error('In-memory backup round-trip hash mismatch.')
  }

  await fs.mkdir(args.outDir, { recursive: true })
  const stamp = exportedAt.replace(/[:.]/g, '-')
  const archiveName = `silbo-fan-state-${stamp}.json.gz.enc`
  const manifestName = `silbo-fan-state-${stamp}.manifest.json`
  const archivePath = path.join(args.outDir, archiveName)
  const manifestPath = path.join(args.outDir, manifestName)

  const manifest = {
    schemaVersion: 1,
    projectRef: EXPECTED_PROJECT_REF,
    exportedAt,
    archiveFile: archiveName,
    cipher: 'aes-256-gcm+scrypt+gzip',
    counts,
    plaintextBytes: encrypted.plaintextBytes,
    ciphertextBytes: encrypted.ciphertextBytes,
    plaintextSha256: encrypted.plaintextSha256,
    ciphertextSha256: encrypted.ciphertextSha256,
  }

  await fs.writeFile(archivePath, encrypted.envelope)
  await fs.writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`)
  console.log(JSON.stringify({ ok: true, archivePath, manifestPath, counts }, null, 2))
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : 'Backup failed')
    process.exitCode = 1
  })
}
