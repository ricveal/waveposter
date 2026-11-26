import type { Ref } from 'react'
import type { Measure } from '../fonts/measure'
import { PosterSvg } from '../poster/PosterSvg'
import type { PosterSettings } from '../poster/types'

interface Props {
  settings: PosterSettings
  peaks: number[] | null
  measure: Measure | null
  svgRef?: Ref<SVGSVGElement>
}

export function Preview({ settings, peaks, measure, svgRef }: Props) {
  if (!peaks || !measure) {
    return <p className="hint">Suelta un archivo de audio para empezar.</p>
  }
  return (
    <div className="preview">
      <PosterSvg settings={settings} peaks={peaks} measure={measure} showTrim svgRef={svgRef} />
    </div>
  )
}
