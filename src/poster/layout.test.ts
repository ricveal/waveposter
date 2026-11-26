import { pageGeometry } from './geometry'
import { layoutPoster } from './layout'
import { applyTemplate, DEFAULT_SETTINGS } from './templates'
import { fakeMeasure } from '../test/fakeMeasure'
import type { Edge, PaperSize, PosterSettings, TemplateId } from './types'

function settings(template: TemplateId, overrides: Partial<PosterSettings> = {}): PosterSettings {
  return { ...applyTemplate(template, DEFAULT_SETTINGS), title: 'Bohemian Rhapsody', artist: 'Queen', ...overrides }
}

test('bold uses two lines for "Bohemian Rhapsody", one for "Help"', () => {
  const g = pageGeometry('A3', 'frame')
  const titleLines = (s: PosterSettings) => layoutPoster(s, g, fakeMeasure).lines.filter((l) => l.role === 'title')
  expect(titleLines(settings('bold')).map((l) => l.text)).toEqual(['BOHEMIAN', 'RHAPSODY'])
  expect(titleLines(settings('bold', { title: 'Help' }))).toHaveLength(1)
})

test('empty artist produces no artist line', () => {
  const layout = layoutPoster(settings('minimal', { artist: '' }), pageGeometry('A3', 'frame'), fakeMeasure)
  expect(layout.lines.map((l) => l.role)).toEqual(['title'])
})

test('circular waveArea is square', () => {
  const { waveArea } = layoutPoster(settings('circular'), pageGeometry('A3', 'frame'), fakeMeasure)
  expect(waveArea.w).toBeCloseTo(waveArea.h, 6)
})

// Review Focus 4: any template × paper × edge keeps everything inside content
const templates: TemplateId[] = ['minimal', 'bold', 'circular']
const papers: PaperSize[] = ['A4', 'A3', 'A2', '50x70']
const edges: Edge[] = ['frame', 'bleed']
const combos = templates.flatMap((t) => papers.flatMap((p) => edges.map((e) => [t, p, e] as const)))

test.each(combos)('%s %s %s stays inside content', (template, paper, edge) => {
  const g = pageGeometry(paper, edge)
  const s = settings(template, { paper, edge, title: 'Supercalifragilisticoespialidoso de la vida', artist: 'Los Planetas' })
  const { lines, waveArea } = layoutPoster(s, g, fakeMeasure)
  const c = g.content
  const eps = 1e-6
  expect(lines.length).toBe(template === 'bold' ? 3 : 2)
  for (const l of lines) {
    expect(l.x).toBeGreaterThanOrEqual(c.x - eps)
    expect(l.x + l.width).toBeLessThanOrEqual(c.x + c.w + eps)
    expect(l.y - l.size).toBeGreaterThanOrEqual(c.y - eps)
    expect(l.y).toBeLessThanOrEqual(c.y + c.h + eps)
  }
  expect(waveArea.x).toBeGreaterThanOrEqual(c.x - eps)
  expect(waveArea.y).toBeGreaterThanOrEqual(c.y - eps)
  expect(waveArea.x + waveArea.w).toBeLessThanOrEqual(c.x + c.w + eps)
  expect(waveArea.y + waveArea.h).toBeLessThanOrEqual(c.y + c.h + eps)
})
