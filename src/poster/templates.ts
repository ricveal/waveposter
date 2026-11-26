import type { PosterSettings, TemplateId, TemplatePreset } from './types'

/** Starting points from docs/mockups/estilo-poster.html. */
export const TEMPLATES: Record<TemplateId, TemplatePreset> = {
  minimal: {
    background: '#fbf9f4',
    textColor: '#1d1d1d',
    waveColor: '#1d1d1d',
    waveColor2: null,
    titleFont: 'serif',
    artistFont: 'serif-italic',
    waveStyle: 'bars',
    density: 120,
    mirrored: true,
  },
  bold: {
    background: '#14161f',
    textColor: '#ffffff',
    waveColor: '#ff6b6b',
    waveColor2: '#ffd166',
    titleFont: 'sans-heavy',
    artistFont: 'sans-light',
    waveStyle: 'bars',
    density: 80,
    mirrored: true,
  },
  circular: {
    background: '#e9efe8',
    textColor: '#2f4a3a',
    waveColor: '#2f4a3a',
    waveColor2: null,
    titleFont: 'sans-light',
    artistFont: 'sans-light',
    waveStyle: 'radial',
    density: 160,
    mirrored: false,
  },
}

/** Reset every preset field to the template's, keeping the user's text and paper. */
export function applyTemplate(id: TemplateId, current: PosterSettings): PosterSettings {
  return { ...current, ...TEMPLATES[id], template: id }
}

export const DEFAULT_SETTINGS: PosterSettings = {
  ...TEMPLATES.minimal,
  template: 'minimal',
  title: '',
  artist: '',
  paper: 'A3',
  edge: 'frame',
}
