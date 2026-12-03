import { test, expect, type Page } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { CATALOG } from '../src/features/studio/gallery/catalog';
import type { StudioProject } from '../src/features/studio/document/types';
const out = path.resolve(import.meta.dirname, '../../../tests/manual/ui-studio/comparison-editor', process.env.COMPARE_RUN || 'run-01');
async function project(page: Page): Promise<StudioProject> {
  // Editor keeps its own visible JSON diagnostic; compare/cart expose the host snapshot.
  return JSON.parse((await page.getByTestId('studio-project').textContent())!);
}
async function begin(page: Page, baseURL: string, ids: string[]) {
  await mkdir(out, { recursive: true });
  await page.goto(baseURL);
  for (const id of ids) {
    await page.getByRole('searchbox').fill(id);
    await page.getByRole('button', { name: `选择${CATALOG.find(entry => entry.id === id)!.title}默认款`, exact: true }).click();
  }
  await page.getByRole('button', { name: '下一步：排版', exact: true }).click();
  await page.getByRole('button', { name: '建议分组', exact: true }).click();
  // The one-page fixtures deliberately include shared header/footer; suggestions leave
  // these unassigned until the user explicitly chooses their page.
  for (const checkbox of await page.locator('.sc-matrix input[type="checkbox"]').all()) await checkbox.check();
  await page.getByRole('button', { name: '确认分组并生成', exact: true }).click();
  await page.getByRole('button', { name: '生成方案', exact: true }).click();
}
for (const width of [1440, 375]) test(`compare three actual structures, devices and edit at ${width}`, async ({ page, baseURL }) => {
  await page.setViewportSize({ width, height: 900 });
  await begin(page, baseURL!, ['SiteHeader','Hero','FeatureGrid','PricingSection','SiteFooter']);
  await expect(page.locator('.sc-candidate')).toHaveCount(3);
  const before = await project(page);
  expect(new Set(before.candidates.map(c => c.signature)).size).toBe(3);
  expect(before.candidates.every(c => c.doc.sourceCart.length === 5)).toBe(true);
  await expect(page.locator('.sc-technical')).not.toHaveAttribute('open');
  await expect(page.locator('.sc-compare')).toContainText('3 套真实页面');
  await expect(page.locator('.sc-candidate .dt-frame').first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: path.join(out, `compare-${width}.png`), fullPage: true });
  await page.getByRole('radio', { name: '手机 375', exact: true }).check();
  await expect(page.locator('.sc-candidate .dt-frame[data-device="mobile"]')).toHaveCount(3);
  await page.screenshot({ path: path.join(out, `mobile-preview-${width}.png`), fullPage: true });
  await page.getByRole('radio', { name: '平板 768', exact: true }).check();
  await expect(page.locator('.sc-candidate .dt-frame[data-device="tablet"]')).toHaveCount(3);
  await page.getByRole('radio', { name: '桌面 1440', exact: true }).check();
  await page.getByRole('button', { name: '展开看整页', exact: true }).nth(1).press('Enter');
  await expect(page.locator('.sc-candidate--expanded')).toHaveCount(1);
  expect((await project(page)).candidates).toEqual(before.candidates);
  await page.screenshot({ path: path.join(out, `inspect-${width}.png`), fullPage: true });
  await page.getByRole('button', { name: '选这套，开始编辑', exact: true }).nth(1).press('Enter');
  await expect(page).toHaveURL(/\/edit$/);
  await expect(page.getByTestId('studio-editor')).toBeVisible();
  await page.getByRole('button', { name: '03 方案比较', exact: true }).click();
  const handed = await project(page);
  expect(handed.sourceVariantId).toBe(before.candidates[1]!.id);
  expect(handed.workingDoc!.nodes).toEqual(before.candidates[1]!.doc.nodes);
  expect(handed.candidates).toEqual(before.candidates);
  await writeFile(path.join(out, `structures-${width}.json`), JSON.stringify(before.candidates.map(c => ({ id:c.id, signature:c.signature, explanation:c.explanation })), null, 2));
});

test('existing edited draft/history protected; explicit free assembly keeps selections; stale gate', async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await begin(page, baseURL!, ['StatsOverview','DataTable']);
  await expect(page.locator('.sc-candidate')).toHaveCount(2);
  await expect(page.locator('.sc-compare-status')).toContainText('无法提供三套');
  await page.getByRole('button', { name: '选这套，开始编辑', exact: true }).first().click();
  await page.locator('.se-tree-select').filter({ hasText: 'StatsOverview' }).click();
  const title = page.locator('.se-right').getByLabel('标题', { exact: true });
  await title.fill('选稿后保留的编辑'); await title.press('Tab');
  await page.getByRole('button', { name: '03 方案比较', exact: true }).click();
  const edited = await project(page);
  await expect(page.locator('.sc-compare-status')).toContainText('无法提供三套');
  await page.getByRole('button', { name: '换一批', exact: true }).click();
  expect((await project(page)).workingDoc).toEqual(edited.workingDoc);
  await page.getByRole('button', { name: '都不喜欢，自己拼装', exact: true }).click();
  const modal = page.getByRole('dialog', { name: '替换当前工作稿？' });
  await expect(modal).toContainText('撤销历史');
  await modal.getByRole('button', { name: '保留现有稿', exact: true }).press('Enter');
  await expect(modal).toBeHidden();
  expect((await project(page)).workingDoc).toEqual(edited.workingDoc);
  await page.getByTestId('enter-editor').click();
  await expect(title).toHaveValue('选稿后保留的编辑');
  await page.getByTestId('se-undo').click(); await expect(title).toHaveValue('演示成员概览');
  await page.getByTestId('se-redo').click(); await expect(title).toHaveValue('选稿后保留的编辑');
  await page.getByRole('button', { name: '03 方案比较', exact: true }).click();
  await page.screenshot({ path: path.join(out, 'two-plans-draft-preserved.png'), fullPage: true });
  await page.getByRole('button', { name: '都不喜欢，自己拼装', exact: true }).click();
  await modal.getByRole('button', { name: '替换工作稿', exact: true }).click();
  await expect(page).toHaveURL(/\/edit$/);
  await expect(page.locator('.se-insert-list button[title="StatsOverview · default"]')).toBeVisible();
  await page.locator('.se-insert-list button[title="StatsOverview · default"]').click();
  await page.getByRole('button', { name: '03 方案比较', exact: true }).click();
  const free = await project(page);
  expect(free.sourceVariantId).toBeNull(); expect(free.cart).toEqual(edited.cart);
  expect(free.pagePlan).toEqual(edited.pagePlan); expect(free.candidates).toEqual(edited.candidates);
  expect(free.workingDoc!.sourceCart).toEqual(edited.cart);
  expect(Object.values(free.workingDoc!.nodes).filter(n=>n.sourceCartId !== null).map(n=>n.componentId)).toEqual(['StatsOverview']);
  await page.getByRole('button', { name: /02 购物车与分组/ }).click();
  await page.getByRole('textbox', { name: /^重命名/ }).first().fill('修改后的页面');
  await page.getByRole('button', { name: '03 方案比较', exact: true }).click();
  await expect(page.locator('.sc-compare-status')).toContainText('过期');
  await expect(page.getByRole('button', { name: '选这套，开始编辑', exact: true }).first()).toBeDisabled();
  await expect(page.getByRole('button', { name: '都不喜欢，自己拼装', exact: true })).toBeDisabled();
  expect((await project(page)).workingDoc).toEqual(free.workingDoc);
  await page.screenshot({ path: path.join(out, 'stale-preserves-free.png'), fullPage: true });
});
