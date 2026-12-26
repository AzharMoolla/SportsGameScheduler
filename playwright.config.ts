import { defineConfig, devices } from '@playwright/test'

const testPort = 4175
const baseURL = `http://127.0.0.1:${testPort}`

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30_000,
  expect: { timeout: 7_500 },
  fullyParallel: true,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL,
    trace: 'retain-on-failure',
    serviceWorkers: 'block',
    // Keep an extra browser-side guard against hard-coded production URLs.
    launchOptions: { args: ['--host-resolver-rules=MAP *.supabase.co ~NOTFOUND'] },
  },
  webServer: {
    command: `npm run dev -- --host 127.0.0.1 --port ${testPort} --strictPort`,
    url: baseURL,
    reuseExistingServer: false,
    env: {
      VITE_SUPABASE_URL: 'https://silbo-e2e.invalid',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_playwright_fixture',
    },
    timeout: 120_000,
  },
  projects: [
    {
      name: 'desktop-chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'mobile-chromium',
      use: { ...devices['Pixel 7'] },
    },
  ],
})
