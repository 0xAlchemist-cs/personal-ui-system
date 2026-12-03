import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: '.', testMatch: 'comparison-editor.spec.ts', workers: 1, retries: 0,
  timeout: 90_000, expect: { timeout: 10_000 },
  outputDir: `../../../tests/manual/ui-studio/comparison-editor/${process.env.COMPARE_RUN || 'run-01'}/artifacts`,
  reporter: [['list'], ['json', { outputFile: `../../../tests/manual/ui-studio/comparison-editor/${process.env.COMPARE_RUN || 'run-01'}/results.json` }]],
  use: { baseURL: process.env.COMPARE_URL || 'http://127.0.0.1:5193/comparison-editor/', browserName: 'chromium', locale: 'zh-CN', contextOptions: { reducedMotion: 'reduce' }, screenshot: 'only-on-failure', trace: 'retain-on-failure' },
});
