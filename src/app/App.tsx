import { useRef } from 'react'
import '../fonts/fonts.css'
import './app.css'
import { Controls } from './Controls'
import { DropZone } from './DropZone'
import { Preview } from './Preview'
import { usePoster } from './usePoster'
import { pdfFileName } from '../export/fileName'
import { downloadPdf } from '../export/download'
import { pageGeometry } from '../poster/geometry'

const EXPORT_ERROR = 'No se pudo exportar el PDF'

export default function App() {
  const { settings, peaks, measure, error, setError, loadFile, update, chooseTemplate } = usePoster()
  const svgRef = useRef<SVGSVGElement>(null)

  async function exportPdf() {
    if (!svgRef.current) {
      return
    }
    const { page } = pageGeometry(settings.paper, settings.edge)
    try {
      // Loaded on demand: the PDF libraries are large and only needed here
      const { buildPdf } = await import('../export/pdf')
      downloadPdf(await buildPdf(svgRef.current, page), pdfFileName(settings.title, settings.artist))
      setError(null)
    } catch {
      setError(EXPORT_ERROR)
    }
  }

  return (
    <DropZone onFile={loadFile}>
      <aside>
        <h1>waveposter</h1>
        <Controls
          settings={settings}
          canExport={peaks !== null && measure !== null}
          onChange={update}
          onTemplate={chooseTemplate}
          onFile={loadFile}
          onExport={() => void exportPdf()}
        />
        {error && <p role="alert">{error}</p>}
      </aside>
      <main>
        <Preview settings={settings} peaks={peaks} measure={measure} svgRef={svgRef} />
      </main>
    </DropZone>
  )
}
