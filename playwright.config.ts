import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/browser',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  outputDir: 'test-results',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: 'http://127.0.0.1:4175',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  webServer: [{
    command: 'node node_modules/vite/bin/vite.js build --outDir node_modules/.cache/memoryflow-e2e/configured && npm run preview -- --outDir node_modules/.cache/memoryflow-e2e/configured --host 127.0.0.1 --port 4175 --strictPort',
    url: 'http://127.0.0.1:4175',
    env: {
      VITE_SUPABASE_URL: 'https://memoryflowtest.supabase.co',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test-only',
    },
    reuseExistingServer: false,
    timeout: 120_000,
  }, {
    command: 'node node_modules/vite/bin/vite.js build --outDir node_modules/.cache/memoryflow-e2e/unconfigured && npm run preview -- --outDir node_modules/.cache/memoryflow-e2e/unconfigured --host 127.0.0.1 --port 4176 --strictPort',
    url: 'http://127.0.0.1:4176',
    env: {
      VITE_SUPABASE_URL: '',
      VITE_SUPABASE_PUBLISHABLE_KEY: '',
    },
    reuseExistingServer: false,
    timeout: 120_000,
  }],
});
