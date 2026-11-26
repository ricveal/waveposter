import { applyTemplate, DEFAULT_SETTINGS, TEMPLATES } from './templates'
import type { PosterSettings } from './types'

test('applyTemplate keeps title, artist, paper and edge', () => {
  const current: PosterSettings = {
    ...DEFAULT_SETTINGS,
    title: 'Help',
    artist: 'The Beatles',
    paper: '50x70',
    edge: 'bleed',
    background: '#000000',
  }
  const next = applyTemplate('bold', current)
  expect(next).toEqual({ ...TEMPLATES.bold, template: 'bold', title: 'Help', artist: 'The Beatles', paper: '50x70', edge: 'bleed' })
})

test('minimal preset', () => {
  expect(TEMPLATES.minimal).toEqual({
    background: '#fbf9f4', textColor: '#1d1d1d', waveColor: '#1d1d1d', waveColor2: null,
    titleFont: 'serif', artistFont: 'serif-italic', waveStyle: 'bars', density: 120, mirrored: true,
  })
})

test('bold preset', () => {
  expect(TEMPLATES.bold).toEqual({
    background: '#14161f', textColor: '#ffffff', waveColor: '#ff6b6b', waveColor2: '#ffd166',
    titleFont: 'sans-heavy', artistFont: 'sans-light', waveStyle: 'bars', density: 80, mirrored: true,
  })
})

test('circular preset', () => {
  expect(TEMPLATES.circular).toEqual({
    background: '#e9efe8', textColor: '#2f4a3a', waveColor: '#2f4a3a', waveColor2: null,
    titleFont: 'sans-light', artistFont: 'sans-light', waveStyle: 'radial', density: 160, mirrored: false,
  })
})

test('default settings: minimal, A3, frame, empty text', () => {
  expect(DEFAULT_SETTINGS).toEqual({ ...TEMPLATES.minimal, template: 'minimal', title: '', artist: '', paper: 'A3', edge: 'frame' })
})
