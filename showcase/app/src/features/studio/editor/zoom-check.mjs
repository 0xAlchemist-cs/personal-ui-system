import { chromium, expect } from '@playwright/test';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const out = fileURLToPath(new URL('../../../../../../tests/manual/ui-studio/m05-frontend/', import.meta.url));
const profile = await mkdtemp(join(tmpdir(), 'studio-m05-zoom-'));
const context = await chromium.launchPersistentContext(profile, { channel: 'chrome', headless: true, viewport: { width: 1440, height: 900 }, locale: 'zh-CN' });
const page = await context.newPage();
const settings = await context.newPage();
const result = { method: 'Dedicated Chrome context: chrome.settingsPrivate.setDefaultZoom, independently read back; no CSS or pageScale emulation.' };
try {
  await settings.goto('chrome://settings/appearance');
  const readZoom = () => settings.evaluate(() => new Promise(resolve => chrome.settingsPrivate.getDefaultZoom(resolve)));
  const measure = () => page.evaluate(() => ({ width: innerWidth, height: innerHeight, dpr: devicePixelRatio, outerWidth, documentWidth: document.documentElement.scrollWidth, scale: visualViewport.scale, bodyZoom: getComputedStyle(document.body).zoom }));
  await page.goto('http://127.0.0.1:6015/iframe.html?id=studio-editor--free-assembly&viewMode=story');
  await expect(page.getByTestId('studio-editor')).toBeVisible();
  result.before = await measure(); result.zoomBefore = await readZoom();
  await settings.evaluate(() => chrome.settingsPrivate.setDefaultZoom(2));
  await expect.poll(readZoom).toBe(2);
  await expect.poll(() => page.evaluate(() => devicePixelRatio)).toBe(result.before.dpr * 2);
  result.during = await measure(); result.zoomDuring = await readZoom();
  expect(result.during.width).toBe(result.before.width / 2);
  expect(result.during.documentWidth).toBe(result.during.width);
  await expect(page.locator('.se-narrow-note')).toBeVisible();
  await page.getByTestId('se-preview').click(); await page.keyboard.press('Escape');
  await expect(page.getByTestId('se-preview')).toBeVisible();
  const cdp = await context.newCDPSession(page);
  const shot = await cdp.send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false });
  await writeFile(`${out}/zoom-200.png`, Buffer.from(shot.data, 'base64'));
  result.status = 'passed';
} catch (error) { result.status = 'failed'; result.error = String(error); process.exitCode = 1; }
finally {
  await writeFile(`${out}/zoom-results.json`, JSON.stringify(result, null, 2));
  await context.close();
}
console.log(result);
