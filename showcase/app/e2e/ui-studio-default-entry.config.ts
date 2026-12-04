import { defineConfig } from '@playwright/test';
import exhibit from './studio-exhibit-editor.config';

export default defineConfig({
  ...exhibit,
  testMatch: ['ui-studio-default-entry.check.ts', 'ui-studio-previous-release.check.ts', 'sample-preview.spec.ts'],
  outputDir: process.env.DAILY_ENTRY_RESULTS || 'test-results/ui-studio-default-entry',
  use: { ...exhibit.use, baseURL: process.env.DAILY_ENTRY_URL || 'http://127.0.0.1:5194/ui-studio/' },
});
