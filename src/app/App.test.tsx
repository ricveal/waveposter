import { render, screen } from '@testing-library/react'
import App from './App'

test('shows the app name and the drop hint', () => {
  render(<App />)
  expect(screen.getByRole('heading', { name: 'waveposter' })).toBeInTheDocument()
  expect(screen.getByText(/Suelta un archivo de audio/)).toBeInTheDocument()
})
