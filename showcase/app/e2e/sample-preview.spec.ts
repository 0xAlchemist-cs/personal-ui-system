import { expect, test } from '@playwright/test';

test('sample detail opens the original screenshot without closing the detail', async ({ page, context }) => {
  await page.goto('./');
  const tile = page.getByRole('button', { name: '查看成员管理样板', exact: true });
  await tile.press('Enter');
  const detail = page.getByRole('dialog', { name: '成员管理', exact: true });
  const preview = detail.getByRole('img', { name: '成员管理样板的页面实拍' });
  const originalLink = detail.getByRole('link', { name: '查看原图（新标签页）', exact: true });
  await expect(originalLink).toBeInViewport();
  await expect(detail.getByRole('button', { name: '在图库查看数据概览' })).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(originalLink).toBeFocused();
  await expect(originalLink).toHaveCSS('outline-style', 'solid');
  const image = await preview.evaluate(async (element: HTMLImageElement) => {
    await element.decode();
    return { url: element.src, width: element.naturalWidth, height: element.naturalHeight };
  });

  const [original] = await Promise.all([context.waitForEvent('page'), page.keyboard.press('Enter')]);
  await expect(original).toHaveURL(image.url);
  expect(await original.locator('img').evaluate(async (element: HTMLImageElement) => {
    await element.decode();
    return { width: element.naturalWidth, height: element.naturalHeight };
  })).toEqual({ width: image.width, height: image.height });

  await original.close();
  await expect(detail).toBeVisible();
  await expect(originalLink).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(tile).toBeFocused();
});

test('sample components lead to the right collection and keep the selection', async ({ page }, info) => {
  await page.goto('./');
  await page.getByRole('button', { name: '选择操作按钮默认款', exact: true }).click();
  await page.getByRole('button', { name: '动效 77', exact: true }).click();
  const search = page.getByRole('searchbox', { name: '搜索组件' });
  await page.getByRole('button', { name: '文字动效', exact: true }).click();
  await search.fill('Aurora');
  const settings = page.getByRole('button', { name: '查看工作区设置样板', exact: true });
  await settings.press('Enter');
  const dialog = page.getByRole('dialog', { name: '工作区设置', exact: true });
  await page.screenshot({ path: info.outputPath('sample-components.png') });
  await dialog.getByRole('button', { name: '在图库查看开关', exact: true }).press('Enter');
  await expect(dialog).toBeHidden();
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('switch');
  const collection = page.getByRole('region', { name: 'coss ui 组件', exact: true });
  await expect(collection.getByRole('article')).toHaveCount(1);
  await expect(collection.getByRole('switch', { name: '邮件通知' })).toBeVisible();
  await expect(page.getByRole('button', { name: '查看已选（1）' })).toBeVisible();

  await page.getByRole('button', { name: '查看成员管理样板', exact: true }).press('Enter');
  await page.getByRole('button', { name: '在图库查看成员表格', exact: true }).press('Enter');
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('DataTable');
  await expect(page.getByRole('button', { name: '预览成员表格 DataTable', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '预览成员表格 DataTable', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  const lookup = page.getByRole('complementary', { name: '样板组件跳转' });
  await expect(lookup).toContainText('来自样板「成员管理」');
  await expect(lookup).toContainText('成员表格');
  await lookup.screenshot({ path: info.outputPath('sample-lookup-desktop.png') });
  await lookup.getByRole('button', { name: '恢复原筛选' }).press('Enter');
  await expect(lookup).toBeHidden();
  await expect(search).toHaveValue('Aurora');
  await expect(search).toBeFocused();
  await expect(page.getByRole('button', { name: '动效 77', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: '文字动效', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: /magicui\/aurora-text$/ })).toBeVisible();
  await expect(page.getByRole('button', { name: '查看已选（1）' })).toBeVisible();
});

test('the mobile sample links to its real Magic UI block', async ({ page }, info) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('./');
  await page.getByRole('button', { name: 'coss ui 组件', exact: true }).click();
  const search = page.getByRole('searchbox', { name: '搜索组件' });
  await search.fill('滑块');
  await page.getByRole('button', { name: '查看内容首页样板', exact: true }).click();
  const detail = page.getByRole('dialog', { name: '内容首页', exact: true });
  await expect(detail).toBeVisible();
  await page.screenshot({ path: info.outputPath('sample-components-mobile.png') });
  await detail.getByRole('button', { name: '在图库查看浅网格标题区', exact: true }).click();
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('magicui/grid-pattern');
  await expect(page.getByRole('button', { name: /magicui\/grid-pattern$/ })).toBeVisible();
  await expect(page.getByRole('button', { name: '＋ 选用浅网格标题区', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const lookup = page.getByRole('complementary', { name: '样板组件跳转' });
  await lookup.screenshot({ path: info.outputPath('sample-lookup-mobile.png') });
  await lookup.getByRole('button', { name: '恢复原筛选' }).click();
  await expect(search).toHaveValue('滑块');
  await expect(search).toBeFocused();
  const collection = page.getByRole('region', { name: 'coss ui 组件', exact: true });
  await expect(collection.getByRole('article')).toHaveCount(1);
  await expect(collection.getByRole('slider')).toBeVisible();
});
