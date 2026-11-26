import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'

const RATE = 44100
const MM_TO_PT = 72 / 25.4

// 4-s mono WAV: 2 s quiet, 2 s loud
function wav(): Buffer {
  const samples = 4 * RATE
  const data = Buffer.alloc(samples * 2)
  for (let i = 0; i < samples; i++) {
    const amplitude = i < 2 * RATE ? 0.1 : 0.8
    data.writeInt16LE(Math.round(Math.sin(i / 10) * amplitude * 32767), i * 2)
  }
  const header = Buffer.alloc(44)
  header.write('RIFF', 0)
  header.writeUInt32LE(36 + data.length, 4)
  header.write('WAVEfmt ', 8)
  header.writeUInt32LE(16, 16)
  header.writeUInt16LE(1, 20)
  header.writeUInt16LE(1, 22)
  header.writeUInt32LE(RATE, 24)
  header.writeUInt32LE(RATE * 2, 28)
  header.writeUInt16LE(2, 32)
  header.writeUInt16LE(16, 34)
  header.write('data', 36)
  header.writeUInt32LE(data.length, 40)
  return Buffer.concat([header, data])
}

async function exportPdf(page: Page): Promise<{ name: string; pdf: string }> {
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Exportar PDF' }).click()
  const file = await download
  return { name: file.suggestedFilename(), pdf: (await readFile(await file.path())).toString('latin1') }
}

function mediaBox(pdf: string): [number, number] {
  const m = pdf.match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/)
  if (!m) {
    throw new Error('no MediaBox')
  }
  return [Number(m[1]), Number(m[2])]
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.locator('input[type=file]').setInputFiles({ name: 'song.wav', mimeType: 'audio/wav', buffer: wav() })
  await expect(page.locator('main svg')).toBeVisible()
  await page.getByLabel('Título', { exact: true }).fill('Canción del Ñandú')
  await page.getByLabel('Artista', { exact: true }).fill('Queen')
})

test('exports an A3 vector PDF with embedded fonts and letter spacing', async ({ page }) => {
  const { name, pdf } = await exportPdf(page)
  expect(name).toBe('Canción del Ñandú - Queen.pdf')

  const [w, h] = mediaBox(pdf)
  expect(w).toBeCloseTo(297 * MM_TO_PT, 1)
  expect(h).toBeCloseTo(420 * MM_TO_PT, 1)
  expect(pdf).toContain('/FontFile2')
  expect(pdf).not.toContain('/Subtype /Image')
  // Minimal tracks its title: the spacing must reach the PDF
  expect(pdf).toMatch(/[1-9][\d.]* Tc/)
})

test('bleed adds 3 mm per side', async ({ page }) => {
  await page.getByLabel('Borde').selectOption('bleed')
  const [w, h] = mediaBox((await exportPdf(page)).pdf)
  expect(w).toBeCloseTo(303 * MM_TO_PT, 1)
  expect(h).toBeCloseTo(426 * MM_TO_PT, 1)
})
