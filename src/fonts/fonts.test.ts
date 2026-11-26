import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse, type Font } from 'opentype.js'
import { FONTS } from './fonts'
import { createMeasure } from './measure'
import type { FontId } from '../poster/types'

const ACCENTS = 'áéíóúüñçÁÉÍÓÚÜÑÇàèòïß'

function loadFromDisk(): Record<FontId, Font> {
  const entries = Object.entries(FONTS).map(([id, f]) => {
    const bytes = readFileSync(join(import.meta.dirname, f.fileName))
    return [id, parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength))]
  })
  return Object.fromEntries(entries)
}

const fonts = loadFromDisk()
const measure = createMeasure(fonts)

test.each(Object.keys(FONTS))('%s has every accented glyph', (id) => {
  const missing = [...ACCENTS].filter((ch) => fonts[id as FontId].charToGlyphIndex(ch) === 0)
  expect(missing).toEqual([])
})

test('measure grows linearly with size', () => {
  expect(measure('Bohemian', 'serif', 20)).toBeCloseTo(2 * measure('Bohemian', 'serif', 10), 2)
})

test('tracking adds space between characters', () => {
  expect(measure('ABC', 'sans-light', 10, 0.1) - measure('ABC', 'sans-light', 10)).toBeCloseTo(2, 5)
})
