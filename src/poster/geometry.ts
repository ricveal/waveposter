import type { Edge, PaperSize, Rect } from './types'

/** Portrait paper sizes in millimetres. */
export const PAPER_MM: Record<PaperSize, { w: number; h: number }> = {
  A4: { w: 210, h: 297 },
  A3: { w: 297, h: 420 },
  A2: { w: 420, h: 594 },
  '50x70': { w: 500, h: 700 },
}

/** Extra paper per side for the print shop to trim. */
export const BLEED_MM = 3
/** White frame around the coloured panel, as a share of the short side. */
export const FRAME_RATIO = 0.065
/** Gap between the panel (or trim) edge and the text/waveform. */
export const SAFE_RATIO = 0.05

/**
 * Page layout in mm:
 *
 *   frame:  page = trim ─ white margin ─ panel (colour) ─ safe gap ─ content
 *   bleed:  page (colour, = panel) ─ 3 mm ─ trim ─ safe gap ─ content
 */
export interface PageGeometry {
  page: Rect
  trim: Rect
  panel: Rect
  content: Rect
}

export function pageGeometry(paper: PaperSize, edge: Edge): PageGeometry {
  const { w, h } = PAPER_MM[paper]
  const short = Math.min(w, h)
  const safe = short * SAFE_RATIO

  if (edge === 'bleed') {
    const page = { x: 0, y: 0, w: w + 2 * BLEED_MM, h: h + 2 * BLEED_MM }
    const trim = { x: BLEED_MM, y: BLEED_MM, w, h }
    return { page, trim, panel: page, content: inset(trim, safe) }
  }

  const page = { x: 0, y: 0, w, h }
  const panel = inset(page, short * FRAME_RATIO)
  return { page, trim: page, panel, content: inset(panel, safe) }
}

export function inset(r: Rect, by: number): Rect {
  return { x: r.x + by, y: r.y + by, w: r.w - 2 * by, h: r.h - 2 * by }
}
