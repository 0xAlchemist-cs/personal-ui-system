import { chromium, expect } from '../../../../showcase/app/node_modules/@playwright/test/index.mjs';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const out = import.meta.dirname;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 375, height: 812 }, locale: 'zh-CN', reducedMotion: 'reduce' });
const report = { product: '4a693197ce03c96e01a64e989df7fd9dd00d6f59', checks: [], errors: [] };
page.on('pageerror', error => report.errors.push(String(error)));
let releaseCover;
const pendingCover = new Promise(resolve => { releaseCover = resolve; });
await page.route('**/studio-covers/Hero.png', async route => { await pendingCover; await route.abort(); });
try {
  await page.goto('http://127.0.0.1:5198/');
  await page.getByRole('searchbox').fill('Hero');
  await page.getByRole('button', { name: / Hero$/ }).click();
  await page.getByRole('dialog').getByLabel('变体').selectOption('stack');
  await page.getByRole('dialog').getByRole('button', { name: '加入购物车', exact: true }).click();
  const cover = page.locator('.sc-item-cover');
  await expect(cover).toBeVisible();
  const before = await cover.boundingBox();
  expect(before.width).toBe(72); expect(before.height).toBe(64);
  await page.locator('.sc-cart').screenshot({ path: join(out, 'cover-loading-375.png') });
  releaseCover();
  await expect(cover).toHaveText('封面不可用');
  const after = await cover.boundingBox();
  expect(after.width).toBe(before.width); expect(after.height).toBe(before.height);
  await page.locator('.sc-items li').getByRole('button', { name: '详情', exact: true }).click();
  await expect(page.getByRole('dialog').locator('[data-component="Hero"]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.sc-items li').getByRole('button', { name: '详情', exact: true })).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  await page.locator('.sc-cart').screenshot({ path: join(out, 'cover-error-375.png') });
  report.checks.push('Pending cover reserves 72×64; failed cover retains dimensions and visible error; actual Hero stack detail and trigger focus remain available, no horizontal overflow.');
  expect(report.errors).toEqual([]); report.passed = true;
} catch (error) {
  report.passed = false; report.failure = String(error); process.exitCode = 1;
} finally {
  releaseCover();
  await writeFile(join(out, 'cover-error-results.json'), JSON.stringify(report, null, 2));
  await browser.close();
}
console.log(report);
