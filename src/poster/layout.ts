import type { Measure } from '../fonts/measure'
import type { PageGeometry } from './geometry'
import { fitOneLine, splitBalanced, truncateToFit } from './textFit'
import type { FontId, PosterSettings, Rect, TemplateId } from './types'

export interface TextLine {
  role: 'title' | 'artist'
  text: string
  /** Left edge in mm (no text-anchor, so preview and PDF place it identically). */
  x: number
  /** Baseline in mm. */
  y: number
  size: number
  font: FontId
  /** Extra space between characters, in em. */
  tracking: number
  width: number
}

export interface PosterLayout {
  waveArea: Rect
  lines: TextLine[]
}

type Align = 'left' | 'center'

// Composition per template, as fractions of the content rect (docs/mockups/estilo-poster.html)
const MINIMAL = { titleMax: 0.055, tracking: 0.08, titleBaseline: 0.7, artistRatio: 0.55 }
const BOLD = { inset: 0.08, titleMax: 0.11, titleWidth: 0.84, artistRatio: 0.32, lineHeight: 1.05 }
const CIRCULAR = { titleMax: 0.045, tracking: 0.15, titleBaseline: 0.82, artistRatio: 0.6 }
const ARTIST_GAP = 1.7 // artist baseline below the title's, in artist sizes
const ASCENT = 0.8 // first-line baseline below its top, in sizes

export function layoutPoster(s: PosterSettings, g: PageGeometry, measure: Measure): PosterLayout {
  const compose: Record<TemplateId, () => PosterLayout> = {
    minimal: () => centred(s, g.content, measure, MINIMAL, minimalWave(g.content)),
    circular: () => centred(s, g.content, measure, CIRCULAR, circularWave(g.content)),
    bold: () => bold(s, g.content, measure),
  }
  return compose[s.template]()
}

// Minimal: a band in the middle with side margins
function minimalWave(c: Rect): Rect {
  const h = c.h * 0.18
  return { x: c.x + c.w * 0.08, y: c.y + c.h * 0.4 - h / 2, w: c.w * 0.84, h }
}

// Circular: a square above the text
function circularWave(c: Rect): Rect {
  const side = Math.min(c.w * 0.8, c.h * 0.6)
  return { x: c.x + (c.w - side) / 2, y: c.y + c.h * 0.1, w: side, h: side }
}

/** Minimal and Circular: one centred title line, artist centred below. */
function centred(
  s: PosterSettings,
  c: Rect,
  measure: Measure,
  spec: { titleMax: number; tracking: number; titleBaseline: number; artistRatio: number },
  waveArea: Rect,
): PosterLayout {
  const lines: TextLine[] = []
  const titleMax = c.w * spec.titleMax
  const titleBaseline = c.y + c.h * spec.titleBaseline
  const artistTracking = s.template === 'circular' ? spec.tracking : 0
  const artistText = s.template === 'circular' ? s.artist.toUpperCase() : s.artist

  const title = fittedLine('title', s.title.toUpperCase(), s.titleFont, titleMax, spec.tracking, c, 'center', titleBaseline, measure)
  if (title) {
    lines.push(title)
  }

  const artistMax = (title?.size ?? titleMax) * spec.artistRatio
  const artistBaseline = title ? title.y + artistMax * ARTIST_GAP : titleBaseline
  const artist = fittedLine('artist', artistText, s.artistFont, artistMax, artistTracking, c, 'center', artistBaseline, measure)
  if (artist) {
    lines.push(artist)
  }
  return { waveArea, lines }
}

/** Bold: title top-left over up to two balanced lines, waveform in the lower half. */
function bold(s: PosterSettings, c: Rect, measure: Measure): PosterLayout {
  const lines: TextLine[] = []
  const left = c.x + c.w * BOLD.inset
  const maxW = c.w * BOLD.titleWidth
  const box: Rect = { x: left, y: c.y, w: maxW, h: c.h }
  const titleText = s.title.trim().toUpperCase()

  let lastBaseline = c.y + c.h * BOLD.inset
  let titleSize = c.w * BOLD.titleMax
  if (titleText) {
    const parts = splitBalanced(titleText)
    titleSize = Math.min(...parts.map((p) => fitOneLine(p, s.titleFont, maxW, c.w * BOLD.titleMax, 0, measure)))
    lastBaseline += titleSize * ASCENT
    parts.forEach((part, i) => {
      const y = lastBaseline + i * titleSize * BOLD.lineHeight
      lines.push(placed('title', truncateToFit(part, s.titleFont, titleSize, maxW, 0, measure), s.titleFont, titleSize, 0, box, 'left', y, measure))
    })
    lastBaseline += (parts.length - 1) * titleSize * BOLD.lineHeight
  }

  const artistMax = titleSize * BOLD.artistRatio
  const artistBaseline = lastBaseline + artistMax * ARTIST_GAP
  const artist = fittedLine('artist', s.artist.toUpperCase(), s.artistFont, artistMax, 0, box, 'left', artistBaseline, measure)
  if (artist) {
    lines.push(artist)
  }

  const waveArea = { x: c.x, y: c.y + c.h * 0.5, w: c.w, h: c.h * 0.4 }
  return { waveArea, lines }
}

// One line fitted to the box width; null when the text is empty
function fittedLine(
  role: TextLine['role'],
  text: string,
  font: FontId,
  maxSize: number,
  tracking: number,
  box: Rect,
  align: Align,
  baseline: number,
  measure: Measure,
): TextLine | null {
  const trimmed = text.trim()
  if (!trimmed) {
    return null
  }
  const size = fitOneLine(trimmed, font, box.w, maxSize, tracking, measure)
  const fitted = truncateToFit(trimmed, font, size, box.w, tracking, measure)
  return placed(role, fitted, font, size, tracking, box, align, baseline, measure)
}

function placed(
  role: TextLine['role'],
  text: string,
  font: FontId,
  size: number,
  tracking: number,
  box: Rect,
  align: Align,
  y: number,
  measure: Measure,
): TextLine {
  const width = measure(text, font, size, tracking)
  const x = align === 'center' ? box.x + (box.w - width) / 2 : box.x
  return { role, text, x, y, size, font, tracking, width }
}
