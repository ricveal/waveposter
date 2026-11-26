import { FONTS, FONT_IDS } from '../fonts/fonts'
import type { Edge, FontId, PaperSize, PosterSettings, TemplateId, WaveStyle } from '../poster/types'

interface Props {
  settings: PosterSettings
  canExport: boolean
  onChange: (change: Partial<PosterSettings>) => void
  onTemplate: (id: TemplateId) => void
  onFile: (file: File) => void
  onExport: () => void
}

const TEMPLATE_LABELS: Record<TemplateId, string> = { minimal: 'Minimal', bold: 'Contundente', circular: 'Circular' }
const PAPER_LABELS: Record<PaperSize, string> = { A4: 'A4 (prueba)', A3: 'A3', A2: 'A2', '50x70': '50 × 70 cm' }
const EDGE_LABELS: Record<Edge, string> = { frame: 'Marco blanco', bleed: 'Sangrado para imprenta' }
const STYLE_LABELS: Record<WaveStyle, string> = { bars: 'Barras', line: 'Línea', radial: 'Radial' }
const DENSITY = { min: 40, max: 300 }

export function Controls({ settings: s, canExport, onChange, onTemplate, onFile, onExport }: Props) {
  return (
    <form className="controls" onSubmit={(e) => e.preventDefault()}>
      <label className="file">
        Elegir archivo
        <input
          type="file"
          accept="audio/*"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) {
              onFile(file)
            }
            e.target.value = ''
          }}
        />
      </label>

      <fieldset>
        <legend>Plantilla</legend>
        {(Object.keys(TEMPLATE_LABELS) as TemplateId[]).map((id) => (
          <label key={id}>
            <input type="radio" name="template" checked={s.template === id} onChange={() => onTemplate(id)} />
            {TEMPLATE_LABELS[id]}
          </label>
        ))}
      </fieldset>

      <label>
        Título
        <input value={s.title} onChange={(e) => onChange({ title: e.target.value })} />
      </label>
      <label>
        Artista
        <input value={s.artist} onChange={(e) => onChange({ artist: e.target.value })} />
      </label>

      <Select label="Tamaño" value={s.paper} options={PAPER_LABELS} onChange={(paper) => onChange({ paper })} />
      <Select label="Borde" value={s.edge} options={EDGE_LABELS} onChange={(edge) => onChange({ edge })} />

      <fieldset>
        <legend>Colores</legend>
        <Color label="Fondo" value={s.background} onChange={(background) => onChange({ background })} />
        <Color label="Texto" value={s.textColor} onChange={(textColor) => onChange({ textColor })} />
        <Color label="Onda" value={s.waveColor} onChange={(waveColor) => onChange({ waveColor })} />
        <label>
          <input
            type="checkbox"
            checked={s.waveColor2 !== null}
            onChange={(e) => onChange({ waveColor2: e.target.checked ? s.waveColor : null })}
          />
          Degradado
        </label>
        {s.waveColor2 !== null && (
          <Color label="Onda (2.º color)" value={s.waveColor2} onChange={(waveColor2) => onChange({ waveColor2 })} />
        )}
      </fieldset>

      <Select label="Fuente del título" value={s.titleFont} options={fontLabels()} onChange={(titleFont) => onChange({ titleFont })} />
      <Select label="Fuente del artista" value={s.artistFont} options={fontLabels()} onChange={(artistFont) => onChange({ artistFont })} />

      <fieldset>
        <legend>Onda</legend>
        <Select label="Estilo de onda" value={s.waveStyle} options={STYLE_LABELS} onChange={(waveStyle) => onChange({ waveStyle })} />
        <label>
          Densidad
          <input
            type="range"
            min={DENSITY.min}
            max={DENSITY.max}
            value={s.density}
            onChange={(e) => onChange({ density: Number(e.target.value) })}
          />
        </label>
        <label>
          <input type="checkbox" checked={s.mirrored} onChange={(e) => onChange({ mirrored: e.target.checked })} />
          Espejo
        </label>
      </fieldset>

      <button type="button" disabled={!canExport} onClick={onExport}>
        Exportar PDF
      </button>
    </form>
  )
}

function fontLabels(): Record<FontId, string> {
  return Object.fromEntries(FONT_IDS.map((id) => [id, FONTS[id].label])) as Record<FontId, string>
}

function Select<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: Record<T, string>; onChange: (v: T) => void }) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value as T)}>
        {(Object.keys(options) as T[]).map((key) => (
          <option key={key} value={key}>
            {options[key]}
          </option>
        ))}
      </select>
    </label>
  )
}

function Color({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label>
      {label}
      <input type="color" value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  )
}
