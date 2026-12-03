import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import type { StudioProject } from '../src/features/studio/document/types';

const database = 'personal-ui-studio-ui-studio-v1';
const source = new URL('../../../tests/manual/ui-studio/knowledge-navigation/after/knowledge-project.json', import.meta.url);

test('backs up an old project and preferences, restores its original ID, and refuses overwrite', async ({ page, browser, baseURL }, info) => {
  const project = JSON.parse(await readFile(source, 'utf8')) as StudioProject;
  const preferences = { lastOpenProject: project.id, favorites: [{ componentId: 'SiteHeader', variantId: 'default' }] };
  await page.goto('./#/projects');
  await expect(page.getByText('还没有本机项目。', { exact: false })).toBeVisible();
  await page.evaluate(({ database, projectJson, preferences }) => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open(database);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction(['projects', 'preferences'], 'readwrite');
      tx.objectStore('projects').add(JSON.parse(projectJson));
      tx.objectStore('preferences').add(preferences, 'personal');
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  }), { database, projectJson: JSON.stringify(project), preferences });

  await page.goto('./project-backup.html');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: '下载完整备份' }).click();
  const backup = info.outputPath('fixture-backup.json');
  await (await download).saveAs(backup);
  expect(JSON.parse(await readFile(backup, 'utf8'))).toEqual({
    format: 'personal-ui-studio-local-backup/1', database, projects: [project], preferences: [['personal', preferences]],
  });

  const empty = await browser.newContext({ baseURL });
  try {
    const target = await empty.newPage();
    await target.goto('./#/projects');
    await expect(target.getByText('还没有本机项目。', { exact: false })).toBeVisible();
    await target.goto('./project-backup.html');
    await target.getByLabel('备份文件').setInputFiles(backup);
    const restore = target.getByRole('button', { name: '恢复到空项目库' });
    await restore.click();
    await expect(target.getByRole('status')).toContainText('已恢复 1 个项目');
    await restore.click();
    await expect(target.getByRole('status')).toContainText('没有覆盖任何数据');
    await target.goto('./#/projects');
    const row = target.getByRole('region', { name: '本机项目' }).getByRole('listitem').filter({ hasText: project.title });
    await expect(row.getByText('上次打开')).toBeVisible();
    await expect(target.getByRole('region', { name: '独立收藏' })).toContainText('站点页头');
    await row.getByRole('button', { name: '打开', exact: true }).click();
    await expect(target).toHaveURL(new RegExp(project.id + '/edit$'));
    await expect(target.getByTestId('studio-editor')).toBeVisible();
  } finally { await empty.close(); }
});
