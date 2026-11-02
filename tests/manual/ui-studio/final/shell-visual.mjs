import { chromium, expect } from '../../../../showcase/app/node_modules/@playwright/test/index.mjs';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const out = import.meta.dirname;
const profile = await mkdtemp(join(tmpdir(), 'studio-m08-zoom-'));
const context = await chromium.launchPersistentContext(profile, {
  channel: 'chrome', headless: true, viewport: { width: 1440, height: 900 }, locale: 'zh-CN',
});
const page = await context.newPage();
const settings = await context.newPage();
const report = { source: '1c87a27b3192315121249273b5b709358cf843ee', origin: 'http://127.0.0.1:5198/', method: 'Dedicated Chrome profile; chrome.settingsPrivate set/getDefaultZoom; no CSS zoom or pageScale emulation.', checks: [] };
const measure = () => page.evaluate(() => ({ width: innerWidth, height: innerHeight, dpr: devicePixelRatio, outerWidth, documentWidth: document.documentElement.scrollWidth, scale: visualViewport.scale, bodyZoom: getComputedStyle(document.body).zoom }));
try {
  report.browser = context.browser()?.version();
  await page.goto(report.origin);
  await expect(page.locator('.sg-card')).toHaveCount(36);
  await settings.goto('chrome://settings/appearance');
  const readZoom = () => settings.evaluate(() => new Promise(resolve => chrome.settingsPrivate.getDefaultZoom(resolve)));
  report.before = await measure();
  await settings.evaluate(() => chrome.settingsPrivate.setDefaultZoom(2));
  await expect.poll(readZoom).toBe(2);
  await expect.poll(() => page.evaluate(() => devicePixelRatio)).toBe(2);
  report.during = await measure();
  expect(report.during.width).toBe(report.before.width / 2);
  expect(report.during.documentWidth).toBe(report.during.width);
  await page.screenshot({ path: join(out, 'gallery-zoom-200.png') });
  await page.getByRole('link', { name: '收藏', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: '组件收藏' })).toBeVisible();
  await page.getByRole('link', { name: '图库', exact: true }).press('Enter');
  await page.getByRole('searchbox').fill('Button');
  await page.getByRole('button', { name: / Button$/ }).press('Enter');
  await page.getByRole('dialog').getByRole('button', { name: '加入购物车', exact: true }).click();
  await expect(page).toHaveURL(/\/cart$/);
  await expect(page.locator('.sl-session > p[role="alert"]')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const cdp = await context.newCDPSession(page);
  const shot = await cdp.send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false });
  await writeFile(join(out, 'shell-zoom-200.png'), Buffer.from(shot.data, 'base64'));
  report.checks.push('Actual browser zoom 200%; gallery, keyboard favorites navigation, add-to-cart and save controls remain operable without document overflow.');
  await settings.evaluate(() => chrome.settingsPrivate.setDefaultZoom(1));
  await expect.poll(readZoom).toBe(1);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [width, height] of [[1440, 900], [768, 1024], [375, 812]]) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: join(out, `cart-${width}.png`) });
    await page.getByRole('link', { name: '收藏', exact: true }).press('Enter');
    await expect(page.getByRole('heading', { name: '组件收藏' })).toBeVisible();
    await page.screenshot({ path: join(out, `favorites-${width}.png`) });
    await page.getByRole('link', { name: '图库', exact: true }).press('Enter');
    const duration = await page.locator('.sg-card-image img').first().evaluate(el => getComputedStyle(el).transitionDuration);
    expect(duration).toBe('1e-05s');
    await page.getByRole('button', { name: /02 购物车与分组/ }).click();
    report.checks.push(`${width}×${height}: new shell/cart/favorites controls and keyboard navigation; reduced-motion cover transition ${duration}.`);
  }
  report.passed = true;
} catch (error) {
  report.passed = false; report.error = String(error); process.exitCode = 1;
  await page.screenshot({ path: join(out, 'shell-visual-failure.png') });
} finally {
  await writeFile(join(out, 'shell-visual-results.json'), JSON.stringify(report, null, 2));
  await context.close();
}
console.log(report);
