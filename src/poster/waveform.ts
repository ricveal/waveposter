import type { Rect, WaveStyle } from './types'

export interface Spoke {
  x1: number
  y1: number
  x2: number
  y2: number
}

export type WaveShape =
  | { kind: 'rects'; rects: Rect[] }
  | { kind: 'path'; d: string }
  | { kind: 'spokes'; cx: number; cy: number; spokes: Spoke[]; width: number }

/** Share of the slot a bar or spoke fills (the rest is gap). */
const FILL = 0.55
/** Silence still draws a thin line, as a share of the available height. */
const MIN_HEIGHT = 0.015
/** Radial: inner ring radius as a share of the largest circle. */
const INNER = 0.45

/** `n` values from `peaks`: the loudest in each range when shrinking, the nearest when growing. */
export function resample(peaks: number[], n: number): number[] {
  if (peaks.length === 0) {
    return new Array<number>(n).fill(0)
  }
  return Array.from({ length: n }, (_, i) => {
    const start = Math.floor((i * peaks.length) / n)
    const end = Math.max(Math.floor(((i + 1) * peaks.length) / n), start + 1)
    return Math.max(...peaks.slice(start, Math.min(end, peaks.length)))
  })
}

/** Waveform geometry in mm inside `area`, for any style. */
export function waveShape(peaks: number[], area: Rect, style: WaveStyle, density: number, mirrored: boolean): WaveShape {
  const values = resample(peaks, density)
  if (style === 'radial') {
    return radial(values, area)
  }
  if (style === 'line') {
    return { kind: 'path', d: linePath(values, area, mirrored) }
  }
  return { kind: 'rects', rects: bars(values, area, mirrored) }
}

function bars(values: number[], area: Rect, mirrored: boolean): Rect[] {
  const slot = area.w / values.length
  const width = slot * FILL
  const bottom = area.y + area.h
  const middle = area.y + area.h / 2

  return values.map((v, i) => {
    const h = Math.max(v * area.h, area.h * MIN_HEIGHT)
    const x = area.x + i * slot + (slot - width) / 2
    const y = mirrored ? middle - h / 2 : bottom - h
    return { x, y, w: width, h }
  })
}

// Closed outline: along the top envelope, back along the bottom (mirror or baseline)
function linePath(values: number[], area: Rect, mirrored: boolean): string {
  const step = values.length > 1 ? area.w / (values.length - 1) : 0
  const bottom = area.y + area.h
  const middle = area.y + area.h / 2
  const heights = values.map((v) => Math.max(v * area.h, area.h * MIN_HEIGHT))

  const top = heights.map((h, i) => [area.x + i * step, mirrored ? middle - h / 2 : bottom - h])
  const back = mirrored
    ? heights.map((h, i) => [area.x + i * step, middle + h / 2]).reverse()
    : [[area.x + area.w, bottom], [area.x, bottom]]

  const points = [...top, ...back].map(([x, y]) => `${round(x)} ${round(y)}`)
  return `M${points.join(' L')} Z`
}

// Spokes radiating from an inner ring, inside the largest circle that fits the area
function radial(values: number[], area: Rect): WaveShape {
  const cx = area.x + area.w / 2
  const cy = area.y + area.h / 2
  const radius = Math.min(area.w, area.h) / 2
  const inner = radius * INNER
  const width = ((2 * Math.PI * inner) / values.length) * FILL
  const room = radius - inner - width / 2

  const spokes = values.map((v, i) => {
    const angle = (2 * Math.PI * i) / values.length - Math.PI / 2
    const length = Math.max(v * room, room * MIN_HEIGHT)
    const outer = inner + length
    return {
      x1: cx + Math.cos(angle) * inner,
      y1: cy + Math.sin(angle) * inner,
      x2: cx + Math.cos(angle) * outer,
      y2: cy + Math.sin(angle) * outer,
    }
  })
  return { kind: 'spokes', cx, cy, spokes, width }
}

function round(n: number): number {
  return Math.round(n * 1000) / 1000
}
