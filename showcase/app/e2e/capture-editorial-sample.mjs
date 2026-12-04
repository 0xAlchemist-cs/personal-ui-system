import { fileURLToPath } from 'node:url';
import { readFile, writeFile } from 'node:fs/promises';
import { strFromU8, unzipSync } from 'fflate';
import { chromium, expect } from '@playwright/test';

const base = process.argv[2] ?? 'http://127.0.0.1:5193/studio-samples/';
const asset = name => fileURLToPath(new URL('../public/studio-samples/' + name, import.meta.url));
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ locale: 'zh-CN', viewport: { width: 1760, height: 1150 }, reducedMotion: 'reduce' });
  await page.goto(new URL('#/projects', base).href);
  await page.getByLabel('导入项目 JSON').setInputFiles(asset('editorial.project.json'));
  await page.getByRole('button', { name: '确认新 ID 导入' }).click();
  await page.getByTestId('se-preview').click();

  const frame = page.locator('.dt-frame[data-page-id="content-home"]');
  const article = frame.getByRole('button', { name: '表格里，先让异常露出来', exact: true });
  await expect(frame.getByRole('heading', { name: '界面实践手记', exact: true })).toBeVisible();
  await article.press('Enter');
  await expect(frame.getByRole('status')).toContainText('先显示待处理和失败状态');
  await page.getByTestId('se-exit-preview').click();

  await page.getByRole('radio', { name: '手机 375' }).check();
  await page.getByTestId('se-preview').click();
  await expect(article).toBeVisible();
  await expect.poll(() => frame.evaluate(element => element.scrollWidth <= 375)).toBe(true);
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
  if (manifest.images.length !== 1 || cover.pageId !== 'content-home' || cover.width !== 1440 ||
    cover.device !== 'desktop' || cover.revision !== 0) throw new Error('Unexpected Editorial export: ' + JSON.stringify(manifest.images));
  await writeFile(asset('editorial.png'), bundle[cover.path]);
  console.log('Captured editorial: ' + cover.width + '×' + cover.height + '; article keyboard preview and mobile canvas passed.');
} finally {
  await browser.close();
}
