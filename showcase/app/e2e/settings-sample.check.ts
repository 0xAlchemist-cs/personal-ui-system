import { expect, test, type Page } from '@playwright/test';

async function openSample(page: Page) {
  const tile = page.getByRole('button', { name: '查看工作区设置样板', exact: true });
  await tile.press('Enter');
  const dialog = page.getByRole('dialog', { name: '工作区设置', exact: true });
  await expect(dialog).toBeVisible();
  const cover = dialog.locator('img[src$="/studio-samples/settings.png"]');
  await expect(cover).toBeVisible();
  await cover.evaluate((image: HTMLImageElement) => image.decode());
  const [width, height] = await cover.evaluate((image: HTMLImageElement) => [image.naturalWidth, image.naturalHeight]);
  expect(width).toBeGreaterThan(0);
  expect(height).toBeGreaterThan(0);
  const parts = dialog.getByRole('list', { name: '使用的组件', exact: true });
  await expect(parts.getByRole('listitem').filter({ hasText: '开关' })).not.toHaveCount(0);
  await expect(parts.getByRole('listitem').filter({ hasText: '徽标' })).not.toHaveCount(0);
  return { tile, dialog };
}

test('the real settings sample opens as an independent, editable project', async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./');
  await expect(page.getByRole('button', { name: '查看工作区设置样板', exact: true })).toBeVisible();
  await page.screenshot({ path: info.outputPath('gallery.png') });
  const { tile, dialog } = await openSample(page);
  await page.screenshot({ path: info.outputPath('sample-detail.png') });
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(tile).toBeFocused();
  await tile.press('Enter');
  await dialog.getByRole('button', { name: '用这套开始', exact: true }).click();
  await expect(page).toHaveURL(/\/edit$/);
  const firstProject = page.url();
  const canvas = page.locator('[data-canvas="true"]');
  const badge = canvas.locator('[data-node-id="settings-local"] [data-component="coss/badge"]');
  await expect(badge).toHaveText('本地生效');

  await page.getByTestId('se-preview').click();
  const toggle = canvas.getByRole('switch', { name: '项目更新', exact: true });
  await expect(toggle).toBeChecked();
  await toggle.press('Space');
  await expect(toggle).not.toBeChecked();
  await page.getByTestId('se-exit-preview').click();

  await page.locator('.se-tree-select[title="settings-local"]').click();
  const label = page.locator('.se-right').getByLabel('徽标文字', { exact: true });
  await expect(label).toHaveValue('本地生效');
  await label.fill('仅此副本');
  await label.press('Tab');
  await expect(badge).toHaveText('仅此副本');
  await expect(page.locator('.sl-session-bar [role="status"]')).toContainText('已保存到本机');
  await page.reload();
  await expect(badge).toHaveText('仅此副本');
  await page.screenshot({ path: info.outputPath('edited-copy.png') });

  await page.getByRole('link', { name: '图库', exact: true }).click();
  const fresh = await openSample(page);
  await fresh.dialog.getByRole('button', { name: '用这套开始', exact: true }).click();
  await expect(page).toHaveURL(/\/edit$/);
  expect(page.url()).not.toBe(firstProject);
  await expect(badge).toHaveText('本地生效');
  await page.goto(firstProject);
  await expect(badge).toHaveText('仅此副本');
});

test('the settings sample is readable and closable at mobile width', async ({ page }, info) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('./');
  await expect(page.getByRole('button', { name: '查看工作区设置样板', exact: true })).toBeVisible();
  await page.screenshot({ path: info.outputPath('gallery.png') });
  const { tile, dialog } = await openSample(page);
  const viewport = await dialog.evaluate(element => ({
    dialogWidth: Math.ceil(element.getBoundingClientRect().width),
    pageWidth: document.documentElement.scrollWidth,
    viewportWidth: window.innerWidth,
  }));
  expect(viewport.dialogWidth).toBeLessThanOrEqual(viewport.viewportWidth);
  expect(viewport.pageWidth).toBeLessThanOrEqual(viewport.viewportWidth);
  await expect(dialog.getByRole('button', { name: '用这套开始', exact: true })).toBeVisible();
  await page.screenshot({ path: info.outputPath('sample-detail-mobile.png') });
  await page.keyboard.press('Escape');
  await expect(tile).toBeFocused();
});
