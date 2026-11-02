import base from '../../../../showcase/app/playwright.config';
import path from 'node:path';

// Consumer of the independently running candidate build, never an existing main service.
export default {
  ...base,
  testDir: path.resolve(__dirname, '../../../../showcase/app/e2e'),
  testMatch: 'studio.spec.ts',
  webServer: undefined,
  use: { ...base.use, baseURL: 'http://127.0.0.1:5198/', actionTimeout: 10_000 },
  reporter: [['list'], ['json', { outputFile: path.join(__dirname, `browser-${process.env.M08_RUN ?? 'results'}.json`) }]],
  outputDir: path.join(__dirname, `artifacts-${process.env.M08_RUN ?? 'current'}`),
};

