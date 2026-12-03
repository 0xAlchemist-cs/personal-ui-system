import { expect, test } from '@playwright/test';
import { expectNoDocumentOverflow, memberRows, selectStatus } from './fixtures';

test('dashboard sample opens a real filterable member list', async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./');
  const tile = page.getByRole('button', { name: '查看成员管理样板', exact: true });
  await tile.press('Enter');
  const detail = page.getByRole('dialog', { name: '成员管理', exact: true });
  await detail.getByRole('img', { name: '成员管理样板的页面实拍' }).evaluate((image: HTMLImageElement) => image.decode());
  await expect(detail.getByRole('list', { name: '使用的组件' })).toContainText('成员表格');
  await page.screenshot({ path: info.outputPath('dashboard-detail.png') });
  await detail.getByRole('button', { name: '用这套开始', exact: true }).click();
  await expect(page).toHaveURL(/\/edit$/);
  await page.getByTestId('se-preview').click();
  const rows = memberRows(page);
  await expect(rows).toHaveCount(10);
  const search = page.getByRole('textbox', { name: '姓名或邮箱', exact: true });
  const firstName = await rows.first().getByRole('cell').first().innerText();
  await search.fill(firstName.trim());
  await expect(rows).toHaveCount(1);
  await search.fill('no-matching-demo-email.invalid');
  await expect(page.getByText('没有符合条件的成员')).toBeVisible();
  await page.getByRole('search', { name: '筛选成员' }).getByRole('button', { name: '清除筛选', exact: true }).click();
  await expect(rows).toHaveCount(10);
  await selectStatus(page, 'disabled');
  await expect(rows).toHaveCount(10);
  for (const row of await rows.all()) await expect(row).toContainText('已停用');
  await page.screenshot({ path: info.outputPath('dashboard-filtered.png') });
});

test('template gallery fits mobile and dashboard preview returns keyboard focus', async ({ page }, info) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('./');
  const tile = page.getByRole('button', { name: '查看成员管理样板', exact: true });
  const settings = page.getByRole('button', { name: '查看工作区设置样板', exact: true });
  await expect(tile).toBeInViewport();
  await expect(settings).toBeInViewport();
  await expectNoDocumentOverflow(page);
  await page.locator('.sg-sample-grid img').last().evaluate((image: HTMLImageElement) => image.decode());
  await page.screenshot({ path: info.outputPath('mobile-gallery.png') });
  await tile.press('Enter');
  await expect(page.getByRole('dialog', { name: '成员管理', exact: true })).toBeVisible();
  await expectNoDocumentOverflow(page);
  await page.keyboard.press('Escape');
  await expect(tile).toBeFocused();
});
