import { expect, test } from '@playwright/test';
import { expectNoDocumentOverflow } from './fixtures';

test('editorial sample opens a real editable content homepage', async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./');
  const tile = page.getByRole('button', { name: '查看内容首页样板', exact: true });
  await tile.click();
  const detail = page.getByRole('dialog', { name: '内容首页', exact: true });
  const image = detail.getByRole('img', { name: '内容首页样板的页面实拍' });
  await image.evaluate((element: HTMLImageElement) => element.decode());
  await expect(detail.getByRole('list', { name: '使用的组件' })).toContainText('文章列表');
  await page.screenshot({ path: info.outputPath('editorial-detail.png') });
  await detail.getByRole('button', { name: '用这套开始', exact: true }).click();
  await expect(page).toHaveURL(/\/edit$/);
  await expect(page.locator('[data-canvas="true"] [data-component="ArticleList"]')).toBeVisible();
  await page.getByTestId('se-preview').click();
  await expect(page.locator('[data-canvas="true"] [data-component="ArticleList"]')).toBeVisible();
  await page.getByRole('button', { name: '表格里，先让异常露出来', exact: true }).press('Enter');
  await expect(page.locator('[data-canvas="true"]')).toContainText('先显示待处理和失败状态');
  await page.screenshot({ path: info.outputPath('editorial-preview.png') });
});

test('gallery distinguishes page blocks from prompt-only effects', async ({ page }, info) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('./');
  await expect(page.getByRole('group', { name: '整页灵感' }).getByRole('button')).toHaveCount(3);
  await expect(page.getByRole('button', { name: '查看内容首页样板', exact: true })).toBeInViewport();
  await expectNoDocumentOverflow(page);
  await page.locator('.sg-sample-grid img').last().evaluate((image: HTMLImageElement) => image.decode());
  await page.screenshot({ path: info.outputPath('mobile-gallery.png') });
  const search = page.getByRole('searchbox', { name: '搜索组件' });
  await search.fill('Globe');
  await expect(page.locator('.sg-effect-card')).toHaveCount(1);
  await expect(page.locator('.sg-effect-card .sg-card-capability')).toHaveText('可复制提示词');
  await page.getByRole('button', { name: 'coss ui 组件', exact: true }).click();
  const collection = page.getByRole('region', { name: 'coss ui 组件' });
  await expect(collection.getByText('可加入页面', { exact: true })).toHaveCount(12);
});

test('the editor gives canvas space back when panels are closed', async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./');
  await page.getByRole('button', { name: '查看工作区设置样板', exact: true }).click();
  await page.getByRole('button', { name: '用这套开始', exact: true }).click();
  const editor = page.getByTestId('studio-editor');
  const structure = editor.getByRole('button', { name: '页面结构', exact: true });
  const properties = editor.getByRole('button', { name: '属性', exact: true });
  const canvas = editor.locator('.se-canvas-scroll');
  await expect(structure).toHaveAttribute('aria-expanded', 'true');
  await expect(properties).toHaveAttribute('aria-expanded', 'false');
  await editor.locator('.se-tree-select[title="settings-local"]').click();
  await expect(properties).toHaveAttribute('aria-expanded', 'true');
  await expect(editor.getByLabel('徽标文字')).toHaveValue('本地生效');
  const width = await canvas.evaluate(element => element.clientWidth);
  await properties.press('Enter');
  await expect(editor.getByLabel('徽标文字')).toBeHidden();
  await structure.press('Enter');
  await expect.poll(() => canvas.evaluate(element => element.clientWidth)).toBeGreaterThan(width + 400);
  await expect(editor.locator('.se-panelbar-context')).toContainText('已选');
  await editor.screenshot({ path: info.outputPath('canvas-first.png') });
});

test('the mobile editor starts with a canvas and keeps panels available', async ({ page }, info) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('./');
  await page.getByRole('button', { name: '查看工作区设置样板', exact: true }).click();
  await page.getByRole('button', { name: '用这套开始', exact: true }).click();
  const editor = page.getByTestId('studio-editor');
  const structure = editor.getByRole('button', { name: '页面结构', exact: true });
  await expect(structure).toHaveAttribute('aria-expanded', 'false');
  await expect(editor.getByRole('radio', { name: '手机 375' })).toBeChecked();
  await expect(editor.locator('.se-canvas-scroll')).toBeVisible();
  await expectNoDocumentOverflow(page);
  await structure.press('Enter');
  await expect(editor.locator('.se-tree-select[title="settings-local"]')).toBeVisible();
  await expectNoDocumentOverflow(page);
  await structure.press('Enter');
  await editor.screenshot({ path: info.outputPath('mobile-editor.png') });
});
