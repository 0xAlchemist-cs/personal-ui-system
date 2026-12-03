import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.', testMatch: ['coss-workspace.spec.ts', 'coss-canvas.spec.ts'], workers: 1, timeout: 60000,
  outputDir: '../test-results/coss-workspace',
  use: { baseURL: 'http://127.0.0.1:5193/coss-canvas/', locale: 'zh-CN', contextOptions: { reducedMotion: 'reduce' } },
});
