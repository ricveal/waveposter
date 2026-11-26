const FALLBACK = 'waveposter.pdf'
const FORBIDDEN = /[/\\:*?"<>|]/g

/** "<title> - <artist>.pdf", without characters file systems reject. */
export function pdfFileName(title: string, artist: string): string {
  const parts = [title, artist].map((p) => p.replace(FORBIDDEN, '').trim()).filter(Boolean)
  if (parts.length === 0) {
    return FALLBACK
  }
  return `${parts.join(' - ')}.pdf`
}
