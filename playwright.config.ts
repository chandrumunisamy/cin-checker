import { defineConfig } from '@playwright/test'

const deployed = process.env.CHECK_URL
const local = 'http://127.0.0.1:4173/'

export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  use: {
    baseURL: deployed || local,
    channel: process.env.PW_CHANNEL || 'chrome',
    viewport: { width: 1366, height: 768 },
  },
  webServer: deployed ? undefined : {
    command: 'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
    url: local,
  },
})
