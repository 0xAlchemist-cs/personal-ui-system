// A0 diagnostic shell check only; B1 owns the future UI/browser behavior suite.
import { chromium } from '../../../../../showcase/experiments/canvas-adapter/node_modules/@playwright/test/index.mjs';
import { preview } from '../../../../../showcase/experiments/canvas-adapter/node_modules/vite/dist/node/index.js';
import { fileURLToPath } from 'node:url';

const server = await preview({
  root: fileURLToPath(new URL('../../../../../showcase/experiments/canvas-adapter/', import.meta.url)),
  preview: { host: '127.0.0.1', port: 5193, strictPort: true, open: false },
});
let browser;
try {
  browser = await chromium.launch({ headless: true });
  console.log(`Browser: ${browser.version()}`);
  for (const [width, height] of [[1440, 900], [768, 1024], [375, 812]]) {
    const page = await browser.newPage({
      viewport: { width, height }, locale: 'en-GB', timezoneId: 'Asia/Shanghai',
      deviceScaleFactor: 1, reducedMotion: 'reduce',
    });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('http://127.0.0.1:5193/');
    await page.getByRole('heading', { name: 'M00 Canvas Adapter — A0 baseline only' }).waitFor();
    await page.getByText('Core editing and real component previews are unavailable.').waitFor();
    if (errors.length) throw new Error(errors.join('\n'));
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    if (overflow) throw new Error(`Shell overflows at ${width}px`);
    await page.screenshot({ path: fileURLToPath(new URL(`shell-${width}.png`, import.meta.url)), fullPage: true });
    console.log(`PASS shell ${width}x${height}; no page errors; no horizontal overflow`);
    await page.close();
  }
} finally {
  await browser?.close();
  await new Promise(resolve => server.httpServer.close(resolve));
}
