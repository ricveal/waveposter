import { resample, waveShape } from './waveform'
import type { Rect } from './types'

const area: Rect = { x: 10, y: 20, w: 200, h: 80 }
const peaks = Array.from({ length: 300 }, (_, i) => Math.abs(Math.sin(i / 7)))
const eps = 1e-9

test('bars: density rects, all inside area', () => {
  const shape = waveShape(peaks, area, 'bars', 120, true)
  if (shape.kind !== 'rects') throw new Error('expected rects')
  expect(shape.rects).toHaveLength(120)
  for (const r of shape.rects) {
    expect(r.x).toBeGreaterThanOrEqual(area.x - eps)
    expect(r.y).toBeGreaterThanOrEqual(area.y - eps)
    expect(r.x + r.w).toBeLessThanOrEqual(area.x + area.w + eps)
    expect(r.y + r.h).toBeLessThanOrEqual(area.y + area.h + eps)
  }
})

test('bars mirrored are symmetric about the middle', () => {
  const shape = waveShape(peaks, area, 'bars', 50, true)
  if (shape.kind !== 'rects') throw new Error('expected rects')
  const middle = area.y + area.h / 2
  for (const r of shape.rects) {
    expect(r.y + r.h / 2).toBeCloseTo(middle, 9)
  }
})

test('bars not mirrored grow from the bottom', () => {
  const shape = waveShape(peaks, area, 'bars', 50, false)
  if (shape.kind !== 'rects') throw new Error('expected rects')
  for (const r of shape.rects) {
    expect(r.y + r.h).toBeCloseTo(area.y + area.h, 9)
  }
})

test('silent peaks give minimum-height bars, no NaN in any number', () => {
  const silent = new Array(100).fill(0)
  for (const style of ['bars', 'line', 'radial'] as const) {
    const json = JSON.stringify(waveShape(silent, area, style, 60, true))
    expect(json).not.toMatch(/NaN|null/)
  }
  const bars = waveShape(silent, area, 'bars', 60, true)
  if (bars.kind !== 'rects') throw new Error('expected rects')
  expect(bars.rects[0].h).toBeCloseTo(area.h * 0.015, 9)
})

test('line path starts with M and ends with Z', () => {
  const shape = waveShape(peaks, area, 'line', 100, true)
  if (shape.kind !== 'path') throw new Error('expected path')
  expect(shape.d).toMatch(/^M/)
  expect(shape.d).toMatch(/Z$/)
})

test('radial spokes all within the largest circle of a non-square area', () => {
  const shape = waveShape(peaks, area, 'radial', 160, false)
  if (shape.kind !== 'spokes') throw new Error('expected spokes')
  const radius = Math.min(area.w, area.h) / 2
  expect(shape.spokes).toHaveLength(160)
  for (const s of shape.spokes) {
    expect(Math.hypot(s.x2 - shape.cx, s.y2 - shape.cy) + shape.width / 2).toBeLessThanOrEqual(radius + eps)
    expect(Math.hypot(s.x1 - shape.cx, s.y1 - shape.cy)).toBeCloseTo(radius * 0.45, 9)
  }
})

test('resample to more points than peaks keeps length n', () => {
  expect(resample([0, 1, 0.5], 10)).toHaveLength(10)
  expect(resample(peaks, 40)).toHaveLength(40)
})
