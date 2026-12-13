import fs from 'node:fs'
import path from 'node:path'

// Local preparation only: emits source files for the Supabase deployment connector.
const root = path.resolve('supabase/functions')
const slug = process.argv[2]
if (!slug || !/^[a-z0-9-]+$/.test(slug)) throw new Error('Expected a function slug')
const files = new Map()
function add(file) {
  const relative = path.relative(root, file)
  if (relative.startsWith('..') || path.isAbsolute(relative)) throw new Error('Import outside function source tree')
  const name = `functions/${relative.replaceAll('\\', '/')}`
  if (files.has(name)) return
  const content = fs.readFileSync(file, 'utf8')
  files.set(name, { name, content })
  for (const match of content.matchAll(/(?:from\s*|import\s*)['"](\.[^'"]+)['"]/g)) add(path.resolve(path.dirname(file), match[1]))
}
add(path.join(root, slug, 'index.ts'))
for (const folder of [root, path.join(root, slug)]) {
  for (const name of ['deno.json', 'deno.jsonc']) if (fs.existsSync(path.join(folder, name))) add(path.join(folder, name))
}
process.stdout.write(JSON.stringify({ entrypoint_path: `functions/${slug}/index.ts`, files: [...files.values()] }))
