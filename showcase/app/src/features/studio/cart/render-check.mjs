import { chromium, expect } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

// Narrow follow-up after visual inspection: sticky row identity while scrolling.
const out = fileURLToPath(new URL('../../../../../../tests/manual/ui-studio/m03/', import.meta.url));
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ locale: 'zh-CN', timezoneId: 'Asia/Shanghai', reducedMotion: 'reduce', deviceScaleFactor: 1 });
try {
  await page.goto('http://127.0.0.1:6013/iframe.html?id=studio-cart--semantic-groups&viewMode=story');
  const matrix = page.locator('.sc-matrix-scroll');
  await expect(matrix).toBeVisible();
  for (const [width, height] of [[1440, 900], [768, 1024], [375, 812]]) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await matrix.scrollIntoViewIfNeeded();
    await matrix.evaluate(element => element.scrollLeft = 0);
    await page.screenshot({ path: `${out}/grouping-${width}.png`, fullPage: true });
    if (width === 375) {
      await matrix.focus();
      await page.keyboard.press('ArrowRight');
      await expect.poll(() => matrix.evaluate(element => element.scrollLeft)).toBeGreaterThan(0);
      expect(await page.locator('.sc-matrix tbody th').first().evaluate(element => getComputedStyle(element).position)).toBe('sticky');
      await page.screenshot({ path: `${out}/grouping-mobile-matrix.png` });
    }
  }
  await writeFile(`${out}/render-results.json`, JSON.stringify({ outcome: 'passed', browser: browser.version(), viewports: ['1440x900', '768x1024', '375x812'], change: 'Sticky row headers preserve item identity during mobile matrix scrolling; visible swipe hint.', globalOverflow: false }, null, 2));
  console.log('Final grouping renders passed; mobile sticky row identity and keyboard scrolling passed.');
} finally { await browser.close(); }
