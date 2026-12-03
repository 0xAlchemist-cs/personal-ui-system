import { defineConfig } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const baseURL = 'http://127.0.0.1:5205/ui-studio/';
process.env.R12_EVIDENCE = '../test-results/phase05-r12';
process.env.STUDIO_TEST_DATABASE = 'personal-ui-studio-ui-studio-v1';

export default defineConfig({
  testDir: '.',
  testMatch: [
    'coss-canvas.spec.ts', 'coss-workspace.spec.ts', 'dashboard-sample.check.ts',
    'editorial-sample.check.ts', 'settings-sample.check.ts', 'sample-preview.spec.ts',
    'ui-studio-default-entry.check.ts', 'studio-project-backup.spec.ts',
    'studio.spec.ts', 'r12-handoff-export.spec.ts',
  ],
  workers: 1,
  projects: [{ name: 'desktop' }],
  retries: 0,
  forbidOnly: Boolean(process.env.CI),
  timeout: 75_000,
  outputDir: fileURLToPath(new URL('../test-results/phase05/', import.meta.url)),
  reporter: [
    ['list'],
    ['json', { outputFile: fileURLToPath(new URL('../test-results/phase05-results.json', import.meta.url)) }],
    ['html', { outputFolder: fileURLToPath(new URL('../playwright-report/phase05/', import.meta.url)), open: 'never' }],
  ],
  use: {
    baseURL, browserName: 'chromium', viewport: { width: 1440, height: 900 }, locale: 'zh-CN',
    contextOptions: { reducedMotion: 'reduce' }, screenshot: 'only-on-failure', trace: 'retain-on-failure',
  },
  webServer: {
    cwd: fileURLToPath(new URL('../', import.meta.url)),
    command: 'npm run build:studio && node node_modules/vite/bin/vite.js preview --outDir dist-phase05 --host 127.0.0.1 --port 5205 --strictPort',
    url: baseURL, timeout: 90_000, reuseExistingServer: false,
  },
});
