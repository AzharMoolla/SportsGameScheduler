/// <reference path="./resvg.d.ts" />
import { initWasm, Resvg } from '@resvg/resvg-wasm'
import wasm from '@resvg/resvg-wasm/index_bg.wasm'
import { previewRoot } from '../scripts/preview-policy'
import { posterText, type PosterData } from './preview-layout'

let ready: Promise<void> | undefined

export async function renderPreview(data: PosterData, asset: (path: string) => Promise<Response>) {
  ready ??= initWasm(wasm)
  const [base, font, metrics] = await Promise.all([
    asset(previewRoot + '/base-' + data.sport + '.jpg').then(r => r.arrayBuffer()),
    asset('/assets/brand/fonts/ArchivoBlack-Regular.ttf').then(r => r.arrayBuffer()),
    asset(previewRoot + '/metrics.json').then(r => r.json() as Promise<Record<string, number>>),
    ready,
  ])
  // Keep the illustrated sport card and full HTML title for scripts this font lacks.
  if (Array.from(data.title.normalize('NFC').toUpperCase()).some(c => /\p{L}/u.test(c) && !Object.hasOwn(metrics, c))) {
    throw Error('Unsupported lettering')
  }
  const bytes = new Uint8Array(base)
  if (bytes[0] !== 255 || bytes[1] !== 216) throw Error('Poster background unavailable')
  let raw = ''
  for (let i = 0; i < bytes.length; i += 8192) raw += String.fromCharCode(...bytes.subarray(i, i+8192))
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1200" height="630">
    <image width="1200" height="630" xlink:href="data:image/jpeg;base64,${btoa(raw)}"/>
    ${posterText(data, metrics)}
  </svg>`
  const renderer = new Resvg(svg, { font: { fontBuffers: [new Uint8Array(font)], loadSystemFonts: false } })
  try {
    const image = renderer.render()
    try { return image.asPng() } finally { image.free() }
  } finally { renderer.free() }
}
