import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: '*.spec.mjs',
  reporter: 'list',
  workers: 1,
  use: {
    browserName: 'chromium',
    baseURL: 'http://127.0.0.1:4319/agency-in-view/',
    viewport: { width: 1440, height: 1050 },
    reducedMotion: 'reduce',
  },
  webServer: {
    command: 'node tests/serve-dist.mjs',
    url: 'http://127.0.0.1:4319/agency-in-view/',
    reuseExistingServer: !process.env.CI,
  },
});
