import { chromium, expect } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const base = process.env.STUDIO_URL ?? 'http://127.0.0.1:6014';
const out = fileURLToPath(new URL('../../../../../../tests/manual/ui-studio/m04-frontend/', import.meta.url));
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1520, height: 900 }, locale: 'zh-CN', timezoneId: 'Asia/Shanghai', reducedMotion: 'reduce', deviceScaleFactor: 1 });
const page = await context.newPage();
const errors = [];
const checks = [];
page.on('pageerror', error => errors.push(error.message));
const frame = page.locator('.dt-frame');
const nodeBox = id => page.locator(`[data-node-id="${id}"]`);
const tracks = async id => (await nodeBox(id).evaluate(element => getComputedStyle(element).gridTemplateColumns)).split(' ').filter(Boolean).map(value => Number(value.replace('px', '')));
const setDevice = async device => page.locator(`.dts-controls input[value="${device}"]`).check();
const setPage = async pageId => {
  await page.getByLabel('预览页面').selectOption(pageId);
  await expect.poll(() => frame.evaluate(element => element.dataset.pageId)).toBe(pageId);
};
const noAlerts = async () => expect(page.locator('.dt-frame [role="alert"]')).toHaveCount(0);
try {
  await page.goto(`${base}/iframe.html?id=studio-doc-tree--document&viewMode=story`);
  await expect(frame).toBeVisible();

  // Desktop: exact device width, ratio tracks, mirrored media order, fixed article width.
  await expect.poll(async () => frame.evaluate(element => element.offsetWidth)).toBe(1440);
  const heroTracks = await tracks('hero-ratio-row');
  expect(heroTracks).toHaveLength(2);
  expect(heroTracks[0] / heroTracks[1]).toBeGreaterThan(1.85);
  expect(heroTracks[0] / heroTracks[1]).toBeLessThan(2.15);
  expect(await tracks('home-grid')).toHaveLength(2);
  const mediaFirst = await page.evaluate(() => {
    const panel = document.querySelector('.sg-hero--media-text .sg-hero-panel');
    const section = panel.closest('.sg-hero');
    return { first: section.firstElementChild === panel, panelX: panel.getBoundingClientRect().x, textX: section.firstElementChild === panel ? section.children[1].getBoundingClientRect().x : section.children[0].getBoundingClientRect().x };
  });
  expect(mediaFirst.first).toBe(true);
  expect(mediaFirst.panelX).toBeLessThan(mediaFirst.textX);
  await noAlerts();
  await page.screenshot({ path: `${out}/tree-home-desktop.png`, fullPage: true });
  await setPage('demo-guide');
  await expect.poll(async () => page.evaluate(() => {
    const root = document.querySelector('[data-node-id="guide-root"]');
    const frameBox = document.querySelector('.dt-frame').getBoundingClientRect();
    const box = root.getBoundingClientRect();
    return { width: root.offsetWidth, centered: Math.abs(box.x - (frameBox.x + (frameBox.width - root.offsetWidth) / 2)) < 2 };
  })).toEqual({ width: 720, centered: true });
  await noAlerts();
  await page.screenshot({ path: `${out}/tree-guide-desktop.png`, fullPage: true });
  await setPage('demo-admin');
  await expect.poll(async () => nodeBox('admin-side').evaluate(element => element.offsetWidth)).toBe(240);
  await expect.poll(async () => page.evaluate(() => {
    const side = document.querySelector('[data-node-id="admin-side"]').getBoundingClientRect();
    const main = document.querySelector('[data-node-id="admin-main"]').getBoundingClientRect();
    return Math.abs(side.y - main.y) < 1;
  })).toBe(true);
  await noAlerts();
  checks.push('desktop 1440 frame: 2:1 hero ratio tracks, mirrored media-first hero DOM, article capped to 720px and centered, 240px nav column beside main');

  // Tablet: nav column fills, plain row stacks, grids clamp to two columns, main zone first.
  await setDevice('tablet');
  await expect.poll(() => frame.evaluate(element => element.offsetWidth)).toBe(768);
  const tablet = await page.evaluate(() => {
    const side = document.querySelector('[data-node-id="admin-side"]');
    const main = document.querySelector('[data-node-id="admin-main"]');
    const tools = document.querySelector('[data-node-id="admin-tools"]').getBoundingClientRect();
    const results = document.querySelector('[data-node-id="admin-results"]').getBoundingClientRect();
    return { sideWidth: side.offsetWidth, stacked: side.getBoundingClientRect().bottom <= main.getBoundingClientRect().top + 1, mainFirst: results.y < tools.y };
  });
  expect(tablet.sideWidth).toBeGreaterThan(700);
  expect(tablet.stacked).toBe(true);
  expect(tablet.mainFirst).toBe(true);
  expect(await tracks('admin-stats-grid')).toHaveLength(2);
  const domOrder = await page.evaluate(() => [...document.querySelector('[data-node-id="admin-filters-row"]').children]
    .map(child => child.querySelector('[data-node-id]')?.dataset.nodeId));
  expect(domOrder).toEqual(['admin-results', 'admin-tools']);
  await noAlerts();
  await page.screenshot({ path: `${out}/tree-admin-tablet.png`, fullPage: true });
  checks.push('tablet 768 frame: nav column fills instead of fixed 240, plain row stacks vertically, 3-col grid clamps to 2, ratio row keeps main (results) above tools');

  // Mobile: single column everywhere, media hero keeps real order, real nav collapse, no overflow.
  await setDevice('mobile');
  await expect.poll(() => frame.evaluate(element => element.offsetWidth)).toBe(375);
  expect(await page.evaluate(() => document.querySelector('.dt-frame').scrollWidth <= document.querySelector('.dt-frame').clientWidth + 1)).toBe(true);
  await setPage('demo-home');
  const mobileHero = await page.evaluate(() => {
    const section = document.querySelector('.sg-hero--media-text');
    const panel = section.querySelector('.sg-hero-panel').getBoundingClientRect();
    const text = (section.firstElementChild.classList.contains('sg-hero-panel') ? section.children[1] : section.children[0]).getBoundingClientRect();
    return { stacked: Math.abs(panel.x - text.x) < 1, mediaFirst: panel.y < text.y };
  });
  expect(mobileHero.stacked).toBe(true);
  expect(mobileHero.mediaFirst).toBe(true);
  expect(await tracks('home-grid')).toHaveLength(1);
  await noAlerts();
  const collapsed = await page.evaluate(() => {
    const nav = document.querySelector('.sg-site-header nav');
    return { navHidden: nav.offsetParent === null, menuVisible: document.querySelector('.sg-mobile-menu').offsetParent !== null };
  });
  expect(collapsed.navHidden).toBe(true);
  expect(collapsed.menuVisible).toBe(true);
  await page.locator('.sg-mobile-menu').click();
  await expect(page.locator('.sg-site-header nav')).toBeVisible();
  await page.locator('.sg-mobile-menu').click();
  await expect(page.locator('.sg-site-header nav')).toBeHidden();
  await page.screenshot({ path: `${out}/tree-home-mobile.png`, fullPage: true });
  await setPage('demo-admin');
  expect(await page.evaluate(() => document.querySelector('.dt-frame').scrollWidth <= document.querySelector('.dt-frame').clientWidth + 1)).toBe(true);
  const tableVisible = await page.locator('[data-node-id="admin-table"]').isVisible();
  expect(tableVisible).toBe(true);
  await noAlerts();
  await page.screenshot({ path: `${out}/tree-admin-mobile.png`, fullPage: true });
  checks.push('mobile 375 frame: hero stacks with media still first, grids single column, header collapses to real menu toggle, admin page keeps table inside local scroll without frame overflow');

  // Keyboard: the page select drives the preview without a pointer.
  await page.getByLabel('预览页面').focus();
  await page.keyboard.press('Home');
  await expect.poll(() => frame.evaluate(element => element.dataset.pageId)).toBe('demo-home');
  checks.push('keyboard page switch changes the rendered page root');

  expect(errors).toEqual([]);
  await writeFile(`${out}/tree-results.json`, JSON.stringify({ outcome: 'passed', base, browser: browser.version(), viewport: '1520x900', locale: 'zh-CN', timezone: 'Asia/Shanghai', deviceScaleFactor: 1, reducedMotion: 'reduce', checks, errors }, null, 2));
  console.log(JSON.stringify({ outcome: 'passed', checks }, null, 2));
} catch (error) {
  await page.screenshot({ path: `${out}/tree-failure.png`, fullPage: false });
  await writeFile(`${out}/tree-failure.json`, JSON.stringify({ outcome: 'failed', checks, errors, error: String(error) }, null, 2));
  throw error;
} finally { await browser.close(); }
