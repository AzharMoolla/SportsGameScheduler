// Original Silbo decoration. Static native cursors retain an exact 3,2 hotspot;
// no cursor-following DOM, tracking, dependency or render loop is needed.
import fs from 'node:fs/promises'

const directory = new URL('../public/assets/backgrounds/', import.meta.url)
await fs.mkdir(directory, { recursive: true })
for (const [edge, bend] of [['normal', 0], ['left', -9], ['right', 9]]) {
  for (const [kind, fill] of [['arrow', '#f4ead8'], ['link', '#4dff8a']]) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><g transform="translate(3 2) skewX(${bend})"><path d="M0 0L0 23L6 17L11 27L16 24L11 15L21 15Z" fill="${fill}" stroke="#10251b" stroke-width="1.8" stroke-linejoin="round"/><path d="M3 6L3 17L6 14" fill="none" stroke="${kind === 'link' ? '#f4ead8' : '#249b5c'}" stroke-width="1.5"/></g></svg>`
    await fs.writeFile(new URL(`cursor-${kind}-${edge}.svg`, directory), svg)
  }
}
