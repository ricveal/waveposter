import interExtraBold from './Inter-ExtraBold.ttf?url'
import interLight from './Inter-Light.ttf?url'
import playfairItalic from './PlayfairDisplay-Italic.ttf?url'
import playfairRegular from './PlayfairDisplay-Regular.ttf?url'
import type { FontId } from '../poster/types'

export interface BundledFont {
  /** Same name in the CSS @font-face, the SVG font-family and jsPDF. */
  family: string
  label: string
  fileName: string
  url: string
}

/** Open-licence (SIL OFL) fonts shipped with the app: no network at runtime. */
export const FONTS: Record<FontId, BundledFont> = {
  serif: { family: 'WP Playfair', label: 'Serif', fileName: 'PlayfairDisplay-Regular.ttf', url: playfairRegular },
  'serif-italic': { family: 'WP Playfair Italic', label: 'Serif cursiva', fileName: 'PlayfairDisplay-Italic.ttf', url: playfairItalic },
  'sans-heavy': { family: 'WP Inter Heavy', label: 'Sans gruesa', fileName: 'Inter-ExtraBold.ttf', url: interExtraBold },
  'sans-light': { family: 'WP Inter Light', label: 'Sans fina', fileName: 'Inter-Light.ttf', url: interLight },
}

export const FONT_IDS = Object.keys(FONTS) as FontId[]
