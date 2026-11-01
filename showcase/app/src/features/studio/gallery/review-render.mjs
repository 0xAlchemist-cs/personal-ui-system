import { chromium, expect } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const base = process.env.STUDIO_URL ?? 'http://127.0.0.1:6012';
const out = fileURLToPath(new URL('../../../../../../tests/manual/ui-studio/m02/', import.meta.url));
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: 'zh-CN', timezoneId: 'UTC', reducedMotion: 'reduce' });
const observations = [];
try {
  await page.goto(`${base}/iframe.html?id=studio-gallery--gallery&viewMode=story`);
  await expect(page.locator('.sg-card')).toHaveCount(36);
  for (const width of [375, 768, 1440]) {
    await page.setViewportSize({ width, height: width === 375 ? 812 : width === 768 ? 1024 : 900 });
    await page.locator('.sg-card img').first().evaluate(image => image.decode());
    await page.screenshot({ path: `${out}/gallery-${width}.png` });
  }
  await page.getByRole('button', { name: '预览开关 Switch', exact: true }).click();
  for (const presetId of ['minimal-saas', 'developer-editorial', 'enterprise-data']) {
    await page.getByRole('combobox', { name: /^预览风格/ }).selectOption(presetId);
    const stage = page.locator('.sg-stage');
    const control = stage.getByRole('switch', { name: '通知' });
    await control.focus();
    await expect(control).toBeFocused();
    const close = page.locator('.sg-detail > .ant-modal-content .ant-modal-close');
    await page.screenshot({ path: `${out}/style-focus-${presetId}.png` });
    observations.push({ presetId, ...await stage.locator('.studio-theme').evaluate(element => {
      const style = getComputedStyle(element);
      const button = element.querySelector('[role="switch"]');
      const focused = getComputedStyle(button);
      return { background: style.backgroundColor, text: style.color, focusColor: focused.outlineColor, focusWidth: focused.outlineWidth, focusStyle: focused.outlineStyle };
    }) });
    // First/last tab boundary uses the existing shared dialog helper.
    await page.locator('.sg-detail .ant-modal-close').focus();
    await page.keyboard.press('Shift+Tab');
    await expect(page.getByRole('button', { name: '加入购物车', exact: true })).toBeFocused();
    void close;
  }
  await writeFile(`${out}/style-focus.json`, JSON.stringify({ browser: browser.version(), observations }, null, 2));
  console.log(JSON.stringify(observations, null, 2));
} finally { await browser.close(); }
