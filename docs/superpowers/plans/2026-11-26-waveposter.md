# waveposter Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A local browser editor that turns a dropped song into a print-ready vector PDF poster (waveform + title + artist) from three templates.

**Architecture:** Pure functions do the work — audio → peaks, settings → page geometry → layout (text fitted with a font measurer) → waveform shapes — and one React `<PosterSvg>` renders them in millimetres. The same SVG is the preview and the export source (`svg2pdf.js` + `jsPDF`, bundled fonts embedded), so preview and PDF match.

**Tech Stack:** TypeScript, React 18, Vite, pnpm, Vitest + Testing Library (jsdom), Playwright (one end-to-end export test), opentype.js (text measuring), jsPDF + svg2pdf.js.

**Spec:** `docs/superpowers/specs/2026-11-26-waveposter-design.md` (mockups in `docs/mockups/`).

## Global Constraints

- Runs with `pnpm install && pnpm dev`; Node 22 and pnpm from mise (`~/code/side-projects/.tool-versions`). Nothing installed globally.
- No network at runtime: fonts are files in the repo (SIL OFL), no CDN. The song never leaves the browser.
- Current Chrome and Safari on macOS.
- Units: all poster geometry in millimetres; SVG `viewBox` in mm.
- Paper sizes (portrait, mm): A4 210×297, A3 297×420, A2 420×594, 50×70 500×700.
- Edge modes: `frame` (default) — white margin = 6.5 % of the paper's short side around the coloured panel; `bleed` — page 3 mm larger per side, coloured panel = whole page. In both, text and waveform stay in `content`: the panel (frame) or the trim (bleed) inset by 5 % of the short side.
- Fonts cover Latin Extended (áéíóúüñç and capitals).
- Out of v1: extra text, song fragment, saving designs, crop marks, tag prefill.
- Commits: personal identity already in `.git/config`, unsigned, no remote. Commit messages per the user's style (imperative, capitalised, ≤ 50-char subject).

## Review Focus

1. Unsupported or corrupt file (a `.txt`, a DRM `.m4a`) → visible error, previous poster kept, app still usable (Task 8 test).
2. Silent or mono audio → flat but valid waveform, no `NaN` in SVG (Task 2 test).
3. Accented titles (Canción, Ñandú, Çava) → every glyph exists in every bundled font (Task 4 test).
4. Switching paper size or edge on a finished design → text and waveform stay inside the content area for every template × size × edge (Task 5 test).
5. Letter-spaced titles (Minimal, Circular) must keep their spacing in the PDF, not only the preview (Task 9 check).

---

### Task 1: Project scaffold

**Files:** Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.tsx`, `src/app/App.tsx`, `src/app/App.test.tsx`, `README.md`

- [ ] **Step 1:** `pnpm create vite . --template react-ts` (keep existing `docs/`, `.gitignore`), add `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom`. Scripts: `dev`, `build`, `test` (`vitest run`), `e2e` (added in Task 9). Vitest environment `jsdom`.
- [ ] **Step 2: Failing test** `App.test.tsx`: renders heading text `waveposter` and the drop hint `Suelta un archivo de audio`.
- [ ] **Step 3:** `pnpm test` → FAIL. **Step 4:** Replace the template App with a minimal shell showing both texts. `pnpm test` → PASS; `pnpm build` → succeeds.
- [ ] **Step 5:** README: what it is, `pnpm install && pnpm dev`, `pnpm test`. Commit "Scaffold Vite React app".

### Task 2: Audio decoding and peaks

**Files:** Create: `src/audio/peaks.ts`, `src/audio/decode.ts`, `src/audio/peaks.test.ts`

**Interfaces — Produces:**
- `computePeaks(channels: Float32Array[], buckets: number): number[]` — mono mix (mean of channels), per bucket the max absolute sample, normalised so the max is 1; all zeros when silent; length always `buckets`.
- `decodeAudioFile(file: File): Promise<AudioBuffer>` — `file.arrayBuffer()` → `new AudioContext().decodeAudioData`; rejects with `Error('No se puede leer este archivo de audio')` on failure.
- `channelsOf(buffer: AudioBuffer): Float32Array[]`.

- [ ] **Step 1: Failing tests** (`peaks.test.ts`, synthetic arrays):
  - `returns exactly N buckets` (N=100 from 10 000 samples, and N=50 from 20 samples → still 50).
  - `normalises the loudest bucket to 1`.
  - `quiet intro lower than loud section`: 1 s at amplitude 0.1 then 1 s at 0.8 → mean of first half < 0.25 × mean of second half.
  - `mixes stereo to mono`: L = +0.5, R = −0.5 everywhere → all zeros.
  - `silence gives zeros, no NaN`.
  - `mono input works` (one channel).
  - `10-minute stereo track under 1.5 s` (2 × 26 460 000 samples, 1000 buckets).
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. `decode.ts` has no unit test (browser API); Task 8 and 9 exercise it.
- [ ] **Step 5:** Commit "Compute waveform peaks from decoded audio".

### Task 3: Settings, templates and page geometry

**Files:** Create: `src/poster/types.ts`, `src/poster/templates.ts`, `src/poster/geometry.ts`, `src/poster/templates.test.ts`, `src/poster/geometry.test.ts`

**Interfaces — Produces:**
```ts
type PaperSize = 'A4' | 'A3' | 'A2' | '50x70'
type Edge = 'frame' | 'bleed'
type WaveStyle = 'bars' | 'line' | 'radial'
type TemplateId = 'minimal' | 'bold' | 'circular'
type FontId = 'serif' | 'serif-italic' | 'sans-heavy' | 'sans-light'
interface Rect { x: number; y: number; w: number; h: number }      // mm
interface PosterSettings {
  template: TemplateId; title: string; artist: string
  paper: PaperSize; edge: Edge
  background: string; textColor: string
  waveColor: string; waveColor2: string | null   // null = solid
  titleFont: FontId; artistFont: FontId
  waveStyle: WaveStyle; density: number; mirrored: boolean
}
const PAPER_MM: Record<PaperSize, { w: number; h: number }>
const BLEED_MM = 3, FRAME_RATIO = 0.065, SAFE_RATIO = 0.05
interface PageGeometry { page: Rect; trim: Rect; panel: Rect; content: Rect }  // page includes bleed; panel = coloured area
pageGeometry(paper: PaperSize, edge: Edge): PageGeometry
TEMPLATES: Record<TemplateId, Omit<PosterSettings, 'title'|'artist'|'paper'|'edge'>>
applyTemplate(id: TemplateId, current: PosterSettings): PosterSettings  // keeps title, artist, paper, edge
DEFAULT_SETTINGS: PosterSettings  // minimal, A3, frame, empty title/artist
```
Template presets (from `docs/mockups/estilo-poster.html`):

| | background | text | wave / wave2 | titleFont / artistFont | style | density | mirrored |
|---|---|---|---|---|---|---|---|
| minimal | `#fbf9f4` | `#1d1d1d` | `#1d1d1d` / null | serif / serif-italic | bars | 120 | true |
| bold | `#14161f` | `#ffffff` | `#ff6b6b` / `#ffd166` | sans-heavy / sans-light | bars | 80 | true |
| circular | `#e9efe8` | `#2f4a3a` | `#2f4a3a` / null | sans-light / sans-light | radial | 160 | false |

- [ ] **Step 1: Failing tests:**
  - `A3 frame`: page = trim = {0,0,297,420}; panel = {19.305, 19.305, 258.39, 381.39}; content = {34.155, 34.155, 228.69, 351.69}.
  - `A3 bleed`: page {0,0,303,426}; trim {3,3,297,420}; panel = page; content = {17.85, 17.85, 267.3, 390.3}.
  - `50x70 frame`: panel inset 32.5, content inset 57.5.
  - `applyTemplate keeps title, artist, paper and edge` and sets every preset field of the table.
  - `each template preset matches the table` (one assertion per row).
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5:** Commit "Add poster settings, templates and page geometry".

### Task 4: Bundled fonts and text measuring

**Files:** Create: `src/fonts/*.ttf`, `src/fonts/OFL.txt`, `src/fonts/fonts.ts`, `src/fonts/measure.ts`, `src/fonts/fonts.test.ts`, `src/fonts/fonts.css`

**Interfaces — Produces:**
- `FONTS: Record<FontId, { family: string; file: string /* imported URL */; pdfName: string; weight: number; style: 'normal'|'italic' }>` — static TTFs: Playfair Display Regular (`serif`), Playfair Display Italic (`serif-italic`), Inter ExtraBold (`sans-heavy`), Inter Light (`sans-light`). `family` is identical in the CSS `@font-face`, the SVG `font-family`, and jsPDF's registered name.
- `type Measure = (text: string, font: FontId, sizeMm: number, trackingEm?: number) => number` (width in mm, advance widths + kerning from opentype.js, plus `trackingEm × size × (chars − 1)`).
- `loadMeasure(): Promise<Measure>` — parses all four TTFs once.

- [ ] **Step 1:** Download the four static TTFs from the fonts' official Google Fonts GitHub releases into `src/fonts/` with the OFL licence text.
- [ ] **Step 2: Failing tests** (Node reads the TTFs from disk with opentype.js):
  - `every bundled font has every glyph of "áéíóúüñçÁÉÍÓÚÜÑÇàèòïß"` (no `.notdef`).
  - `measure grows linearly with size` (width at 20 mm = 2 × width at 10 mm, ±0.01).
  - `tracking adds space between characters` ("ABC", tracking 0.1, size 10 → +2 mm).
- [ ] **Step 3:** FAIL. **Step 4:** Implement `fonts.ts`, `measure.ts`, `fonts.css`. **Step 5:** PASS; commit "Bundle open-licence fonts and a text measurer".

### Task 5: Composition and text fitting

**Files:** Create: `src/poster/layout.ts`, `src/poster/textFit.ts`, `src/poster/layout.test.ts`, `src/poster/textFit.test.ts`

**Interfaces:**
- Consumes: `PosterSettings`, `PageGeometry`, `Measure` (Tasks 3–4).
- Produces:
```ts
interface TextLine { text: string; x: number; y: number /* baseline */; size: number; font: FontId; tracking: number }
interface PosterLayout { waveArea: Rect; lines: TextLine[] }
layoutPoster(s: PosterSettings, g: PageGeometry, measure: Measure): PosterLayout
fitOneLine(text, font, maxW, maxSize, tracking, measure): number            // size in mm
splitBalanced(text: string): [string] | [string, string]                    // word boundary, min max-line length
```
Text lines carry an explicit left `x` (no `text-anchor`), so preview and PDF position identically. Composition per template, as fractions of `content` (c):

| | waveArea | title | artist |
|---|---|---|---|
| minimal | x c+8 % w, w 84 %; centred at 40 % h; h 18 % h | centred, one line, max size 5.5 % of c.w, tracking 0.08, baseline 70 % h, uppercase | centred, 0.55 × title size, baseline title + 1.6 × artist size |
| bold | full c.w; y 50 %–90 % h | left 8 %, top 8 %, up to two balanced lines, max size 11 % c.w, max width 84 % c.w, uppercase | left, 0.32 × title size, below the last title line |
| circular | square, side min(0.8 c.w, 0.6 c.h), centred horizontally, top 10 % h | centred, one line, max size 4.5 % c.w, tracking 0.15, baseline 82 % h, uppercase | centred, 0.6 × title size, tracking 0.15, below title |

Empty title or artist → no line for it. Sizes never fall below 40 % of their max; if still too wide at the floor, the text is truncated with "…" (word-level) — only then.

- [ ] **Step 1: Failing tests** (fake `Measure` = chars × size × 0.6, plus tracking):
  - `splitBalanced("Bohemian Rhapsody")` → `["Bohemian","Rhapsody"]`; one word → one line; `"A Day in the Life"` → two lines whose lengths differ by ≤ 4 chars.
  - `fitOneLine` shrinks a 60-char title to fit maxW; never exceeds maxSize.
  - `bold uses two lines for "Bohemian Rhapsody"`, one for "Help".
  - `empty artist produces no artist line`.
  - **Review Focus 4:** for each template × paper × edge (36 combinations) with title "Supercalifragilisticoespialidoso de la vida" and artist "Los Planetas": every line's [x, x+width] and waveArea lie inside `content`.
  - `circular waveArea is square`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5:** Commit "Lay out posters and fit text to the page".

### Task 6: Waveform shapes

**Files:** Create: `src/poster/waveform.ts`, `src/poster/waveform.test.ts`

**Interfaces — Produces:**
```ts
type WaveShape =
  | { kind: 'rects'; rects: Rect[] }                      // bars
  | { kind: 'path'; d: string }                           // line (closed, filled)
  | { kind: 'spokes'; cx: number; cy: number; spokes: { x1: number; y1: number; x2: number; y2: number }[]; width: number }
resample(peaks: number[], n: number): number[]
waveShape(peaks: number[], area: Rect, style: WaveStyle, density: number, mirrored: boolean): WaveShape
```
Bars: `density` bars, bar width 55 % of the slot, min height 1.5 % of area.h (so silence is visible as a thin line); mirrored → centred on the middle line, else grown from the bottom. Line: closed path through the top envelope (and bottom mirror when mirrored). Radial: `density` spokes, inner radius 45 % of the largest circle in `area`, outer = inner + peak × (radius − inner); stroke width from circumference/density × 0.55.

- [ ] **Step 1: Failing tests:** `bars: density rects, all inside area`; `bars mirrored are symmetric about the middle`; `silent peaks give minimum-height bars, no NaN in any number`; `line path starts with M and ends with Z`; `radial spokes all within the largest circle of a non-square area`; `resample to more points than peaks keeps length n`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5:** Commit "Draw waveform as bars, line or radial spokes".

### Task 7: Poster SVG component

**Files:** Create: `src/poster/PosterSvg.tsx`, `src/poster/PosterSvg.test.tsx`

**Interfaces:**
- Consumes: Tasks 3, 5, 6.
- Produces: `PosterSvg(props: { settings: PosterSettings; peaks: number[]; measure: Measure; showTrim?: boolean; svgRef?: Ref<SVGSVGElement> })` — `<svg>` with `width/height` in `mm`, `viewBox` = page; a white rect over the page, then a rect in `background` at `panel` (whole page in bleed mode). Gradient via `<linearGradient>` (left→right) when `waveColor2`. Text as `<text>` per `TextLine` with `font-family`, `font-size`, `letter-spacing` (em × size, in mm), `fill`. `showTrim` draws a dashed trim rectangle (preview only, never exported).

- [ ] **Step 1: Failing tests** (jsdom, fake measure, flat peaks):
  - `A3 viewBox is "0 0 297 420", width "297mm"`; bleed → `"0 0 303 426"`.
  - `frame: white page and coloured rect at panel`; `bleed: coloured rect covers the page`.
  - `gradient defined only when waveColor2 is set`.
  - `one <text> per layout line, uppercase title`.
  - `trim rectangle only with showTrim and bleed`.
  - `no "NaN" anywhere in the markup` (silent peaks).
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5:** Commit "Render the poster as an SVG in millimetres".

### Task 8: Editor UI

**Files:** Create: `src/app/usePoster.ts`, `src/app/DropZone.tsx`, `src/app/Controls.tsx`, `src/app/Preview.tsx`, `src/app/editor.test.tsx`, `src/app/app.css`; Modify: `src/app/App.tsx`

**Interfaces:** Consumes Tasks 2–7. Produces the editor of the spec's flow sketch: left panel (template radio, title, artist, paper, edge, background/text/wave colours + "degradado" toggle with second colour, title font, artist font, wave style, density slider 40–300, mirrored checkbox, "Exportar PDF" — disabled until a song is loaded); right: preview scaled to fit, `showTrim` when edge is bleed; drop anywhere on the window or a file picker. Changing settings never re-decodes. A file that fails to decode shows `No se puede leer este archivo de audio` and keeps the current song and poster. Labels in Spanish.

- [ ] **Step 1: Failing tests** (Testing Library; `decodeAudioFile` mocked via `vi.mock`):
  - `export disabled until a song is decoded`.
  - **Review Focus 1:** `a file that fails to decode shows the error and keeps the previous poster` (first a good mock buffer, then a rejecting one → previous SVG still present, error visible).
  - `choosing Bold resets colours to its preset but keeps the typed title`.
  - `changing density re-renders without calling decode again` (decode mock called once).
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS; `pnpm dev`, drop a real MP3, check each template by eye. **Step 5:** Commit "Add the poster editor".

### Task 9: PDF export

**Files:** Create: `src/export/pdf.ts`, `src/export/fileName.ts`, `src/export/fileName.test.ts`, `e2e/export.spec.ts`, `playwright.config.ts`; Modify: `src/app/Controls.tsx` (wire the button), `package.json` (`e2e` script)

**Interfaces — Produces:**
- `pdfFileName(title: string, artist: string): string` — `"<title> - <artist>.pdf"`, characters `/\:*?"<>|` removed, accents kept, missing parts dropped, both empty → `"waveposter.pdf"`.
- `buildPdf(svg: SVGSVGElement, page: Rect): Promise<Blob>` — jsPDF portrait, `format: [page.w, page.h]`, unit mm; register each bundled TTF (`addFileToVFS` + `addFont` under its `family`); `svg2pdf(svg, doc, { x: 0, y: 0, width: page.w, height: page.h })`; the export SVG is rendered without `showTrim`.
- `downloadPdf(blob: Blob, name: string): void`.

- [ ] **Step 1: Failing unit tests** `fileName.test.ts`: `"Bohemian Rhapsody","Queen"` → `"Bohemian Rhapsody - Queen.pdf"`; `"AC/DC: T.N.T."` loses `/` and `:`; `"Canción",""` → `"Canción.pdf"`; both empty → `"waveposter.pdf"`.
- [ ] **Step 2: Failing e2e** `e2e/export.spec.ts` (Playwright Chromium; `pnpm exec playwright install chromium`): generate a 4-s WAV in the test (2 s at 0.1, 2 s at 0.8, 44.1 kHz), `setInputFiles` on the picker, type title "Canción del Ñandú", artist "Queen", paper A3, edge frame, click "Exportar PDF", read the download:
  - file name `Canción del Ñandú - Queen.pdf`;
  - MediaBox width × height = 841.89 × 1190.55 pt ± 0.1 (A3);
  - contains `/FontFile2` (embedded TTF) and no `/Subtype /Image` (vector only);
  - **Review Focus 5:** with template Minimal, the content stream contains a non-zero `Tc` operator (letter spacing kept). If svg2pdf drops `letter-spacing`, emit tracked text as per-glyph `x` positions in `PosterSvg` and keep this check green.
  - repeat with edge bleed → MediaBox 858.90 × 1207.56 pt ± 0.1 (303×426 mm).
- [ ] **Step 3:** FAIL. **Step 4:** Implement. **Step 5:** `pnpm test` and `pnpm e2e` → PASS; open the exported PDF in Preview, zoom to 800 % on a bar edge and a letter: crisp. **Step 6:** Commit "Export the poster as a vector PDF".
