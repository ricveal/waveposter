import { render, screen } from '@testing-library/react'
import { vi } from 'vitest'
import App from './App'
import { fakeMeasure } from '../test/fakeMeasure'

vi.mock('../fonts/measure', () => ({ loadMeasure: () => Promise.resolve(fakeMeasure) }))

test('shows the app name and the drop hint', () => {
  render(<App />)
  expect(screen.getByRole('heading', { name: 'waveposter' })).toBeInTheDocument()
  expect(screen.getByText(/Suelta un archivo de audio/)).toBeInTheDocument()
})
