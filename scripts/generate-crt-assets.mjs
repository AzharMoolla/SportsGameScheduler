// Native 32px cursor with the same 3,2 hotspot at every edge.
import fs from 'node:fs/promises'

const directory = new URL('../public/assets/backgrounds/', import.meta.url)
await fs.mkdir(directory, { recursive: true })

const arrow = 'M3 2V23L8.5 17.5L13.5 27.5L18 25.25L13 15.25H22Z'
const colours = ['#ffd074', '#ef906e', '#9dd6de', '#85ccaf']
for (const [edge, tilt] of [['normal', 0], ['left', -5], ['right', 5]]) {
  for (const kind of ['arrow', 'link']) {
    // Bands stay inside the pointer. The action state reverses the ink order.
    const palette = kind === 'link' ? [...colours].reverse() : colours
    const edges = [2, 7.5, 11.5, 16.5, 23]
    const stops = palette.map((colour, i) => {
      const start = edges[i]
      const end = edges[i + 1]
      return `    <rect x="${start}" height="30" width="${end - start - .8}" fill="${colour}"/>`
    }).join('\n')
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
  <defs><clipPath id="arrow"><path d="${arrow}"/></clipPath></defs>
  <g transform="rotate(${tilt} 3 2)" stroke-linejoin="round">
    <path d="${arrow}" fill="#103b32" stroke="#fff4db" stroke-width="3"/>
    <path d="${arrow}" fill="#103b32" stroke="#103b32" stroke-width="1.4"/>
    <g clip-path="url(#arrow)">
${stops}
    </g>
    <path d="${arrow}" fill="none" stroke="#103b32" stroke-width="1.5"/>
  </g>
</svg>\n`
    await fs.writeFile(new URL(`cursor-${kind}-${edge}.svg`, directory), svg)
  }
}
