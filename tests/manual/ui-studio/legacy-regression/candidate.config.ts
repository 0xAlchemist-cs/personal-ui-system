import { resolve } from 'node:path';
import existing from '../../../../showcase/app/playwright.config';

// Reuse the existing journeys and environments against the owner's running build.
export default {
  ...existing,
  testDir: resolve(__dirname, '../../../../showcase/app/e2e'),
  webServer: undefined,
  use: { ...existing.use, baseURL: 'http://127.0.0.1:5198/' },
  outputDir: resolve(__dirname, 'candidate-artifacts'),
  reporter: [
    ['list'],
    ['json', { outputFile: resolve(__dirname, 'candidate-results.json') }],
  ],
};
