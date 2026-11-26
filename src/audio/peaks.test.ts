import { computePeaks } from './peaks'

const RATE = 44100

function constant(length: number, value: number): Float32Array {
  return new Float32Array(length).fill(value)
}

function concat(...parts: Float32Array[]): Float32Array {
  const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0))
  let offset = 0
  for (const p of parts) {
    out.set(p, offset)
    offset += p.length
  }
  return out
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length

test('returns exactly N buckets', () => {
  expect(computePeaks([constant(10_000, 0.3)], 100)).toHaveLength(100)
  expect(computePeaks([constant(20, 0.3)], 50)).toHaveLength(50)
})

test('normalises the loudest bucket to 1', () => {
  const peaks = computePeaks([concat(constant(500, 0.2), constant(500, 0.4))], 10)
  expect(Math.max(...peaks)).toBe(1)
})

test('quiet intro lower than loud section', () => {
  const peaks = computePeaks([concat(constant(RATE, 0.1), constant(RATE, 0.8))], 100)
  expect(mean(peaks.slice(0, 50))).toBeLessThan(0.25 * mean(peaks.slice(50)))
})

test('mixes stereo to mono', () => {
  expect(computePeaks([constant(1000, 0.5), constant(1000, -0.5)], 10)).toEqual(new Array(10).fill(0))
})

test('silence gives zeros, no NaN', () => {
  const peaks = computePeaks([constant(1000, 0)], 10)
  expect(peaks).toEqual(new Array(10).fill(0))
})

test('mono input works', () => {
  const peaks = computePeaks([concat(constant(500, 0.1), constant(500, 0.5))], 2)
  expect(peaks).toEqual([expect.closeTo(0.2), 1])
})

test('10-minute stereo track under 1.5 s', () => {
  const length = 600 * RATE
  const left = new Float32Array(length).map((_, i) => Math.sin(i / 50) * 0.5)
  const right = left.slice()
  const start = performance.now()
  expect(computePeaks([left, right], 1000)).toHaveLength(1000)
  expect(performance.now() - start).toBeLessThan(1500)
})
