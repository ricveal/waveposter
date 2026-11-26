import { fitOneLine, splitBalanced, truncateToFit } from './textFit'
import { fakeMeasure } from '../test/fakeMeasure'

test('splitBalanced splits two words in two', () => {
  expect(splitBalanced('Bohemian Rhapsody')).toEqual(['Bohemian', 'Rhapsody'])
})

test('splitBalanced keeps one word on one line', () => {
  expect(splitBalanced('Help')).toEqual(['Help'])
})

test('splitBalanced balances longer titles', () => {
  const lines = splitBalanced('A Day in the Life')
  expect(lines).toHaveLength(2)
  expect(Math.abs(lines[0].length - lines[1]!.length)).toBeLessThanOrEqual(4)
})

test('fitOneLine shrinks a long title to fit', () => {
  const title = 'x'.repeat(60)
  const size = fitOneLine(title, 'serif', 200, 10, 0, fakeMeasure)
  expect(fakeMeasure(title, 'serif', size)).toBeCloseTo(200, 6)
})

test('fitOneLine never exceeds the max size', () => {
  expect(fitOneLine('Hi', 'serif', 1000, 10, 0, fakeMeasure)).toBe(10)
})

test('fitOneLine stops at 40 % of the max size', () => {
  expect(fitOneLine('x'.repeat(500), 'serif', 100, 10, 0, fakeMeasure)).toBe(4)
})

test('truncateToFit drops whole words and adds an ellipsis', () => {
  const out = truncateToFit('uno dos tres cuatro cinco', 'serif', 10, 80, 0, fakeMeasure)
  expect(out).toBe('uno dos tres…')
  expect(fakeMeasure(out, 'serif', 10)).toBeLessThanOrEqual(80)
})
