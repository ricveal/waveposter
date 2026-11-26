import '../fonts/fonts.css'
import './app.css'
import { Controls } from './Controls'
import { DropZone } from './DropZone'
import { Preview } from './Preview'
import { usePoster } from './usePoster'

export default function App() {
  const { settings, peaks, measure, error, loadFile, update, chooseTemplate } = usePoster()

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
          onExport={() => undefined}
        />
        {error && <p role="alert">{error}</p>}
      </aside>
      <main>
        <Preview settings={settings} peaks={peaks} measure={measure} />
      </main>
    </DropZone>
  )
}
