import { fileURLToPath } from 'node:url';
import { readFile, writeFile } from 'node:fs/promises';
import { strFromU8, unzipSync } from 'fflate';
import { chromium } from 'playwright';

// Reproduce the unedited sample cover through the existing import and preview flow.
const base = process.argv[2] ?? 'http://127.0.0.1:5193/studio-refined/';
const asset = name => fileURLToPath(new URL('../public/studio-samples/' + name, import.meta.url));
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ locale: 'zh-CN', viewport: { width: 2060, height: 1260 }, reducedMotion: 'reduce' });
  await page.goto(new URL('#/projects', base).href);
  await page.getByLabel('导入项目 JSON').setInputFiles(asset('settings.project.json'));
  await page.getByRole('button', { name: '确认新 ID 导入' }).click();
  await page.getByTestId('se-preview').click();
  const frame = page.locator('.dt-frame[data-page-id="workspace-settings"]');
  const updates = frame.getByRole('switch', { name: '项目更新', exact: true });
  await updates.waitFor();
  await page.evaluate(() => document.fonts.ready);
  const dimensions = await frame.evaluate(el => ({ width: el.offsetWidth, height: el.offsetHeight }));
  if (dimensions.width !== 1440) throw new Error('Expected the real 1440px desktop canvas: ' + JSON.stringify(dimensions));
  if (await updates.getAttribute('aria-checked') !== 'true') throw new Error('项目更新 should start enabled');
  await updates.press('Space');
  if (await updates.getAttribute('aria-checked') !== 'false') throw new Error('项目更新 should respond to keyboard input');
  await page.getByTestId('se-exit-preview').click();
  await page.getByRole('radio', { name: '手机 375' }).check();
  await page.getByTestId('se-preview').click();
  const mobileGrid = await frame.locator('[data-node-id="settings-groups"]').evaluate(el => getComputedStyle(el).gridTemplateColumns);
  if (mobileGrid.includes(' ')) throw new Error('Settings groups should stack on narrow canvases: ' + mobileGrid);
  await page.getByTestId('se-exit-preview').click();

  // Use the real desktop PNG export, so editor scroll boundaries cannot clip the cover.
  await page.getByTestId('workbench-export').click();
  const dialog = page.getByRole('dialog', { name: '导出实施参考' });
  await dialog.getByRole('button', { name: '准备导出版本', exact: true }).click();
  const pendingDownload = page.waitForEvent('download');
  await dialog.getByRole('button', { name: '下载完整参考包', exact: true }).click();
  const bundle = unzipSync(await readFile(await (await pendingDownload).path()));
  const manifest = JSON.parse(strFromU8(bundle['manifest.json']));
  const [cover] = manifest.images;
  if (manifest.images.length !== 1 || cover.pageId !== 'workspace-settings' || cover.width !== 1440 ||
    cover.device !== 'desktop' || cover.revision !== 0) throw new Error('Unexpected Settings export: ' + JSON.stringify(manifest.images));
  await writeFile(asset('settings.png'), bundle[cover.path]);
  console.log('Captured real Settings page: ' + cover.width + '×' + cover.height + '; keyboard switch, mobile stack passed.');
} finally {
  await browser.close();
}
