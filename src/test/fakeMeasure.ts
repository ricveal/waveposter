import type { Measure } from '../fonts/measure'

/** Monospace stand-in: each character is 0.6 × size wide. */
export const fakeMeasure: Measure = (text, _font, size, tracking = 0) =>
  [...text].length * size * 0.6 + tracking * size * Math.max([...text].length - 1, 0)
