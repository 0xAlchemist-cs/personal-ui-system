import { expect, test } from '@playwright/test';

test('coss collection is searchable and its controls work', async ({ page, baseURL }, info) => {
  await page.goto(process.env.COSS_WORKSPACE_URL || baseURL || '/');
  await page.getByRole('button', { name: 'coss ui 组件', exact: true }).click();
  const collection = page.getByRole('region', { name: 'coss ui 组件' });
  await expect(collection.getByRole('article')).toHaveCount(12);
  await collection.getByRole('button', { name: '执行操作' }).click();
  await expect(collection.getByText('操作已完成 · 1 次', { exact: true })).toBeVisible();
  const toggle = collection.getByRole('switch', { name: '邮件通知' });
  await expect(toggle).toBeChecked();
  await toggle.press('Space');
  await expect(toggle).not.toBeChecked();
  const open = collection.getByRole('button', { name: '打开侧栏' });
  await open.click();
  await expect(page.getByRole('dialog')).toHaveAccessibleName('通知详情');
  await page.keyboard.press('Escape');
  await expect(open).toBeFocused();
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: info.outputPath('collection.png') });
  const search = page.getByRole('searchbox', { name: '搜索组件' });
  await search.fill('滑块');
  await expect(collection.getByRole('article')).toHaveCount(1);
  const slider = collection.getByRole('slider', { name: '调节音量' });
  await slider.press('ArrowRight');
  await expect(slider).toHaveAttribute('aria-valuenow', '41');
  await page.getByRole('button', { name: '项目组件', exact: true }).click();
  await expect(page.locator('.sg-card')).toHaveCount(113);
});

for (const width of [1440, 375]) test(`workspace pages keep their routes at ${width}`, async ({ page, baseURL }, info) => {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(process.env.COSS_WORKSPACE_URL || baseURL || '/');
  const nav = page.getByRole('navigation').first();
  for (const [link, heading] of [['我的项目', '项目库'], ['收藏', '组件收藏'], ['组件示例', '成员管理']]) {
    await nav.getByRole('link', { name: link, exact: true }).click();
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: info.outputPath(`${heading}.png`) });
    await page.goBack();
    await expect(page.getByRole('heading', { name: '组件库', exact: true })).toBeVisible();
  }
});
