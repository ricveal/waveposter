import { pdfFileName } from './fileName'

test('title and artist', () => {
  expect(pdfFileName('Bohemian Rhapsody', 'Queen')).toBe('Bohemian Rhapsody - Queen.pdf')
})

test('drops characters files cannot have', () => {
  expect(pdfFileName('AC/DC: T.N.T.', '')).toBe('ACDC T.N.T..pdf')
})

test('keeps accents and drops a missing artist', () => {
  expect(pdfFileName('Canción', '')).toBe('Canción.pdf')
})

test('falls back when both are empty', () => {
  expect(pdfFileName('  ', '')).toBe('waveposter.pdf')
})
