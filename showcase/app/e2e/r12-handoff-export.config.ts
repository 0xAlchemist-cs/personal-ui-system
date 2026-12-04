import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: '.', testMatch: 'r12-handoff-export.spec.ts', workers: 1, retries: 0,
  timeout: 120_000, expect: { timeout: 10_000 },
  outputDir: `../../../tests/manual/ui-studio/r12-handoff-export/${process.env.R12_RUN || 'run-01'}/artifacts`,
  reporter: [['list'], ['json', { outputFile: `../../../tests/manual/ui-studio/r12-handoff-export/${process.env.R12_RUN || 'run-01'}/results.json` }]],
  use: { baseURL: process.env.R12_URL || 'http://127.0.0.1:5193/comparison-editor-04/', browserName: 'chromium', viewport: { width: 1440, height: 900 }, locale: 'zh-CN', contextOptions: { reducedMotion: 'reduce' }, screenshot: 'only-on-failure', trace: 'retain-on-failure' },
});
