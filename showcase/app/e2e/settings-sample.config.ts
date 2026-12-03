import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: 'settings-sample.check.ts',
  workers: 1,
  outputDir: process.env.STUDIO_SETTINGS_ARTIFACTS || '../test-results/studio-settings',
  use: {
    baseURL: process.env.STUDIO_SETTINGS_URL || 'http://127.0.0.1:5193/studio-settings/',
    browserName: 'chromium',
    locale: 'zh-CN',
    contextOptions: { reducedMotion: 'reduce' },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
});
