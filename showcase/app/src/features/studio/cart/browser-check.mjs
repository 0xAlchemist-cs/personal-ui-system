import { chromium, expect } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const base = process.env.STUDIO_URL ?? 'http://127.0.0.1:6013';
const out = fileURLToPath(new URL('../../../../../../tests/manual/ui-studio/m03/', import.meta.url));
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'zh-CN', timezoneId: 'Asia/Shanghai', reducedMotion: 'reduce', deviceScaleFactor: 1 });
const page = await context.newPage();
const errors = [];
page.on('pageerror', error => errors.push(error.message));
const checks = [];
const open = async story => { await page.goto(`${base}/iframe.html?id=studio-cart--${story}&viewMode=story`); await expect(page.locator('.sc-workbench')).toBeVisible(); };
const project = async () => JSON.parse(await page.getByTestId('studio-project').textContent());
const confirm = () => page.getByRole('button', { name: '确认分组并生成', exact: true });
const itemRow = id => page.locator('.sc-items li').filter({ has: page.locator(`small`, { hasText: `${id} ·` }) }).first();
const allocate = async (id, title, checked = true) => page.getByRole('checkbox', { name: new RegExp(`^${id} .* 分配到${title}$`) }).setChecked(checked);
try {
  await open('journey');
  await page.getByRole('button', { name: /02 购物车与分组/ }).click();
  await expect(confirm()).toBeDisabled();
  await page.getByRole('button', { name: '01 浏览图库' }).click();
  const addFromGallery = async () => {
    await page.getByRole('searchbox', { name: '搜索组件' }).fill('Hero');
    const trigger = page.getByRole('button', { name: '预览首屏介绍 Hero', exact: true });
    await trigger.focus(); await page.keyboard.press('Enter');
    await page.getByRole('button', { name: '加入购物车', exact: true }).click();
    await expect(page.locator('.sc-item-select')).toHaveCount(1);
    await expect(page.locator('.sc-item-select')).toBeFocused();
  };
  await addFromGallery();
  const firstId = (await project()).cart[0].id;
  await page.getByRole('button', { name: '01 浏览图库' }).click();
  await addFromGallery();
  expect((await project()).cart[0].id).toBe(firstId);
  await expect(page.locator('.sc-feedback')).toContainText('已定位原实例');
  await itemRow('Hero').getByRole('button', { name: '复制一份', exact: true }).click();
  const copied = await project();
  expect(copied.cart).toHaveLength(2);
  expect(copied.cart[1].id).not.toBe(firstId);
  await itemRow('Hero').getByRole('button', { name: '详情', exact: true }).click();
  await expect(page.locator('[data-preview="Hero"]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(itemRow('Hero').getByRole('button', { name: '详情', exact: true })).toBeFocused();
  await itemRow('Hero').getByRole('button', { name: '移除', exact: true }).click();
  expect((await project()).cart).toHaveLength(1);
  await page.getByRole('button', { name: '清空购物车', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: '取消', exact: true }).click();
  expect((await project()).cart).toHaveLength(1);
  await page.getByRole('button', { name: '清空购物车', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: '确认清空', exact: true }).click();
  expect((await project()).cart).toEqual([]);
  checks.push('real Gallery onAdd journey: keyboard add/focus, dedup existing ID, explicit copy, instance preview, remove, clear cancel/confirm');

  await open('semantic-groups');
  expect((await project()).pagePlan.pages.map(value => value.title)).toEqual(['官网', '内容页', '管理页', '账户页']);
  await expect(confirm()).toBeDisabled();
  await expect(page.locator('.sc-matrix')).toContainText('基础控件缺少页面上下文');
  await allocate('SiteHeader', '官网'); await allocate('SiteHeader', '内容页');
  const shared = await project();
  const header = shared.cart.find(item => item.componentId === 'SiteHeader');
  expect(Object.values(shared.pagePlan.assignments).filter(ids => ids.includes(header.id))).toHaveLength(2);
  await allocate('Button', '官网');
  await expect(confirm()).toBeEnabled();
  await confirm().click();
  await page.getByText('实际确认事件 · 已发出', { exact: true }).click();
  const event = JSON.parse(await page.getByLabel('实际确认事件', { exact: true }).textContent());
  expect(event.project.planConfirmed).toBe(true);
  expect(event.project.candidates).toEqual([]);
  await itemRow('SiteHeader').getByRole('button', { name: '移除', exact: true }).click();
  const removed = await project();
  expect(Object.values(removed.pagePlan.assignments).flat()).not.toContain(header.id);
  expect(removed.planConfirmed).toBe(false);
  checks.push('four semantic pages + unassigned Button, shared header two-page source identity, confirmation event (no fake layouts), removal clears all assignments and confirmation');

  await page.getByRole('button', { name: '删除官网', exact: true }).click();
  await expect(page.getByRole('dialog').getByRole('button', { name: '移动并删除页面', exact: true })).toBeDisabled();
  await page.getByRole('dialog').getByRole('button', { name: '取消', exact: true }).click();
  expect((await project()).pagePlan.pages).toHaveLength(4);
  await page.getByRole('button', { name: '删除官网', exact: true }).click();
  await page.getByLabel('移入页面', { exact: true }).selectOption('suggested-content');
  await page.getByRole('dialog').getByRole('button', { name: '移动并删除页面', exact: true }).click();
  const moved = await project();
  expect(moved.cart).toEqual(removed.cart);
  expect(moved.pagePlan.assignments['suggested-content']).toHaveLength(3);
  await page.getByLabel('新页面名称', { exact: true }).fill('帮助');
  await page.getByRole('button', { name: '新建页面', exact: true }).click();
  await page.getByRole('textbox', { name: '重命名帮助', exact: true }).fill('帮助中心');
  await page.getByRole('button', { name: '删除帮助中心', exact: true }).click();
  expect((await project()).pagePlan.pages).toHaveLength(3);
  checks.push('populated deletion requires target or cancel, moves without cart loss; new/rename/delete empty page');

  await open('navigation-conflict');
  await expect(page.getByRole('alert')).toContainText('主导航冲突');
  await expect(confirm()).toBeDisabled();
  await page.getByRole('alert').getByRole('button', { name: '设为备选', exact: true }).last().click();
  await expect(confirm()).toBeEnabled();
  await confirm().click();
  await page.getByText('实际确认事件 · 已发出', { exact: true }).click();
  expect(Object.values(JSON.parse(await page.getByLabel('实际确认事件', { exact: true }).textContent()).alternatives).flat()).toHaveLength(1);
  await page.getByRole('button', { name: '恢复为主导航', exact: true }).click();
  await expect(confirm()).toBeDisabled();
  await page.getByRole('alert').getByRole('button', { name: '保留此导航', exact: true }).first().click();
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(confirm()).toBeDisabled(); // the other remains visible and unassigned
  await page.getByLabel('新页面名称', { exact: true }).fill('管理');
  await page.getByRole('button', { name: '新建页面', exact: true }).click();
  await allocate('SidebarNavigation', '管理');
  await expect(confirm()).toBeEnabled();
  checks.push('primary-navigation conflict: explicit session alternative event, restore, keep one without dropping the other, move to another page');

  await open('existing-draft');
  const before = await project();
  await itemRow('Hero').getByRole('button', { name: '复制一份', exact: true }).click();
  const after = await project();
  expect(after.planConfirmed).toBe(false);
  expect(after.workingDoc).toEqual(before.workingDoc);
  expect(after.candidates).toEqual(before.candidates);
  await expect(page.getByText('已有候选已过期；快照和工作稿保留。', { exact: true })).toBeVisible();
  checks.push('confirmation invalidation derives stale state and retains revision-7 working draft, candidates and historical sources');

  await open('semantic-groups');
  for (const width of [1440, 768, 375]) {
    await page.setViewportSize({ width, height: width === 375 ? 812 : width === 768 ? 1024 : 900 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.locator('.sc-matrix-scroll').scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${out}/grouping-${width}.png`, fullPage: true });
    const matrix = page.locator('.sc-matrix-scroll');
    await matrix.focus(); await expect(matrix).toBeFocused();
    if (width === 375) {
      await page.keyboard.press('ArrowRight');
      await expect.poll(() => matrix.evaluate(element => element.scrollLeft)).toBeGreaterThan(0);
      await page.screenshot({ path: `${out}/grouping-mobile-matrix.png`, fullPage: false });
    }
  }
  checks.push('1440x900 / 768x1024 / 375x812 actual grouping screenshots; no document overflow; keyboard-focusable local matrix with mobile arrow scrolling');
  expect(errors).toEqual([]);
  await writeFile(`${out}/browser-results.json`, JSON.stringify({ outcome: 'passed', base, browser: browser.version(), locale: 'zh-CN', timezone: 'Asia/Shanghai', deviceScaleFactor: 1, reducedMotion: 'reduce', checks, errors }, null, 2));
  console.log(JSON.stringify({ outcome: 'passed', checks }, null, 2));
} catch (error) {
  await page.screenshot({ path: `${out}/browser-failure.png`, fullPage: false });
  await writeFile(`${out}/browser-failure.json`, JSON.stringify({ outcome: 'failed', checks, errors, error: String(error) }, null, 2));
  throw error;
} finally { await browser.close(); }
