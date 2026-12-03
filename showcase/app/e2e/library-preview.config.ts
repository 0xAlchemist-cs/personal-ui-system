import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.', testMatch: 'library-preview.spec.ts', workers: 1, retries: 0,
  timeout: 45_000, expect: { timeout: 10_000 },
  outputDir: '../../../tests/manual/component-library/s01/run-01/artifacts',
  reporter: [['list'], ['json', { outputFile: '../../../tests/manual/component-library/s01/run-01/results.json' }]],
  use: {
    baseURL: process.env.LIBRARY_PREVIEW_URL || 'http://127.0.0.1:5191',
    browserName: 'chromium', viewport: { width: 1440, height: 900 },
    locale: 'zh-CN', colorScheme: 'light', contextOptions: { reducedMotion: 'no-preference' },
    screenshot: 'only-on-failure', trace: 'retain-on-failure', serviceWorkers: 'block',
  },
  // The S01 owner starts and retains the independent production server explicitly.
});
