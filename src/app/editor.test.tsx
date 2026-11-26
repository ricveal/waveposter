import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import App from './App'
import { decodeAudioFile } from '../audio/decode'
import { fakeMeasure } from '../test/fakeMeasure'

vi.mock('../audio/decode', () => ({
  DECODE_ERROR: 'No se puede leer este archivo de audio',
  decodeAudioFile: vi.fn(),
  channelsOf: (buffer: { channels: Float32Array[] }) => buffer.channels,
}))
vi.mock('../export/pdf', () => ({ buildPdf: () => Promise.reject(new Error('svg2pdf failed')) }))
vi.mock('../fonts/measure', () => ({ loadMeasure: () => Promise.resolve(fakeMeasure) }))

const decode = vi.mocked(decodeAudioFile)
const song = new File(['x'], 'song.mp3', { type: 'audio/mpeg' })
const goodBuffer = { channels: [new Float32Array(4410).map((_, i) => Math.sin(i / 20))] } as unknown as AudioBuffer

async function loadSong() {
  await userEvent.upload(screen.getByLabelText('Elegir archivo'), song)
  await waitFor(() => expect(document.querySelector('main svg')).not.toBeNull())
}

beforeEach(() => {
  decode.mockReset()
  decode.mockResolvedValue(goodBuffer)
})

test('export disabled until a song is decoded', async () => {
  render(<App />)
  expect(screen.getByRole('button', { name: 'Exportar PDF' })).toBeDisabled()
  await loadSong()
  expect(screen.getByRole('button', { name: 'Exportar PDF' })).toBeEnabled()
})

test('a file that fails to decode shows the error and keeps the previous poster', async () => {
  render(<App />)
  await loadSong()
  decode.mockRejectedValueOnce(new Error('No se puede leer este archivo de audio'))
  await userEvent.upload(screen.getByLabelText('Elegir archivo'), new File(['?'], 'broken.m4a', { type: 'audio/mp4' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('No se puede leer este archivo de audio')
  expect(document.querySelector('main svg')).not.toBeNull()
  expect(screen.getByRole('button', { name: 'Exportar PDF' })).toBeEnabled()
})

test('choosing Bold resets colours to its preset but keeps the typed title', async () => {
  render(<App />)
  await userEvent.type(screen.getByLabelText('Título'), 'Help')
  await userEvent.click(screen.getByLabelText('Contundente'))
  expect(screen.getByLabelText('Fondo')).toHaveValue('#14161f')
  expect(screen.getByLabelText('Título')).toHaveValue('Help')
})

test('changing density re-renders without calling decode again', async () => {
  render(<App />)
  await loadSong()
  const before = document.querySelectorAll('main svg rect').length
  fireEvent.change(screen.getByLabelText('Densidad'), { target: { value: '40' } })
  expect(document.querySelectorAll('main svg rect').length).not.toBe(before)
  expect(decode).toHaveBeenCalledTimes(1)
})

test('a failed export shows an error', async () => {
  render(<App />)
  await loadSong()
  await userEvent.click(screen.getByRole('button', { name: 'Exportar PDF' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo exportar el PDF')
})
