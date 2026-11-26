import { defineConfig, devices } from '@playwright/test'

const PORT = 5199

export default defineConfig({
  testDir: 'e2e',
  use: { baseURL: `http://localhost:${PORT}`, acceptDownloads: true },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: { command: `pnpm dev --port ${PORT} --strictPort`, port: PORT, reuseExistingServer: false },
})
