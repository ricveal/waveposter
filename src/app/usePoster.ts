import { useCallback, useEffect, useState } from 'react'
import { channelsOf, decodeAudioFile } from '../audio/decode'
import { computePeaks } from '../audio/peaks'
import { loadMeasure, type Measure } from '../fonts/measure'
import { applyTemplate, DEFAULT_SETTINGS } from '../poster/templates'
import type { PosterSettings, TemplateId } from '../poster/types'

/** Enough detail for the densest waveform; computed once per song. */
const PEAK_BUCKETS = 2000
const FONTS_ERROR = 'No se pudieron cargar las fuentes'

export function usePoster() {
  const [settings, setSettings] = useState<PosterSettings>(DEFAULT_SETTINGS)
  const [peaks, setPeaks] = useState<number[] | null>(null)
  const [measure, setMeasure] = useState<Measure | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Fonts are parsed once to measure text exactly as the PDF will set it
  useEffect(() => {
    loadMeasure()
      .then((m) => setMeasure(() => m))
      .catch(() => setError(FONTS_ERROR))
  }, [])

  // A file that can't be decoded leaves the current song and poster untouched
  const loadFile = useCallback(async (file: File) => {
    try {
      const buffer = await decodeAudioFile(file)
      setPeaks(computePeaks(channelsOf(buffer), PEAK_BUCKETS))
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }, [])

  const update = useCallback((change: Partial<PosterSettings>) => {
    setSettings((s) => ({ ...s, ...change }))
  }, [])

  const chooseTemplate = useCallback((id: TemplateId) => {
    setSettings((s) => applyTemplate(id, s))
  }, [])

  return { settings, peaks, measure, error, setError, loadFile, update, chooseTemplate }
}
