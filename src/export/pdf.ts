import { jsPDF } from 'jspdf'
import { svg2pdf } from 'svg2pdf.js'
import { FONTS, FONT_IDS } from '../fonts/fonts'
import type { Rect } from '../poster/types'

/**
 * Vector PDF of the poster SVG at the page size in mm, with every bundled font
 * embedded under the same family name the SVG uses. Preview-only marks
 * (the trim line) are removed first.
 */
export async function buildPdf(svg: SVGSVGElement, page: Rect): Promise<Blob> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [page.w, page.h] })
  await registerFonts(doc)

  // svg2pdf reads computed styles, so the clean copy must be in the document
  const copy = svg.cloneNode(true) as SVGSVGElement
  copy.querySelectorAll('[data-trim]').forEach((el) => el.remove())
  copy.style.position = 'absolute'
  copy.style.left = '-99999px'
  document.body.appendChild(copy)
  try {
    await svg2pdf(copy, doc, { x: 0, y: 0, width: page.w, height: page.h })
  } finally {
    copy.remove()
  }
  return doc.output('blob')
}

export function downloadPdf(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  URL.revokeObjectURL(url)
}

async function registerFonts(doc: jsPDF): Promise<void> {
  for (const id of FONT_IDS) {
    const font = FONTS[id]
    const bytes = new Uint8Array(await (await fetch(font.url)).arrayBuffer())
    doc.addFileToVFS(font.fileName, toBase64(bytes))
    doc.addFont(font.fileName, font.family, 'normal')
  }
}

function toBase64(bytes: Uint8Array): string {
  let binary = ''
  const CHUNK = 0x8000
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK))
  }
  return btoa(binary)
}
