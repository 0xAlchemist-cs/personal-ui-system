import { defineConfig } from '@playwright/test';
import samplesConfig from './page-samples.config';

export default defineConfig({
  ...samplesConfig,
  testMatch: ['settings-sample.check.ts', 'dashboard-sample.check.ts', 'editorial-sample.check.ts', 'sample-preview.spec.ts'],
  outputDir: '../test-results/studio-exhibit-editor',
  use: { ...samplesConfig.use, baseURL: process.env.STUDIO_EXHIBIT_EDITOR_URL || 'http://127.0.0.1:5193/studio-exhibit-editor/' },
});
