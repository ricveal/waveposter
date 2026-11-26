import { render } from '@testing-library/react'
import { PosterSvg } from './PosterSvg'
import { applyTemplate, DEFAULT_SETTINGS } from './templates'
import { fakeMeasure } from '../test/fakeMeasure'
import type { PosterSettings, TemplateId } from './types'

const peaks = Array.from({ length: 200 }, (_, i) => Math.abs(Math.sin(i / 9)))

function svgFor(template: TemplateId, overrides: Partial<PosterSettings> = {}, showTrim = false) {
  const settings = { ...applyTemplate(template, DEFAULT_SETTINGS), title: 'Bohemian Rhapsody', artist: 'Queen', ...overrides }
  const { container } = render(<PosterSvg settings={settings} peaks={peaks} measure={fakeMeasure} showTrim={showTrim} />)
  return container.querySelector('svg')!
}

test('A3 viewBox and size in mm', () => {
  const svg = svgFor('minimal')
  expect(svg.getAttribute('viewBox')).toBe('0 0 297 420')
  expect(svg.getAttribute('width')).toBe('297mm')
  expect(svgFor('minimal', { edge: 'bleed' }).getAttribute('viewBox')).toBe('0 0 303 426')
})

test('frame: white page and coloured rect at panel', () => {
  const [page, panel] = svgFor('minimal').querySelectorAll('rect')
  expect(page.getAttribute('fill')).toBe('#ffffff')
  expect(panel.getAttribute('fill')).toBe('#fbf9f4')
  expect(Number(panel.getAttribute('x'))).toBeCloseTo(19.305, 3)
})

test('bleed: coloured rect covers the page', () => {
  const [, panel] = svgFor('bold', { edge: 'bleed' }).querySelectorAll('rect')
  expect([panel.getAttribute('x'), panel.getAttribute('width'), panel.getAttribute('height')]).toEqual(['0', '303', '426'])
})

test('gradient defined only when waveColor2 is set', () => {
  expect(svgFor('bold').querySelector('linearGradient')).not.toBeNull()
  expect(svgFor('minimal').querySelector('linearGradient')).toBeNull()
})

test('one <text> per layout line, uppercase title', () => {
  const texts = [...svgFor('bold').querySelectorAll('text')].map((t) => t.textContent)
  expect(texts).toEqual(['BOHEMIAN', 'RHAPSODY', 'QUEEN'])
})

test('trim rectangle only with showTrim and bleed', () => {
  expect(svgFor('minimal', { edge: 'bleed' }, true).querySelector('[data-trim]')).not.toBeNull()
  expect(svgFor('minimal', { edge: 'bleed' }, false).querySelector('[data-trim]')).toBeNull()
  expect(svgFor('minimal', { edge: 'frame' }, true).querySelector('[data-trim]')).toBeNull()
})

test('no NaN anywhere in the markup', () => {
  const silent = new Array(100).fill(0)
  for (const template of ['minimal', 'bold', 'circular'] as const) {
    const settings = { ...applyTemplate(template, DEFAULT_SETTINGS), title: 'x', artist: 'y' }
    const { container } = render(<PosterSvg settings={settings} peaks={silent} measure={fakeMeasure} />)
    expect(container.innerHTML).not.toContain('NaN')
  }
})

test('radial spokes are filled shapes so a gradient reaches the PDF', () => {
  const svg = svgFor('circular', { waveColor2: '#ff0000' })
  expect(svg.querySelectorAll('line')).toHaveLength(0)
  const spokes = svg.querySelectorAll('g[data-wave] path')
  expect(spokes).toHaveLength(160)
  expect(spokes[0].closest('g')!.getAttribute('fill')).toBe('url(#wave-gradient)')
  expect(spokes[0].closest('g')!.getAttribute('stroke')).toBeNull()
})
