import type { Ref, SVGProps } from 'react'
import { FONTS } from '../fonts/fonts'
import type { Measure } from '../fonts/measure'
import { pageGeometry } from './geometry'
import { layoutPoster } from './layout'
import type { PosterSettings, Rect } from './types'
import { waveShape, type Spoke, type WaveShape } from './waveform'

interface Props {
  settings: PosterSettings
  peaks: number[]
  measure: Measure
  /** Preview only: dashed line where the print shop trims (bleed mode). */
  showTrim?: boolean
  svgRef?: Ref<SVGSVGElement>
}

const PAGE_WHITE = '#ffffff'
const GRADIENT_ID = 'wave-gradient'
// Same plain advances the measurer uses, so text fits identically everywhere.
// Tracked text sets its exact width with textLength (svg2pdf turns it into PDF
// character spacing; it ignores letter-spacing)
const TEXT_STYLE = { fontKerning: 'none', fontVariantLigatures: 'none' } as const

/** The poster in millimetres: used both as the preview and as the PDF source. */
export function PosterSvg({ settings, peaks, measure, showTrim = false, svgRef }: Props) {
  const g = pageGeometry(settings.paper, settings.edge)
  const layout = layoutPoster(settings, g, measure)
  const shape = waveShape(peaks, layout.waveArea, settings.waveStyle, settings.density, settings.mirrored)
  const waveFill = settings.waveColor2 ? `url(#${GRADIENT_ID})` : settings.waveColor
  const { w, h } = g.page

  return (
    <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${w} ${h}`} width={`${w}mm`} height={`${h}mm`}>
      {settings.waveColor2 && (
        <defs>
          <linearGradient id={GRADIENT_ID} gradientUnits="userSpaceOnUse" x1={layout.waveArea.x} y1={0} x2={layout.waveArea.x + layout.waveArea.w} y2={0}>
            <stop offset="0" stopColor={settings.waveColor} />
            <stop offset="1" stopColor={settings.waveColor2} />
          </linearGradient>
        </defs>
      )}

      <rect x={0} y={0} width={w} height={h} fill={PAGE_WHITE} />
      <RectEl rect={g.panel} fill={settings.background} />

      <Wave shape={shape} fill={waveFill} />

      {layout.lines.map((line, i) => (
        <text
          key={i}
          x={line.x}
          y={line.y}
          fontFamily={FONTS[line.font].family}
          fontSize={line.size}
          textLength={line.tracking ? line.width : undefined}
          lengthAdjust={line.tracking ? 'spacing' : undefined}
          fill={settings.textColor}
          style={TEXT_STYLE}
        >
          {line.text}
        </text>
      ))}

      {showTrim && settings.edge === 'bleed' && (
        <RectEl rect={g.trim} fill="none" stroke="#ff4d6d" strokeWidth={0.4} strokeDasharray="3 2" data-trim />
      )}
    </svg>
  )
}

function Wave({ shape, fill }: { shape: WaveShape; fill: string }) {
  if (shape.kind === 'rects') {
    return (
      <g fill={fill}>
        {shape.rects.map((r, i) => (
          <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} rx={r.w / 2} />
        ))}
      </g>
    )
  }
  if (shape.kind === 'path') {
    return <path d={shape.d} fill={fill} />
  }
  // Filled capsules, not stroked lines: svg2pdf can't paint a gradient stroke
  return (
    <g fill={fill} data-wave>
      {shape.spokes.map((s, i) => (
        <path key={i} d={capsulePath(s, shape.width / 2)} />
      ))}
    </g>
  )
}

/** A line segment with round ends, as a closed outline of the given half-width. */
function capsulePath(s: Spoke, r: number): string {
  const angle = Math.atan2(s.y2 - s.y1, s.x2 - s.x1)
  const nx = -Math.sin(angle) * r
  const ny = Math.cos(angle) * r
  const p = (x: number, y: number) => `${x.toFixed(3)} ${y.toFixed(3)}`
  return (
    `M${p(s.x1 + nx, s.y1 + ny)} L${p(s.x2 + nx, s.y2 + ny)} ` +
    `A${r} ${r} 0 0 0 ${p(s.x2 - nx, s.y2 - ny)} L${p(s.x1 - nx, s.y1 - ny)} ` +
    `A${r} ${r} 0 0 0 ${p(s.x1 + nx, s.y1 + ny)} Z`
  )
}

function RectEl({ rect: r, ...rest }: { rect: Rect } & Omit<SVGProps<SVGRectElement>, 'ref'> & { 'data-trim'?: boolean }) {
  return <rect x={r.x} y={r.y} width={r.w} height={r.h} {...rest} />
}
