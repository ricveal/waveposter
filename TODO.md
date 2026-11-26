# TODO

Minor issues found in the final review of v1 (2026-11-26), left for later.

## Letter-spaced text is wider in the PDF than in the preview

Tracked titles (Minimal, Circular) set their width with `textLength`; svg2pdf
turns it into PDF character spacing as `(textLength − measuredWidth) / (n − 1)`,
but measures the text with kerning on while jsPDF draws it without. Result:
about 7 % more spacing in the PDF (≈1.2 mm over an A3 title, shifted ≈0.6 mm
right). A title fitted right to the edge can poke ≈1 % past the content area.
Where: `src/poster/PosterSvg.tsx` (the `textLength` attribute). Options: emit
each glyph's x position ourselves, or measure the way svg2pdf does.

## A font-loading error disappears

If the fonts fail to load, `usePoster` sets the error, but the next successful
song decode clears it: export stays disabled with no explanation. Keep the
font error separate from the decode error. Where: `src/app/usePoster.ts`.

## Two quick file loads can race

Decoding is async; if two files are dropped in quick succession and the first
finishes last, its waveform wins. Ignore results from a superseded load (a
load counter or an AbortController). Where: `loadFile` in
`src/app/usePoster.ts`.

## Every bundled font goes into every PDF

All four TTFs (≈0.9 MB) are embedded even when a poster uses two. Register
only the fonts the poster's text lines use. Where: `registerFonts` in
`src/export/pdf.ts`.

## Font coverage test misses the ellipsis

Truncation appends "…", which `src/fonts/fonts.test.ts` doesn't check in the
bundled fonts. Add it to the glyph list.
