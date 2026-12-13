import { existsSync, readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import type { Plugin } from 'vite'

// Keep two preceding build generations for tabs already running an older entry module.
// A clean checkout has no prior output; the route recovery screen covers older tabs then.
export function retainBuildAssets(): Plugin {
  const safe = (name: string) => /^assets\/[A-Za-z0-9_.-]+-[A-Za-z0-9_-]{8,}\.(js|css|svg|woff2?)$/.test(name)
  let output = ''
  let generations: string[][] = []
  let current: string[] = []
  const retained = new Map<string, Buffer>()
  return {
    name: 'retain-build-assets', apply: 'build',
    configResolved(config) {
      output = resolve(config.root, config.build.outDir)
      const manifest = resolve(output, 'build-assets.json')
      if (existsSync(manifest)) {
        const parsed: unknown = JSON.parse(readFileSync(manifest, 'utf8'))
        if (!Array.isArray(parsed) || parsed.some(group => !Array.isArray(group) || group.some(name => typeof name !== 'string' || !safe(name)))) throw new Error('Invalid previous build asset manifest')
        generations = parsed.slice(0, 3)
      } else if (existsSync(resolve(output, 'assets'))) {
        generations = [readdirSync(resolve(output, 'assets')).map(name => `assets/${name}`).filter(safe)]
      }
      for (const name of new Set(generations.flat())) {
        const file = resolve(output, name)
        if (existsSync(file)) retained.set(name, readFileSync(file))
      }
    },
    generateBundle(_, bundle) { current = Object.keys(bundle).filter(safe).sort() },
    closeBundle() {
      if (!current.length) return
      const previous = generations.filter(group => JSON.stringify([...group].sort()) !== JSON.stringify(current)).slice(0, 2)
      for (const name of new Set(previous.flat())) {
        const bytes = retained.get(name)
        const target = resolve(output, name)
        if (bytes && !existsSync(target)) { mkdirSync(dirname(target), { recursive: true }); writeFileSync(target, bytes) }
      }
      writeFileSync(resolve(output, 'build-assets.json'), JSON.stringify([current, ...previous]))
    },
  }
}
