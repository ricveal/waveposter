import { parse, type Font } from 'opentype.js'
import { FONTS, FONT_IDS } from './fonts'
import type { FontId } from '../poster/types'

/** Width in mm of `text` set at `sizeMm`, with `trackingEm` extra space between characters. */
export type Measure = (text: string, font: FontId, sizeMm: number, trackingEm?: number) => number

/**
 * Measure with the same font files the preview and the PDF use, so text fitted
 * here lands identically in both.
 */
export function createMeasure(fonts: Record<FontId, Font>): Measure {
  return (text, font, sizeMm, trackingEm = 0) => {
    // Plain advance widths: no kerning or ligatures, which the PDF doesn't
    // apply either (the SVG turns them off too)
    const f = fonts[font]
    const chars = [...text]
    const units = chars.reduce((sum, ch) => sum + (f.charToGlyph(ch).advanceWidth ?? 0), 0)
    const gaps = Math.max(chars.length - 1, 0)
    return (units / f.unitsPerEm) * sizeMm + trackingEm * sizeMm * gaps
  }
}

/** Fetch and parse every bundled font once (browser). */
export async function loadMeasure(): Promise<Measure> {
  const parsed = await Promise.all(
    FONT_IDS.map(async (id) => {
      const response = await fetch(FONTS[id].url)
      return [id, parse(await response.arrayBuffer())] as const
    }),
  )
  return createMeasure(Object.fromEntries(parsed) as Record<FontId, Font>)
}
