import { describe, expect, test } from 'vitest'
import {
  decryptSnapshotBuffer,
  encryptSnapshotPayload,
  exportFanTables,
  FAN_BACKUP_TABLES,
} from '../../scripts/backup-fan-state.mjs'

describe('paid-user state encrypted backup utility', () => {
  test('round-trips compressed AES-256-GCM snapshots and rejects wrong passphrases or tampering', () => {
    const sample = {
      schemaVersion: 1,
      projectRef: 'bgbkqxdsjnbsizwkslsr',
      exportedAt: '2026-12-12T08:00:00.000Z',
      tables: {
        profiles: [{ user_id: '00000000-0000-0000-0000-000000000001', default_timezone: 'America/Toronto' }],
        billing_subscriptions: [{ stripe_subscription_id: 'sub_live_123', status: 'active', livemode: true }],
      },
    }
    const passphrase = 'correct-horse-battery-staple-silbo'
    const encrypted = encryptSnapshotPayload(sample, passphrase)
    expect(encrypted.envelope.subarray(0, 4).toString('ascii')).toBe('SLB1')
    expect(encrypted.envelope.toString('utf8')).not.toContain('America/Toronto')
    expect(encrypted.envelope.toString('utf8')).not.toContain('sub_live_123')

    const restored = decryptSnapshotBuffer(encrypted.envelope, passphrase)
    expect(restored.plaintextSha256).toBe(encrypted.plaintextSha256)
    expect(restored.payload).toEqual(sample)

    expect(() => decryptSnapshotBuffer(encrypted.envelope, 'wrong-passphrase-123456')).toThrow()

    const tampered = Buffer.from(encrypted.envelope)
    tampered[tampered.length - 1] ^= 0xff
    expect(() => decryptSnapshotBuffer(tampered, passphrase)).toThrow()
  })

  test('rejects weak passphrases under 16 characters', () => {
    expect(() => encryptSnapshotPayload({ ok: true }, 'too-short')).toThrow(/at least 16 characters/i)
  })

  test('paginates all 9 user-state and billing tables deterministically', async () => {
    const fakeClient = {
      from(table: string) {
        return {
          select() {
            return {
              order() {
                return {
                  async range(start: number) {
                    if (start > 0) return { data: [], error: null }
                    return { data: [{ table, row: 1 }], error: null }
                  },
                }
              },
            }
          },
        }
      },
    }

    const result = await exportFanTables(fakeClient)
    expect(Object.keys(result.tables)).toEqual(FAN_BACKUP_TABLES.map((t) => t.table))
    expect(result.counts.billing_subscriptions).toBe(1)
    expect(result.counts.calendar_feeds).toBe(1)
    expect(result.counts.alert_preferences).toBe(1)
  })
})
