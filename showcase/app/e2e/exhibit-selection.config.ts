import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: '.', testMatch: 'exhibit-selection.spec.ts', workers: 1, retries: 0,
  timeout: 60_000, expect: { timeout: 8_000 },
  outputDir: `../../../tests/manual/component-library/exhibit-selection/${process.env.EXHIBIT_RUN || 'run-01'}/artifacts`,
  reporter: [['list'], ['json', { outputFile: `../../../tests/manual/component-library/exhibit-selection/${process.env.EXHIBIT_RUN || 'run-01'}/results.json` }]],
  use: { baseURL: process.env.EXHIBIT_URL || 'http://127.0.0.1:5193/exhibit-selection/', browserName: 'chromium', viewport: { width: 1440, height: 900 }, locale: 'zh-CN', contextOptions: { reducedMotion: 'reduce' }, screenshot: 'only-on-failure', trace: 'retain-on-failure' },
});
