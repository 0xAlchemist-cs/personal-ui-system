import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: '.', testMatch: 'library.spec.ts', workers: 1, retries: 0,
  timeout: 60_000, expect: { timeout: 10_000 },
  outputDir: `../../../tests/manual/component-library/s02/${process.env.LIBRARY_RUN || 'run-01'}/artifacts`,
  reporter: [['list'], ['json', { outputFile: `../../../tests/manual/component-library/s02/${process.env.LIBRARY_RUN || 'run-01'}/results.json` }]],
  use: { baseURL: process.env.LIBRARY_URL || 'http://127.0.0.1:5192', browserName: 'chromium', viewport: { width: 1440, height: 900 }, locale: 'zh-CN', colorScheme: 'light', screenshot: 'only-on-failure', trace: 'retain-on-failure', serviceWorkers: 'block' },
});
