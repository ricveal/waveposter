export type PaperSize = 'A4' | 'A3' | 'A2' | '50x70'
export type Edge = 'frame' | 'bleed'
export type WaveStyle = 'bars' | 'line' | 'radial'
export type TemplateId = 'minimal' | 'bold' | 'circular'
export type FontId = 'serif' | 'serif-italic' | 'sans-heavy' | 'sans-light'

/** Rectangle in millimetres. */
export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export interface PosterSettings {
  template: TemplateId
  title: string
  artist: string
  paper: PaperSize
  edge: Edge
  background: string
  textColor: string
  waveColor: string
  /** Second gradient stop; null = solid waveColor. */
  waveColor2: string | null
  titleFont: FontId
  artistFont: FontId
  waveStyle: WaveStyle
  density: number
  mirrored: boolean
}

/** What a template sets: everything except the user's text and paper choice. */
export type TemplatePreset = Omit<PosterSettings, 'template' | 'title' | 'artist' | 'paper' | 'edge'>
