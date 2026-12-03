import { test, expect, type Page } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { CATALOG } from '../src/features/studio/gallery/catalog';
import { magicuiEntries } from '../src/features/studio/library/catalog';

const components = [
  ['aurora-text', 'Aurora Text'], ['magic-card', 'Magic Card'], ['confetti', 'Confetti'],
] as const;


function child(page: Page) { return page.frameLocator('iframe'); }
async function open(page: Page, title: string) {
  await page.getByRole('button', { name: title, exact: true }).click();
  await expect(page.locator('[data-frame-state]')).toHaveAttribute('data-frame-state', 'ready');
  await expect(child(page).locator('.preview-shell')).toHaveAttribute('data-preview-state', 'ready');
}
async function pixels(page: Page) {
  return child(page).locator('canvas').evaluate((canvas: HTMLCanvasElement) => {
    const data = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data;
    let colored = 0; for (let i = 3; i < data.length; i += 4) if (data[i]! > 0) colored++;
    return colored;
  });
}

test('three real lazy components animate/interact, escape restores focus and closing destroys the frame', async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const scripts: string[] = []; const errors: string[] = [];
  page.on('request', request => { if (request.resourceType() === 'script') scripts.push(request.url()); });
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/effect-preview.html?check=1');
  expect(scripts.filter(url => /(?:aurora-text|magic-card|confetti)-demo-/.test(url))).toEqual([]);
  await open(page, 'Aurora Text');
  const aurora = child(page).locator('.animate-aurora');
  const first = await aurora.evaluate(el => getComputedStyle(el).transform);
  await expect.poll(() => aurora.evaluate(el => getComputedStyle(el).transform)).not.toBe(first);
  await page.screenshot({ path: testInfo.outputPath('aurora-normal-iframe.png'), fullPage: true });
  await child(page).getByRole('button', { name: '切换深色' }).focus();
  await page.keyboard.press('Escape');
  await expect(page.locator('iframe')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Aurora Text', exact: true })).toBeFocused();

  await open(page, 'Magic Card');
  const card = child(page).locator('.magic-demo-card');
  await card.hover({ position: { x: 35, y: 60 } });
  const left = await card.getAttribute('style');
  await card.hover({ position: { x: 290, y: 160 } });
  await expect.poll(() => card.getAttribute('style')).not.toBe(left);
  await child(page).getByLabel('给灵感起个名字').fill('S01 真实交互');
  await child(page).getByRole('button', { name: '保存这条灵感' }).click();
  await expect(child(page).getByRole('status')).toContainText('已在本次预览中确认');
  await child(page).getByRole('button', { name: '切换深色' }).click();
  await expect(child(page).locator('html')).toHaveClass('dark');
  await card.hover({ position: { x: 200, y: 100 } });
  await page.screenshot({ path: testInfo.outputPath('magic-card-dark-hover-iframe.png'), fullPage: true });
  await child(page).getByRole('button', { name: '返回组件详情' }).click();
  await expect(page.locator('iframe')).toHaveCount(0);

  await open(page, 'Confetti');
  expect(await pixels(page)).toBe(0);
  await child(page).getByRole('button', { name: '点亮这一刻' }).click();
  await expect.poll(() => pixels(page)).toBeGreaterThan(50);
  await page.screenshot({ path: testInfo.outputPath('confetti-active-iframe.png'), fullPage: true });
  await expect(child(page).getByRole('button', { name: '点亮这一刻' })).toBeEnabled();
  const frame = page.frames().find(frame => frame.parentFrame())!;
  await page.getByRole('button', { name: '关闭预览', exact: true }).click();
  await expect(page.locator('iframe')).toHaveCount(0);
  expect(frame.isDetached()).toBe(true);
  await open(page, 'Confetti');
  expect(await pixels(page)).toBe(0);
  await expect(child(page).getByRole('status')).toContainText('由你触发');
  expect(errors).toEqual([]);
});

test('reduced motion disables aurora autoplay and confetti particles while keeping manual card interaction', async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/effect-preview.html?check=1');
  await open(page, 'Aurora Text');
  await expect(child(page).locator('.animate-aurora')).toHaveCSS('animation-name', 'none');
  await page.screenshot({ path: testInfo.outputPath('aurora-reduced.png'), fullPage: true });
  await open(page, 'Magic Card');
  const card = child(page).locator('.magic-demo-card');
  await card.hover({ position: { x: 20, y: 20 } }); const style = await card.getAttribute('style');
  await card.hover({ position: { x: 250, y: 120 } });
  await expect.poll(() => card.getAttribute('style')).not.toBe(style);
  await page.screenshot({ path: testInfo.outputPath('magic-card-reduced.png'), fullPage: true });
  await open(page, 'Confetti');
  await child(page).getByRole('button', { name: '点亮这一刻' }).click();
  await expect(child(page).getByRole('status')).toContainText('减少动态效果已开启');
  expect(await pixels(page)).toBe(0);
  await expect(child(page).getByRole('button', { name: '点亮这一刻' })).toBeEnabled();
  await page.screenshot({ path: testInfo.outputPath('confetti-reduced.png'), fullPage: true });
});

test('unknown IDs never import a demo; a failed lazy import reports error and retry creates a working new frame', async ({ page }, testInfo) => {
  const requests: string[] = []; page.on('request', request => requests.push(request.url()));
  await page.goto('/effect-preview.html?id=__proto__');
  await expect(page.getByRole('heading', { name: '未找到组件预览' })).toBeVisible();
  expect(requests.some(url => /(?:aurora-text|magic-card|confetti)-demo-/.test(url))).toBe(false);
  await page.route('**/assets/magic-card-demo-*.js', route => route.abort());
  await page.goto('/effect-preview.html?check=1');
  await page.getByRole('button', { name: 'Magic Card', exact: true }).click();
  await expect(page.locator('[data-frame-state]')).toHaveAttribute('data-frame-state', 'error');
  await expect(child(page).getByRole('alert')).toContainText('暂时无法运行');
  await page.screenshot({ path: testInfo.outputPath('load-error.png'), fullPage: true });
  const failed = page.frames().find(frame => frame.parentFrame())!;
  await page.unroute('**/assets/magic-card-demo-*.js');
  await page.getByRole('button', { name: '重试', exact: true }).click();
  await expect(page.locator('[data-frame-state]')).toHaveAttribute('data-frame-state', 'ready');
  expect(failed.isDetached()).toBe(true);
  await expect(child(page).getByLabel('给灵感起个名字')).toBeVisible();
});

test('render and late async failures cross the real error channel; late ready cannot erase an error', async ({ page }, testInfo) => {
  await page.route('**/assets/aurora-text-demo-*.js', route => route.fulfill({ contentType: 'application/javascript', body: 'export default function ControlledFailure(){throw new Error("S01 controlled render error");}' }));
  await page.goto('/effect-preview.html?check=1');
  await page.getByRole('button', { name: 'Aurora Text', exact: true }).click();
  await expect(page.locator('[data-frame-state]')).toHaveAttribute('data-frame-state', 'error');
  await expect(page.getByRole('alert')).toContainText('S01 controlled render error');
  await page.unroute('**/assets/aurora-text-demo-*.js');
  await page.getByRole('button', { name: '重试', exact: true }).click();
  await expect(page.locator('[data-frame-state]')).toHaveAttribute('data-frame-state', 'ready');
  const frame = page.frames().find(frame => frame.parentFrame())!;
  await frame.evaluate(() => { void Promise.reject(new Error('S01 controlled async rejection')); });
  await expect(page.locator('[data-frame-state]')).toHaveAttribute('data-frame-state', 'error');
  await expect(page.getByRole('alert')).toContainText('S01 controlled async rejection');
  await frame.evaluate(() => parent.postMessage({ type: 'library-preview-ready', id: 'magicui/aurora-text' }, location.origin));
  await expect(page.locator('[data-frame-state]')).toHaveAttribute('data-frame-state', 'error');
  await page.screenshot({ path: testInfo.outputPath('async-error.png'), fullPage: true });
});

test('visibility suspension unmounts Magic Card and removes its global pointer listener, then remounts', async ({ page }) => {
  await page.addInitScript(() => {
    const listeners = new Set<EventListenerOrEventListenerObject>();
    const add = window.addEventListener.bind(window); const remove = window.removeEventListener.bind(window);
    Object.assign(window, {
      addEventListener(type: string, callback: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions) { if (type === 'pointerout') listeners.add(callback); add(type, callback, options); },
      removeEventListener(type: string, callback: EventListenerOrEventListenerObject, options?: boolean | EventListenerOptions) { if (type === 'pointerout') listeners.delete(callback); remove(type, callback, options); },
    });
    Object.assign(window, { s01PointerListeners: () => listeners.size });
  });
  await page.goto('/effect-preview.html?check=1'); await open(page, 'Magic Card');
  const frame = page.frames().find(frame => frame.parentFrame())!;
  expect(await frame.evaluate(() => (window as unknown as { s01PointerListeners: () => number }).s01PointerListeners())).toBeGreaterThan(0);
  await frame.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
  await expect(child(page).locator('.magic-demo-card')).toHaveCount(0);
  expect(await frame.evaluate(() => (window as unknown as { s01PointerListeners: () => number }).s01PointerListeners())).toBe(0);
  await frame.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); document.dispatchEvent(new Event('visibilitychange')); });
  await expect(child(page).locator('.magic-demo-card')).toBeVisible();
  await expect(child(page).locator('.preview-shell')).toHaveAttribute('data-preview-state', 'ready');
});

test('old gallery and member page retain their styles and do not preload vendor demos; iframe theme stays local', async ({ page }, testInfo) => {
  const scripts: string[] = []; page.on('request', request => { if (request.resourceType() === 'script') scripts.push(request.url()); });
  const observations = [];
  for (const url of ['/', '/#/examples/members']) {
    await page.goto(url); await expect(page.locator('h1').first()).toBeVisible();
    if (url === '/') await expect(page.locator('.sg-card')).toHaveCount(CATALOG.length + magicuiEntries.length);
    expect(scripts.some(url => /(?:aurora-text|magic-card|confetti)-demo-/.test(url))).toBe(false);
    const before = await page.evaluate(() => ({ html: document.documentElement.className, color: getComputedStyle(document.body).color, font: getComputedStyle(document.querySelector('h1')!).fontSize, styles: [...document.styleSheets].map(sheet => sheet.href), storage: Object.keys(localStorage).sort() }));
    await page.evaluate(() => { const frame = document.createElement('iframe'); frame.id = 's01-isolation-probe'; frame.title = 'S01 isolated preview'; frame.src = '/effect-preview.html?id=magicui/magic-card'; frame.style.cssText = 'position:fixed;inset:100px 40px auto auto;width:min(500px, calc(100vw - 48px));height:650px;z-index:9999'; document.body.append(frame); });
    await expect(child(page).locator('.preview-shell')).toHaveAttribute('data-preview-state', 'ready');
    await child(page).getByRole('button', { name: '切换深色' }).click();
    await expect(child(page).locator('html')).toHaveClass('dark');
    const after = await page.evaluate(() => ({ html: document.documentElement.className, color: getComputedStyle(document.body).color, font: getComputedStyle(document.querySelector('h1')!).fontSize, styles: [...document.styleSheets].map(sheet => sheet.href), storage: Object.keys(localStorage).sort() }));
    expect(after).toEqual(before); observations.push({ url, before, after });
    await page.evaluate(() => document.getElementById('s01-isolation-probe')!.remove());
    await page.screenshot({ path: testInfo.outputPath(url === '/' ? 'legacy-gallery.png' : 'legacy-members.png'), fullPage: true });
    scripts.length = 0;
  }
  await writeFile(testInfo.outputPath('isolation.json'), JSON.stringify(observations, null, 2));
});

test('three components fit 375/768/1440 and a 200 percent CSS zoom layout', async ({ page }, testInfo) => {
  const measurements = [];
  for (const width of [375, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const [slug, title] of components) {
      await page.goto(`/effect-preview.html?id=magicui%2F${slug}`);
      await expect(page.locator('.preview-shell')).toHaveAttribute('data-preview-state', 'ready');
      const size = await page.evaluate(() => ({ width: innerWidth, scroll: document.documentElement.scrollWidth }));
      expect(size.scroll, title).toBeLessThanOrEqual(width); measurements.push({ slug, ...size });
      await page.screenshot({ path: testInfo.outputPath(`${slug}-${width}.png`), fullPage: true });
    }
  }
  for (const [slug] of components) {
    await page.goto(`/effect-preview.html?id=magicui%2F${slug}`);
    await expect(page.locator('.preview-shell')).toHaveAttribute('data-preview-state', 'ready');
    await page.evaluate(() => { document.body.style.zoom = '2'; });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(1440);
    await page.screenshot({ path: testInfo.outputPath(`${slug}-zoom200.png`), fullPage: true });
  }
  await writeFile(testInfo.outputPath('responsive.json'), JSON.stringify(measurements, null, 2));
});
