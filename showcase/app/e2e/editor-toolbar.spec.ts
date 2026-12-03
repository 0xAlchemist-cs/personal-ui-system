import { expect, test, type Page } from '@playwright/test';
import { expectNoDocumentOverflow } from './fixtures';

async function openSampleEditor(page: Page) {
  await page.goto('./');
  await page.getByRole('button', { name: '查看工作区设置样板', exact: true }).click();
  await page.getByRole('button', { name: '用这套开始', exact: true }).click();
  return page.getByTestId('studio-editor');
}

test('mobile toolbar keeps the canvas and primary controls in reach', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', 'Checks the compact 375px toolbar.');
  const editor = await openSampleEditor(page);
  const toolbar = editor.locator('.se-toolbar');
  const canvas = editor.locator('[data-canvas]');
  const more = toolbar.getByRole('button', { name: '更多', exact: true });
  const undo = toolbar.getByTestId('se-undo');
  const redo = toolbar.getByTestId('se-redo');
  const preview = toolbar.getByTestId('se-preview');
  const zoom = toolbar.getByLabel('缩放');
  const download = toolbar.getByTestId('se-download-json');
  await expect(more).toHaveAttribute('aria-expanded', 'false');
  await expect(toolbar.getByRole('combobox', { name: '页面', exact: true })).toBeVisible();
  await expect(toolbar.getByRole('radio', { name: '手机 375' })).toBeChecked();
  await expect(undo).toBeDisabled();
  await expect(redo).toBeDisabled();
  await expect(zoom).toBeHidden();
  await expect(download).toBeHidden();
  await toolbar.evaluate(element => element.scrollIntoView({ block: 'start' }));
  await expect(canvas).toBeInViewport({ ratio: 0.5 });
  await expectNoDocumentOverflow(page);
  await page.screenshot({ path: info.outputPath('375-toolbar-collapsed.png') });

  await preview.press('Enter');
  await expect(editor).toHaveAttribute('data-mode', 'preview');
  await page.keyboard.press('Escape');
  await expect(preview).toBeFocused();
  await more.press('Enter');
  await expect(more).toHaveAttribute('aria-expanded', 'true');
  await expect(zoom).toHaveValue('0.75');
  await zoom.selectOption('0.5');
  await expect(undo).toBeDisabled();
  await expect(toolbar.getByLabel('工作稿风格')).toBeVisible();
  await expectNoDocumentOverflow(page);
  await toolbar.evaluate(element => element.scrollIntoView({ block: 'start' }));
  await page.screenshot({ path: info.outputPath('375-toolbar-expanded.png') });

  await toolbar.getByRole('button', { name: '在页尾添加浅网格标题区' }).press('Enter');
  await expect(undo).toBeEnabled();
  await more.press('Enter');
  await expect(more).toBeFocused();
  await expect(download).toBeHidden();
  await undo.press('Enter');
  await expect(redo).toBeEnabled();
  await redo.press('Enter');
  await expect(undo).toBeEnabled();

  await more.press('Enter');
  const downloading = page.waitForEvent('download');
  await download.click();
  const downloaded = await downloading;
  const choosingFile = page.waitForEvent('filechooser');
  await toolbar.getByTestId('se-reload-json').click();
  await (await choosingFile).setFiles((await downloaded.path())!);
  await expect(editor.locator('.se-feedback')).toContainText('已从 JSON 恢复项目');
  await expect(undo).toBeDisabled();
});

test('desktop toolbar keeps its full set of controls directly available', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Checks the 1440px toolbar.');
  const editor = await openSampleEditor(page);
  const toolbar = editor.locator('.se-toolbar');
  await expect(toolbar.getByRole('button', { name: '更多', exact: true })).toHaveCount(0);
  await expect(toolbar.getByRole('radio', { name: '桌面 1440' })).toBeChecked();
  await expect(toolbar.getByLabel('缩放')).toHaveValue('0.5');
  await expect(toolbar.getByLabel('工作稿风格')).toBeVisible();
  await expect(toolbar.getByRole('button', { name: '在页尾添加浅网格标题区' })).toBeVisible();
  await expect(toolbar.getByTestId('se-download-json')).toBeVisible();
  await expect(toolbar.getByTestId('se-reload-json')).toBeVisible();
  await expectNoDocumentOverflow(page);
  await toolbar.evaluate(element => element.scrollIntoView({ block: 'start' }));
  await page.screenshot({ path: info.outputPath('1440-toolbar.png') });
});
