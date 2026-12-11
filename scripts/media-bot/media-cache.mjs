import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DEFAULT_MANIFEST_PATH = path.join(__dirname, 'assets-manifest.json')

export function loadAssetsManifest(manifestPath = DEFAULT_MANIFEST_PATH) {
  if (!existsSync(manifestPath)) return { version: 1, assets: [] }
  return JSON.parse(readFileSync(manifestPath, 'utf8'))
}

export function findVerifiedAsset(entityName, logoUrl = null, manifest = loadAssetsManifest()) {
  const normalizedName = String(entityName ?? '').trim().toLowerCase()
  const byName = (manifest.assets ?? []).find(
    (entry) => entry.approved === true && String(entry.entityName ?? '').trim().toLowerCase() === normalizedName,
  )
  if (byName) return byName

  if (logoUrl) {
    const byUrl = (manifest.assets ?? []).find(
      (entry) => entry.approved === true && entry.url === logoUrl,
    )
    if (byUrl) return byUrl
  }

  return null
}

export function monogramForEntity(name) {
  const words = String(name ?? '')
    .replace(/\([^)]*\)/g, '')
    .replace(/[^A-Za-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
  if (!words.length) return 'SS'
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase()
  return words
    .slice(0, 3)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
}

/**
 * Resolves a verified, rights-cleared circular portrait/crest PNG buffer cached locally on disk.
 * Never fetches unapproved URLs; returns `null` when no verified asset exists so the caller
 * deterministically renders a vector monogram shield fallback.
 */
export async function resolveCachedVerifiedBadge(
  entityName,
  {
    logoUrl = null,
    sizePx = 112,
    cacheDir = path.join(process.cwd(), '.cache', 'media-bot', 'verified-assets'),
    manifest = loadAssetsManifest(),
    offlineOnly = false,
  } = {},
) {
  const asset = findVerifiedAsset(entityName, logoUrl, manifest)
  if (!asset) return null

  const hash = crypto.createHash('sha256').update(`${asset.url}|${sizePx}`).digest('hex').slice(0, 20)
  const cachedFile = path.join(cacheDir, `${hash}.png`)

  if (existsSync(cachedFile)) {
    const buffer = await fs.readFile(cachedFile)
    return {
      buffer,
      dataUri: `data:image/png;base64,${buffer.toString('base64')}`,
      attributionText: asset.attributionText ?? `${asset.creator} (${asset.license})`,
      license: asset.license,
      fromCache: true,
    }
  }

  if (offlineOnly) return null

  try {
    await fs.mkdir(cacheDir, { recursive: true })
    const res = await fetch(asset.url, {
      signal: AbortSignal.timeout(8000),
      headers: { 'User-Agent': 'SilboSportsMediaBot/1.0 (+https://silbosports.com)' },
    })
    if (!res.ok) return null
    const raw = Buffer.from(await res.arrayBuffer())

    // Circular mask composited cleanly at exact sizePx
    const circleMask = Buffer.from(
      `<svg width="${sizePx}" height="${sizePx}" xmlns="http://www.w3.org/2000/svg"><circle cx="${sizePx / 2}" cy="${sizePx / 2}" r="${sizePx / 2}" fill="#fff"/></svg>`,
    )
    const processed = await sharp(raw)
      .resize(sizePx, sizePx, { fit: 'cover', position: 'attention' })
      .composite([{ input: circleMask, blend: 'dest-in' }])
      .png()
      .toBuffer()

    await fs.writeFile(cachedFile, processed)
    return {
      buffer: processed,
      dataUri: `data:image/png;base64,${processed.toString('base64')}`,
      attributionText: asset.attributionText ?? `${asset.creator} (${asset.license})`,
      license: asset.license,
      fromCache: false,
    }
  } catch {
    return null
  }
}
