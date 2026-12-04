import { fileURLToPath } from 'node:url';
import { readFile, writeFile } from 'node:fs/promises';
import { strFromU8, unzipSync } from 'fflate';
import { chromium, expect } from '@playwright/test';

const base = process.argv[2] ?? 'http://127.0.0.1:5193/studio-settings/';
const asset = name => fileURLToPath(new URL('../public/studio-samples/' + name, import.meta.url));
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ locale: 'zh-CN', viewport: { width: 1760, height: 1150 }, reducedMotion: 'reduce' });
  await page.goto(new URL('#/projects', base).href);
  await page.getByLabel('导入项目 JSON').setInputFiles(asset('dashboard.project.json'));
  await page.getByRole('button', { name: '确认新 ID 导入' }).click();
  await page.getByTestId('se-preview').click();

  const frame = page.locator('.dt-frame[data-page-id="member-dashboard"]');
  const table = frame.getByRole('region', { name: '成员列表，可横向滚动' });
  const resultCount = frame.locator('.members-pagination').getByRole('status');
  await expect(frame.getByRole('heading', { name: '成员管理', exact: true })).toBeVisible();
  await expect(resultCount).toHaveText(/共 30 位成员/);
  await expect(table.getByText('演示成员30', { exact: true })).toBeVisible();
  await frame.getByLabel('姓名或邮箱').fill('member01@example.test');
  await expect(resultCount).toHaveText(/共 1 位成员/);
  await expect(table.getByText('演示成员01', { exact: true })).toBeVisible();
  const status = frame.getByRole('combobox', { name: '成员状态' });
  await status.press('Enter');
  await expect(status).toHaveAttribute('aria-expanded', 'true');
  await status.press('ArrowDown');
  await status.press('ArrowDown');
  await status.press('Enter');
  await expect(table.getByText('没有符合条件的成员')).toBeVisible();
  await frame.getByRole('search').getByRole('button', { name: '清除筛选' }).click();
  await expect(resultCount).toHaveText(/共 30 位成员/);
  await table.getByRole('columnheader', { name: /创建时间/ }).click();
  await expect(table.getByText('演示成员01', { exact: true })).toBeVisible();
  await page.getByTestId('se-exit-preview').click();

  await page.getByRole('radio', { name: '手机 375' }).check();
  await page.getByTestId('se-preview').click();
  await expect(table).toBeVisible();
  const dimensions = await table.evaluate(element => ({
    region: element.clientWidth, scroll: element.scrollWidth,
    frame: element.closest('.dt-frame').offsetWidth,
  }));
  if (dimensions.frame !== 375 || dimensions.region > dimensions.frame || dimensions.scroll <= dimensions.region) {
    throw new Error('Expected a locally scrollable table on the 375px canvas: ' + JSON.stringify(dimensions));
  }
  await table.focus();
  await expect(table).toBeFocused();
  await table.press('ArrowRight');
  await expect.poll(() => table.evaluate(element => element.scrollLeft)).toBeGreaterThan(0);
  await page.getByTestId('se-exit-preview').click();

  // Use the normal implementation-reference export. It starts a fresh render, independent
  // of preview-only filters and sorting exercised above, and includes the entire page.
  await page.getByTestId('workbench-export').click();
  const dialog = page.getByRole('dialog', { name: '导出实施参考' });
  await dialog.getByRole('button', { name: '准备导出版本', exact: true }).click();
  const pendingDownload = page.waitForEvent('download');
  await dialog.getByRole('button', { name: '下载完整参考包', exact: true }).click();
  const bundle = unzipSync(await readFile(await (await pendingDownload).path()));
  const manifest = JSON.parse(strFromU8(bundle['manifest.json']));
  const [cover] = manifest.images;
  if (manifest.images.length !== 1 || cover.pageId !== 'member-dashboard' || cover.width !== 1440 ||
    cover.device !== 'desktop' || cover.revision !== 0) throw new Error('Unexpected Dashboard export: ' + JSON.stringify(manifest.images));
  await writeFile(asset('dashboard.png'), bundle[cover.path]);
  console.log('Captured dashboard: ' + cover.width + '×' + cover.height + '; linked search/status/sort and mobile horizontal scrolling passed.');
} finally {
  await browser.close();
}
