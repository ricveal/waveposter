/** Give the browser time to start the download before the blob URL goes (Safari cancels it otherwise). */
const REVOKE_DELAY_MS = 1000

export function downloadPdf(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), REVOKE_DELAY_MS)
}
