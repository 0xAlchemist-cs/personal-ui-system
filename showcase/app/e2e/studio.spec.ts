import { test, expect, type Page } from '@playwright/test';
import { readFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { unzipSync, strFromU8 } from 'fflate';
import type { StudioProject } from '../src/features/studio/document/types';
import { CATALOG } from '../src/features/studio/gallery/catalog';
import { magicuiEntries } from '../src/features/studio/library/catalog';

const evidence = path.resolve(import.meta.dirname, process.env.STUDIO_TEST_EVIDENCE || '../test-results/studio-journeys');
test.beforeEach(async ({ page }) => {
  await mkdir(evidence, { recursive: true });
  page.on('pageerror', error => { throw error; });
});

async function add(page: Page, id: string) {
  if (await page.getByRole('button', { name: '01 浏览图库', exact: true }).count())
    await page.getByRole('button', { name: '01 浏览图库', exact: true }).click();
  await page.getByRole('searchbox', { name: '搜索组件' }).fill(id);
  await page.getByRole('button', { name: new RegExp(` ${id}$`) }).click();
  await page.getByRole('dialog').getByRole('button', { name: '加入购物车', exact: true }).click();
  await expect(page).toHaveURL(/\/cart$/);
}

async function projectJson(page: Page): Promise<StudioProject> {
  const download = page.waitForEvent('download');
  await page.getByTestId('se-download-json').click();
  const file = await (await download).path();
  return JSON.parse(await readFile(file!, 'utf8')) as StudioProject;
}

async function bundle(page: Page, name: string) {
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: '下载完整参考包', exact: true }).click();
  const result = await download;
  await result.saveAs(path.join(evidence, name));
  const zip = unzipSync(await readFile((await result.path())!));
  expect(Object.keys(zip).some(file => file.endsWith('.png'))).toBe(true);
  return JSON.parse(strFromU8(zip['project.json']!)) as StudioProject;
}

test('default gallery, keyboard, favorites and isolated preview theme', async ({ page }, info) => {
  const scripts: string[] = [];
  page.on('request', request => { if (request.resourceType() === 'script') scripts.push(request.url()); });
  await page.goto('./');
  await expect(page.locator('.sg-card')).toHaveCount(CATALOG.length + magicuiEntries.length);
  expect(scripts.some(url => /StudioEditor/.test(url))).toBe(false);
  await expect(page.getByRole('heading', { name: '组件库', exact: true })).toBeVisible();
  await page.getByRole('searchbox').fill('no-such-component');
  await expect(page.getByRole('heading', { name: '没有匹配的组件' })).toBeVisible();
  await page.getByRole('button', { name: '清除全部筛选' }).press('Enter');
  const card = page.getByRole('button', { name: / Button$/ });
  await card.focus(); await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  const shellColor = await page.locator('.sa-nav').evaluate(el => getComputedStyle(el).color);
  await dialog.getByLabel('预览风格').selectOption('developer-editorial');
  await expect(dialog.locator('[data-preset="developer-editorial"]')).toHaveCount(1);
  expect(await page.locator('.sa-nav').evaluate(el => getComputedStyle(el).color)).toBe(shellColor);
  await dialog.getByRole('button', { name: '收藏组件', exact: true }).click();
  for (let index = 0; index < 12; index++) {
    await page.keyboard.press('Tab');
    expect(await dialog.evaluate(el => el.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(card).toBeFocused();
  await page.getByRole('link', { name: '收藏', exact: true }).press('Enter');
  await expect(page.locator('.sa-favorites li')).toHaveCount(1);
  await page.getByRole('button', { name: '移除收藏' }).click();
  await expect(page.locator('.sa-favorites li')).toHaveCount(0);
  await page.getByRole('link', { name: '图库', exact: true }).click();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: path.join(evidence, `gallery-${info.project.name}.png`), fullPage: false });
  await page.goto('./#/not-a-page');
  await expect(page.getByRole('heading', { name: '页面路径不存在' })).toBeVisible();
  await page.getByRole('button', { name: '返回图库' }).click();
  await expect(page.locator('.sg-card')).toHaveCount(CATALOG.length + magicuiEntries.length);
});

test('J1 homepage to candidate B, route history, real save failure, reopen and export', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Editor gestures already verified in M05; this test adds desktop host routing.');
  test.setTimeout(120_000);
  await page.goto('./');
  for (const id of ['SidebarNavigation', 'SearchFilters', 'StatsOverview', 'DataTable', 'PaginationBar']) await add(page, id);
  const selectedCover = page.locator('.sc-item-cover').first();
  await selectedCover.scrollIntoViewIfNeeded();
  await expect.poll(() => selectedCover.evaluate(cover => (cover.querySelector('img')?.naturalWidth ?? 0) > 0)).toBe(true);
  await page.getByLabel('新页面名称', { exact: true }).fill('成员管理');
  await page.getByRole('combobox', { name: /^页面用途/ }).selectOption('dashboard');
  await page.getByRole('button', { name: '新建页面', exact: true }).click();
  for (const checkbox of await page.locator('.sc-matrix input').all()) await checkbox.check();
  await page.getByRole('button', { name: '确认分组并生成' }).click();
  await expect(page).toHaveURL(/\/compare$/);
  await expect(page.locator('.sl-session > p[role="alert"]')).toHaveCount(0);
  await page.getByRole('button', { name: '生成方案', exact: true }).click();
  await expect(page.locator('.sc-candidate')).toHaveCount(3);
  await page.getByRole('button', { name: '选这套，开始编辑' }).nth(1).click();
  await expect(page).toHaveURL(/\/edit$/);
  await page.locator('.se-tree-select').filter({ hasText: 'StatsOverview' }).click();
  await page.locator('.se-right').getByLabel('标题', { exact: true }).fill('团队成员');
  await page.locator('.se-right').getByLabel('标题', { exact: true }).press('Tab');
  await expect(page.getByTestId('se-undo')).toBeEnabled();
  const edited = await projectJson(page);
  await page.getByTestId('se-preview').click();
  await expect(page.getByTestId('studio-editor')).toHaveAttribute('data-mode', 'preview');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('se-preview')).toBeVisible();
  expect((await projectJson(page)).workingDoc).toEqual(edited.workingDoc);
  const editUrl = page.url();
  await page.getByRole('button', { name: /02 购物车与分组/ }).click();
  await page.getByRole('button', { name: '03 方案比较', exact: true }).click();
  await page.getByRole('button', { name: '04 编辑工作稿', exact: true }).click();
  await expect(page.getByTestId('se-undo')).toBeEnabled();
  await page.getByTestId('se-undo').click();
  expect((await projectJson(page)).workingDoc!.revision).toBe(edited.workingDoc!.revision - 1);
  await page.getByTestId('se-redo').click();
  // Failure at the actual IDB write boundary: no alternate saver or fake success state.
  await page.evaluate(() => {
    const original = IDBDatabase.prototype.transaction;
    Object.assign(window, { failStudioWrites: true });
    IDBDatabase.prototype.transaction = function (...args: Parameters<typeof original>) {
      const tx = original.apply(this, args);
      if (args[0] === 'projects' && args[1] === 'readwrite' && Reflect.get(window, 'failStudioWrites')) queueMicrotask(() => tx.abort());
      return tx;
    };
  });
  await page.getByTestId('se-undo').click();
  const beforeLeave = await projectJson(page);
  const historyLength = await page.evaluate(() => history.length);
  await page.getByRole('link', { name: '我的项目', exact: true }).click();
  await expect(page.locator('.sa-status[role="alert"]')).toContainText('本机存储事务已取消');
  expect(page.url()).toBe(editUrl);
  expect(await page.evaluate(() => history.length)).toBe(historyLength);
  await expect(page.getByTestId('se-redo')).toBeEnabled();
  expect((await projectJson(page)).workingDoc).toEqual(beforeLeave.workingDoc);
  await page.screenshot({ path: path.join(evidence, 'failed-save-keeps-editor.png') });
  await page.evaluate(() => Reflect.set(window, 'failStudioWrites', false));
  await page.getByRole('button', { name: /立即保存 \/ 重试/ }).click();
  await expect(page.locator('.sl-session-bar [role="status"]')).toContainText('已保存到本机');
  await page.getByTestId('se-redo').click();
  await page.getByTestId('workbench-export').click();
  await page.getByLabel('项目实际用途', { exact: true }).fill('团队管理员检索成员并编辑姓名和邮箱');
  await page.getByRole('button', { name: '准备导出版本' }).click();
  const exported = await bundle(page, 'j1-final.zip');
  expect(exported.workingDoc).toEqual(edited.workingDoc);
  await page.getByRole('dialog').locator('.ant-modal-close').click();
  await page.getByRole('button', { name: '保存并返回项目库' }).click();
  await expect(page).toHaveURL(/#\/projects$/);
  await page.locator('.sl-projects').getByRole('button', { name: /^打\s*开$/ }).click();
  await expect(page).toHaveURL(/\/edit$/);
  await page.reload();
  await expect(page.getByTestId('studio-editor')).toBeVisible();
  expect((await projectJson(page)).workingDoc).toEqual(edited.workingDoc);
  await page.screenshot({ path: path.join(evidence, 'j1-routed-reopen.png') });
  await page.getByRole('button', { name: /02 购物车与分组/ }).click();
  const cartScripts: string[] = [];
  page.on('request', request => { if (request.resourceType() === 'script') cartScripts.push(request.url()); });
  await page.reload();
  await expect(page.getByRole('button', { name: '03 方案比较', exact: true })).toBeEnabled();
  expect(cartScripts.some(url => /StudioEditor/.test(url))).toBe(false);
  await page.getByRole('button', { name: '03 方案比较', exact: true }).click();
  await expect(page.getByRole('button', { name: '选这套，开始编辑' }).nth(1)).toBeEnabled();
});

test('J2 routed free assembly, JSON import creates a new project, final export', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'M05 owns the already accepted viewport gesture matrix.');
  test.setTimeout(120_000);
  await page.goto('./');
  for (const id of ['Hero', 'ArticleList', 'DataTable', 'LoginForm', 'Button']) await add(page, id);
  await page.getByRole('button', { name: '建议分组', exact: true }).click();
  const buttonAssignment = page.locator('.sc-matrix tr').filter({ has: page.locator('small', { hasText: /^Button ·/ }) });
  await buttonAssignment.locator('input').first().check();
  await page.getByRole('button', { name: '确认分组并生成' }).click();
  await page.getByRole('button', { name: '生成方案', exact: true }).click();
  await page.getByRole('button', { name: '都不喜欢，自己拼装', exact: true }).click();
  const blank = await projectJson(page);
  expect(Object.values(blank.workingDoc!.nodes).every(node => node.componentId.startsWith('layout.'))).toBe(true);
  expect(blank.cart).toHaveLength(5);
  await page.locator('.se-insert-list button[title="Hero · default"]').click();
  await page.locator('.se-insert-list button[title="Button · default"]').click();
  const draft = await projectJson(page);
  const originalId = draft.id;
  expect(draft.sourceVariantId).toBeNull();
  const backup = path.join(evidence, 'j2-project.json');
  const download = page.waitForEvent('download'); await page.getByTestId('se-download-json').click();
  await (await download).saveAs(backup);
  await page.getByRole('button', { name: '保存并返回项目库' }).click();
  await expect(page).toHaveURL(/#\/projects$/);
  await page.getByLabel('导入项目 JSON').setInputFiles(backup);
  await page.getByRole('button', { name: '确认新 ID 导入' }).click();
  await expect(page.getByTestId('studio-editor')).toBeVisible();
  const imported = await projectJson(page);
  expect(imported.id).not.toBe(originalId);
  expect(imported.workingDoc).toEqual(draft.workingDoc);
  await page.getByTestId('workbench-export').click();
  await expect(page.getByRole('radio', { name: /全部三套/ })).toBeDisabled();
  await page.getByLabel('项目实际用途', { exact: true }).fill('多页面自由拼装演示');
  await page.getByRole('button', { name: '准备导出版本' }).click();
  const exported = await bundle(page, 'j2-final.zip');
  expect(exported.workingDoc).toEqual(draft.workingDoc);
  await page.screenshot({ path: path.join(evidence, 'j2-imported-export.png') });
});

test('different-project hash flush failure retains session; stale sidecar reconfirms cleanly', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Single host state-machine exercise, not a viewport matrix.');
  await page.goto('./'); await add(page, 'Button');
  await page.getByLabel('新页面名称', { exact: true }).fill('操作页');
  await page.getByRole('button', { name: '新建页面', exact: true }).click();
  await page.locator('.sc-matrix input').check();
  await page.getByRole('button', { name: '确认分组并生成' }).click();
  await page.getByRole('button', { name: '都不喜欢，自己拼装', exact: true }).click();
  await page.locator('.se-insert-list button[title="Button · default"]').click();
  const current = await projectJson(page);
  await page.getByRole('button', { name: /立即保存 \/ 重试/ }).click();
  await expect(page.locator('.sl-session-bar [role="status"]')).toContainText('已保存到本机');
  const targetId = await page.evaluate(async ({ serialized, database }) => {
    if (!(await indexedDB.databases()).some(db => db.name === database)) throw new Error(`Expected saved project in ${database}`);
    return new Promise<string>((resolve, reject) => {
    const project = JSON.parse(serialized);
    const request = indexedDB.open(database);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction('projects', 'readwrite');
      const id = crypto.randomUUID();
      tx.objectStore('projects').add({ ...project, id, title: '待重新确认的另一个项目', storageMetadata: { alternatives: {}, confirmedInputKey: 'stale' } });
      tx.oncomplete = () => { db.close(); resolve(id); };
      tx.onerror = () => reject(tx.error);
    };
    });
  }, { serialized: JSON.stringify(current), database: process.env.STUDIO_TEST_DATABASE || 'personal-ui-studio-v1' });
  await page.evaluate(() => {
    const original = IDBDatabase.prototype.transaction;
    Object.assign(window, { failStudioWrites: true });
    IDBDatabase.prototype.transaction = function (...args: Parameters<typeof original>) {
      const tx = original.apply(this, args);
      if (args[0] === 'projects' && args[1] === 'readwrite' && Reflect.get(window, 'failStudioWrites')) queueMicrotask(() => tx.abort());
      return tx;
    };
  });
  await page.getByTestId('se-undo').click();
  const previousUrl = page.url();
  await page.evaluate(id => { location.hash = `#/project/${id}/edit`; }, targetId);
  await expect(page.locator('.sa-status[role="alert"]')).toContainText('本机存储事务已取消');
  expect(page.url()).toBe(previousUrl);
  await expect(page.getByTestId('se-redo')).toBeEnabled();
  expect((await projectJson(page)).id).toBe(current.id);
  await page.evaluate(() => Reflect.set(window, 'failStudioWrites', false));
  await page.getByRole('button', { name: /立即保存 \/ 重试/ }).click();
  await expect(page.locator('.sl-session-bar [role="status"]')).toContainText('已保存到本机');
  await page.evaluate(id => { location.hash = `#/project/${id}/edit`; }, targetId);
  await expect(page).toHaveURL(new RegExp(`${targetId}/cart$`));
  await expect(page.locator('.sl-session > p[role="alert"]')).toContainText('分组确认已过期');
  await page.getByRole('button', { name: '确认分组并生成' }).click();
  await expect(page.locator('.sl-session > p[role="alert"]')).toHaveCount(0);
  await expect(page.locator('.sa-status[role="alert"]')).toHaveCount(0);
  await page.getByRole('button', { name: /立即保存 \/ 重试/ }).click();
  await expect(page.locator('.sl-session-bar [role="status"]')).toContainText('已保存到本机');
  await page.reload();
  await expect(page.getByRole('button', { name: '生成方案', exact: true })).toBeEnabled();
  await expect(page.locator('.sl-session > p[role="alert"]')).toHaveCount(0);
  await page.screenshot({ path: path.join(evidence, 'reconfirmed-session.png') });
});
