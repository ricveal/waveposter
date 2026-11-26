import type { Measure } from '../fonts/measure'
import type { FontId } from './types'

/** Text never shrinks below this share of its intended size. */
export const MIN_SIZE_RATIO = 0.4
const ELLIPSIS = '…'

/**
 * Largest size ≤ maxSize at which `text` fits in `maxW`, floored at
 * MIN_SIZE_RATIO × maxSize (width grows linearly with size).
 */
export function fitOneLine(text: string, font: FontId, maxW: number, maxSize: number, tracking: number, measure: Measure): number {
  const width = measure(text, font, maxSize, tracking)
  if (width <= maxW) {
    return maxSize
  }
  return Math.max(maxSize * (maxW / width), maxSize * MIN_SIZE_RATIO)
}

/** Split at the word boundary that makes the longer line shortest. */
export function splitBalanced(text: string): [string] | [string, string] {
  const words = text.trim().split(/\s+/)
  if (words.length < 2) {
    return [text.trim()]
  }

  let best: [string, string] = [words[0], words.slice(1).join(' ')]
  for (let i = 2; i < words.length; i++) {
    const candidate: [string, string] = [words.slice(0, i).join(' '), words.slice(i).join(' ')]
    if (longest(candidate) < longest(best)) {
      best = candidate
    }
  }
  return best
}

/** Drop trailing words (then characters, for one long word) until text + "…" fits. */
export function truncateToFit(text: string, font: FontId, size: number, maxW: number, tracking: number, measure: Measure): string {
  if (measure(text, font, size, tracking) <= maxW) {
    return text
  }

  const words = text.split(/\s+/)
  for (let n = words.length - 1; n >= 1; n--) {
    const candidate = words.slice(0, n).join(' ') + ELLIPSIS
    if (measure(candidate, font, size, tracking) <= maxW) {
      return candidate
    }
  }

  const chars = [...words[0]]
  for (let n = chars.length - 1; n >= 1; n--) {
    const candidate = chars.slice(0, n).join('') + ELLIPSIS
    if (measure(candidate, font, size, tracking) <= maxW) {
      return candidate
    }
  }
  return ELLIPSIS
}

function longest(lines: string[]): number {
  return Math.max(...lines.map((l) => l.length))
}
