import { expect, test } from '@playwright/test';

test('the exact daily address opens an existing project without a migration', async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const previous = process.env.DAILY_ENTRY_PREVIOUS || './index-acceptance-previous.html';
  await page.goto(previous + '#/projects');
  await expect(page.getByText('还没有本机项目。', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: '打开灯塔示例', exact: true }).click();
  await expect(page).toHaveURL(/\/edit$/);
  const route = new URL(page.url()).hash;
  const editor = page.getByTestId('studio-editor');
  const selectHeader = () => editor.locator('.se-tree-select').filter({ hasText: 'SiteHeader' }).first().click();
  const editedTitle = '灯塔知识库 · 原版中已保存';
  await selectHeader();
  const field = editor.locator('.se-right').getByLabel('站点名称', { exact: true });
  await field.fill(editedTitle);
  await field.press('Tab');
  await expect(page.locator('.sl-session-bar [role="status"]')).toContainText('已保存到本机');

  await page.goto('./' + route);
  await expect(page).toHaveURL(/\/ui-studio\/#\/.*\/edit$/);
  await selectHeader();
  await expect(field).toHaveValue(editedTitle);
  await page.getByTestId('se-preview').click();
  const frame = editor.locator('.dt-frame');
  await expect(frame.getByText(editedTitle, { exact: true })).toBeVisible();
  await frame.getByRole('button', { name: '协作手册', exact: true }).click();
  await expect(frame.getByRole('button', { name: '协作手册', exact: true })).toHaveAttribute('aria-current', 'page');
  await page.screenshot({ path: info.outputPath('new-entry-existing-project.png') });

  await page.getByRole('link', { name: '图库', exact: true }).click();
  await expect(page.getByRole('group', { name: '整页灵感' }).getByRole('button')).toHaveCount(3);
  await page.getByRole('button', { name: '查看工作区设置样板', exact: true }).click();
  await page.getByRole('button', { name: '用这套开始', exact: true }).click();
  await expect(page).toHaveURL(/\/edit$/);
  expect(new URL(page.url()).hash).not.toBe(route);
  await expect(editor.getByTestId('se-preview')).toBeVisible();

  await page.goto(previous + route);
  await selectHeader();
  await expect(field).toHaveValue(editedTitle);
  await page.goto(previous + '#/projects');
  await expect(page.getByRole('alert')).toContainText('unknown component');
  await expect(page.locator('.sl-projects li')).toHaveCount(0);

  await page.goto('./#/projects');
  const library = page.getByRole('region', { name: '本机项目' });
  await expect(library.getByRole('heading', { name: '工作区设置', exact: true })).toBeVisible();
  await expect(library.getByRole('heading', { name: '灯塔团队知识库', exact: true })).toBeVisible();
  await page.setViewportSize({ width: 375, height: 820 });
  await expect(library.getByRole('button', { name: '打开', exact: true }).first()).toBeInViewport();
  await page.screenshot({ path: info.outputPath('project-library-375.png'), fullPage: true });
  const names = await page.evaluate(async () => (await indexedDB.databases()).map(db => db.name));
  expect(names).toEqual(['personal-ui-studio-ui-studio-v1']);
});
