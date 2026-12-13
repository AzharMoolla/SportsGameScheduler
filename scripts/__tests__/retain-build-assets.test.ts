import { mkdtempSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { build } from 'vite'
import { expect, test } from 'vitest'
import { retainBuildAssets } from '../retain-build-assets'

test('real builds retain two previous generations, preserve bytes, and prune older chunks', async () => {
  const root = mkdtempSync(join(tmpdir(), 'silbo-assets-'))
  try {
    writeFileSync(join(root, 'index.html'), '<script type="module" src="/entry.js"></script>')
    const generations: string[] = []
    const bytes: string[] = []
    for (let version = 0; version < 4; version++) {
      writeFileSync(join(root, 'entry.js'), `console.log('release-${version}')`)
      await build({ configFile: false, root, logLevel: 'silent', plugins: [retainBuildAssets()] })
      const manifest: string[][] = JSON.parse(readFileSync(join(root, 'dist/build-assets.json'), 'utf8'))
      generations.push(manifest[0][0])
      bytes.push(readFileSync(join(root, 'dist', manifest[0][0]), 'utf8'))
      expect(manifest.length).toBe(Math.min(version + 1, 3))
      for (let prior = Math.max(0, version - 2); prior < version; prior++) {
        expect(readFileSync(join(root, 'dist', generations[prior]), 'utf8')).toBe(bytes[prior])
      }
    }
    expect(existsSync(join(root, 'dist', generations[0]))).toBe(false)
  } finally { rmSync(root, { recursive: true, force: true }) }
})
