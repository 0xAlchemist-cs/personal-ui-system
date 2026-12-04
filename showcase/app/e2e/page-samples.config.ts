import { defineConfig } from '@playwright/test';
import settingsConfig from './settings-sample.config';

export default defineConfig({
  ...settingsConfig,
  testMatch: ['settings-sample.check.ts', 'dashboard-sample.check.ts'],
  outputDir: '../test-results/studio-samples',
  use: { ...settingsConfig.use, baseURL: 'http://127.0.0.1:5193/studio-samples/' },
});
