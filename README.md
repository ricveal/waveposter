# waveposter

Editor local en el navegador que convierte una canción en un póster imprimible:
su forma de onda, el título y el artista, exportado a PDF vectorial.

Todo ocurre en tu equipo: la canción no sale del navegador.

## Uso

```bash
pnpm install
pnpm dev        # abre http://localhost:5173
```

Node y pnpm vienen de mise (`.tool-versions`).

## Tests

```bash
pnpm test       # unitarios (Vitest)
pnpm e2e        # exportación real a PDF (Playwright; la primera vez:
                # pnpm exec playwright install chromium)
```

Diseño: `docs/superpowers/specs/2026-11-26-waveposter-design.md`.
