# waveposter — design

*2026-11-26. Personal side project.*

## Intent

Turn a song into a printed poster: its waveform plus the title and artist.
The posters are printed to give as gifts or to hang at home, so each one may
look different (the recipient's colours, a different style), and the output
must be print quality at poster sizes.

The user once considered BBC's `audiowaveform` (native C++ tool) for this and
dropped it: the project must use their standard languages (TypeScript) and no
global native tools.

## Goals

- A local editor in the browser: drop an audio file, see the poster live,
  tweak it, export a PDF ready for a print shop.
- Three starting templates the user liked, all of which ship in v1 (mockups
  in `docs/mockups/estilo-poster.html`, open it in a browser): **Minimal**, **Bold**, **Circular**.
- Everything editable on top of the chosen template: colours, font, waveform
  style and density, title, artist, paper size.
- Vector PDF at the exact paper size, fonts embedded.

## Non-goals (v1)

- Any text other than title and artist (no date, lyrics, dedication, QR).
- Picking a fragment of the song: the waveform is always the whole track.
- Saving or reopening a design; batch generation; a CLI.
- Crop marks.
- Hosting it anywhere: it runs on the user's machine only.

## Anti-goals (failure even if it "works")

- A raster export (PNG inside a PDF) or anything that pixelates at 50×70 cm.
- The PDF looking different from the preview (other font, shifted layout).
- Needing a network connection at runtime, or the song leaving the machine.
- Needing anything installed globally beyond Node.

## Constraints

- TypeScript, React, Vite. Runs with `pnpm install && pnpm dev`; Node 22 and
  pnpm from mise, as pinned by `~/code/side-projects/.tool-versions`.
- Browsers: current Chrome and Safari on macOS.
- Location: `~/code/side-projects/waveposter`, its own git repo, no remote.
  Personal identity copied from `~/dotfiles/.git/config` into the repo's
  `.git/config` (the global git config refuses to commit without one by
  design), unsigned commits.
- Fonts bundled in the repo (open licences, e.g. SIL OFL), no web font CDN.

## Approaches considered

- **A. Browser only** ← chosen. Web Audio `decodeAudioData` decodes the file
  (MP3, WAV, FLAC, M4A/AAC, OGG where the browser supports it); the poster is
  an SVG; export with `svg2pdf.js` + `jsPDF`, fonts embedded. One language, no
  install, preview and export come from the same SVG.
- **B. Browser UI + Python backend** (FastAPI, ffmpeg, Cairo). Slightly more
  faithful typography, but two processes and two languages for nothing the
  browser can't do; only worth it for headless batch runs, which are a
  non-goal.
- **C. SVG-only export.** Dropped: print shops ask for PDF.

React for the controls panel (user decision): templates × colours × fonts ×
sizes is enough state to want it.

## Design

### Flow

```
┌──────────────────────────────────────────────────────────┐
│ waveposter                                               │
├───────────────┬──────────────────────────────────────────┤
│ Template      │                                          │
│ (•) Minimal   │        ┌──────────────────┐              │
│ ( ) Bold      │        │                  │              │
│ ( ) Circular  │        │   ▁▃▇█▆▃▂▅█▇▃▁   │   preview    │
│               │        │                  │   at paper   │
│ Title  [____] │        │   TITLE          │   ratio      │
│ Artist [____] │        │   Artist         │              │
│ Size   [A3 v] │        └──────────────────┘              │
│ Colours ■ ■ ■ │                                          │
│ Font   [___v] │     drop an audio file anywhere          │
│ Waveform      │                                          │
│  style [bars] │                                          │
│  density ─●── │                                          │
│ [Export PDF]  │                                          │
└───────────────┴──────────────────────────────────────────┘
```

1. Drop an audio file (or pick it). It's decoded locally.
2. The waveform is reduced to amplitude buckets once per file.
3. The poster renders as SVG with the current settings; every change
   re-renders instantly (no re-decoding).
4. "Export PDF" downloads `<title> - <artist>.pdf` at the chosen size.

### Templates (the three mockups the user picked)

| Template | Background | Waveform | Text |
|---|---|---|---|
| Minimal | light cream | thin vertical bars, centred horizontally, mirrored around the middle line | small serif, centred below; title in capitals with letter-spacing, artist in italics |
| Bold | dark navy | thick bars, full width edge to edge, two-colour gradient | large heavy sans title top-left over two lines, artist small below it |
| Circular | soft green | bars radiating outward from a ring, like a record | small spaced sans, centred below the ring |

A template is a preset of every setting below; choosing one resets the
settings to its preset, then the user edits freely.

### Template vs waveform (builder check, my call)

A template fixes the **composition**: where the text goes, its sizes, and the
rectangle the waveform occupies (Minimal: a band in the middle with side
margins; Bold: a full-width band in the lower half; Circular: a square area
above the text). The **waveform settings** (style, solid/gradient, density,
mirrored or not) are independent and render inside that area: radial draws
the largest ring that fits the area; bars and line fill its width. So every
template × style combination is defined.

### Text fitting (builder check, my call)

Titles never overflow: Minimal and Circular keep the title on one line and
shrink it to fit the text width; Bold splits it at word boundaries into up to
two balanced lines, then shrinks if needed. Line breaks and sizes are computed
in the layout code (svg2pdf doesn't wrap), so preview and PDF match. Fonts must
cover Latin Extended (accents, ñ, ç); other scripts are a non-goal for v1.

### Editable settings

- Title, artist (free text).
- Paper size: A4 (test prints), A3, A2, 50×70 cm; portrait.
- Edge (user decision; mockup `docs/mockups/margen.html`), both offered:
  - **White frame** (default): the coloured background sits inside a uniform
    white margin, proportional to the paper size (≈ 6–7 % of the short side;
    builder's call). Prints well anywhere and suits picture frames.
  - **Full bleed**: background to the edge, the PDF is 3 mm larger on every
    side for the print shop to trim; text and waveform stay inside a safe area
    away from the trim line. The preview shows the trim line.
- Colours: background, waveform, text. The waveform can be solid or a
  two-stop gradient, in any template (Bold's preset uses the gradient).
- Font: a small curated set bundled with the app — at least one serif, one
  heavy sans, one light sans (one per template plus alternatives).
- Waveform style: horizontal bars, line (filled outline), radial — any style
  with any template.
- Density: number of bars/samples.

### Audio → waveform

Decode to PCM, mix channels to mono, split into N buckets, take the peak (or
RMS) per bucket, normalise to 0–1. Peak vs RMS and the exact smoothing are
the builder's call; the result must look like the song's real loudness shape
(quiet intro visible, loud chorus taller).

### Export

The SVG used for the preview is converted to PDF at the paper's size in mm,
text as real text with the bundled font embedded, shapes as vector paths.
Opening the PDF in Preview and zooming in shows crisp edges.

## Left to the builder

- Project name in code, folder structure, styling of the editor UI itself.
- Peak vs RMS, smoothing, default density per template.
- Which exact fonts (open licence) and default colours, as long as each
  template matches its mockup's character.
- Prefilling title/artist from the file's tags (nice to have, not required).
- Test strategy (unit tests for waveform reduction and layout maths are
  expected; how to verify the PDF is up to the builder).
