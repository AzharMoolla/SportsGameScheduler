// Native 32px cursor with the same 3,2 hotspot at every edge.
import fs from 'node:fs/promises'

const directory = new URL('../public/assets/backgrounds/', import.meta.url)
await fs.mkdir(directory, { recursive: true })

const arrow = 'M3 2V23L8.5 17.5L13.5 27.5L18 25.25L13 15.25H22Z'
const colours = ['#ffd074', '#ef906e', '#f7e2bc', '#9dd6de', '#85ccaf']
for (const [edge, tilt] of [['normal', 0], ['left', -5], ['right', 5]]) {
  for (const kind of ['arrow', 'link']) {
    // Bands stay inside the pointer. The action state reverses the ink order.
    const palette = kind === 'link' ? [...colours].reverse() : colours
    const stops = palette.map((colour, i) => {
      const start = [0, 8.5, 12.5, 16.5, 21][i]
      const end = [8.5, 12.5, 16.5, 21, 30][i]
      return `    <rect y="${start}" width="26" height="${end - start - .9}" fill="${colour}"/>`
    }).join('\n')
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
  <defs><clipPath id="arrow"><path d="${arrow}"/></clipPath></defs>
  <g transform="rotate(${tilt} 3 2)" stroke-linejoin="round">
    <path d="${arrow}" fill="#103b32" stroke="#fff4db" stroke-width="3"/>
    <g clip-path="url(#arrow)">
${stops}
    </g>
    <path d="${arrow}" fill="none" stroke="#103b32" stroke-width="1.5"/>
  </g>
</svg>\n`
    await fs.writeFile(new URL(`cursor-${kind}-${edge}.svg`, directory), svg)
  }
}
