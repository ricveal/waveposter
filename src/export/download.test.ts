import { vi } from 'vitest'
import { downloadPdf } from './download'

test('the blob URL is revoked only after the download has started', () => {
  vi.useFakeTimers()
  const revoke = vi.fn()
  URL.createObjectURL = vi.fn(() => 'blob:poster')
  URL.revokeObjectURL = revoke
  HTMLAnchorElement.prototype.click = vi.fn()

  downloadPdf(new Blob(['%PDF']), 'poster.pdf')
  expect(revoke).not.toHaveBeenCalled()
  vi.runAllTimers()
  expect(revoke).toHaveBeenCalledWith('blob:poster')
  vi.useRealTimers()
})
