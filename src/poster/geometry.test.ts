import { pageGeometry } from './geometry'

const close = (r: { x: number; y: number; w: number; h: number }) => ({
  x: expect.closeTo(r.x, 3),
  y: expect.closeTo(r.y, 3),
  w: expect.closeTo(r.w, 3),
  h: expect.closeTo(r.h, 3),
})

test('A3 frame', () => {
  const g = pageGeometry('A3', 'frame')
  expect(g.page).toEqual({ x: 0, y: 0, w: 297, h: 420 })
  expect(g.trim).toEqual(g.page)
  expect(g.panel).toEqual(close({ x: 19.305, y: 19.305, w: 258.39, h: 381.39 }))
  expect(g.content).toEqual(close({ x: 34.155, y: 34.155, w: 228.69, h: 351.69 }))
})

test('A3 bleed', () => {
  const g = pageGeometry('A3', 'bleed')
  expect(g.page).toEqual({ x: 0, y: 0, w: 303, h: 426 })
  expect(g.trim).toEqual({ x: 3, y: 3, w: 297, h: 420 })
  expect(g.panel).toEqual(g.page)
  expect(g.content).toEqual(close({ x: 17.85, y: 17.85, w: 267.3, h: 390.3 }))
})

test('50x70 frame', () => {
  const g = pageGeometry('50x70', 'frame')
  expect(g.panel).toEqual(close({ x: 32.5, y: 32.5, w: 435, h: 635 }))
  expect(g.content).toEqual(close({ x: 57.5, y: 57.5, w: 385, h: 585 }))
})
