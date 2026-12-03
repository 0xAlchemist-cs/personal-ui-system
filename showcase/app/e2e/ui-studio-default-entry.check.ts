import { expect, test } from '@playwright/test';
import { fileURLToPath } from 'node:url';

test('a newer component does not hide drafts the current build can open', async ({ page }) => {
  await page.goto('./#/projects');
  await page.getByRole('button', { name: '打开灯塔示例', exact: true }).click();
  await expect(page).toHaveURL(/\/edit$/);
  const id = new URL(page.url()).hash.split('/')[2]!;
  await page.evaluate(async (projectId) => {
    const request = indexedDB.open('personal-ui-studio-ui-studio-v1');
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      await new Promise<void>((resolve, reject) => {
        const transaction = db.transaction('projects', 'readwrite');
        const projects = transaction.objectStore('projects');
        const read = projects.get(projectId);
        read.onsuccess = () => {
          const draft = read.result;
          draft.id = 'future-component-fixture';
          draft.title = '新版组件测试稿';
          draft.cart[0].componentId = 'future/not-installed';
          projects.add(draft);
        };
        transaction.oncomplete = () => resolve();
        transaction.onabort = () => reject(transaction.error);
      });
    } finally {
      db.close();
    }
  }, id);

  await page.goto('./#/projects');
  const rows = page.getByRole('region', { name: '本机项目' }).getByRole('listitem');
  await expect(rows).toHaveCount(2);
  await rows.filter({ hasText: '新版组件测试稿' }).getByRole('button', { name: '打开', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('unknown component');
  await expect(rows).toHaveCount(2);
  await rows.filter({ hasText: '灯塔团队知识库' }).getByRole('button', { name: '打开', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(id + '/edit$'));
});

test('the mobile library can still import a JSON backup', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 820 });
  await page.goto('./#/projects');
  const backup = fileURLToPath(new URL('../../../tests/manual/ui-studio/knowledge-navigation/after/knowledge-project.json', import.meta.url));
  await page.getByLabel('导入项目 JSON', { exact: true }).setInputFiles(backup);
  const confirmation = page.getByRole('dialog', { name: '确认导入为新项目' });
  await expect(confirmation.getByText('灯塔团队知识库', { exact: true })).toBeVisible();
  await confirmation.getByRole('button', { name: '确认新 ID 导入' }).click();
  await expect(page).toHaveURL(/\/edit$/);
  await expect(page.getByTestId('studio-editor')).toBeVisible();
});

test('the daily release serves both the effect frame and all coss page blocks', async ({ page, baseURL }) => {
  await page.goto('./#/gallery');
  await expect(page.locator('.sg-card')).toHaveCount(113);
  await expect(page.locator('.sg-effect-card')).toHaveCount(77);
  await expect(page.locator('.sg-card .sg-quick-select')).toHaveCount(37);
  const buttonCard = page.locator('.sg-card').filter({ has: page.getByRole('button', { name: / Button$/ }) });
  await buttonCard.scrollIntoViewIfNeeded();
  await expect.poll(() => buttonCard.evaluate(card => card.querySelector('img')?.naturalWidth ?? 0)).toBe(640);
  await page.getByRole('searchbox', { name: '搜索组件' }).fill('aurora-text');
  await page.getByRole('button', { name: /magicui\/aurora-text$/ }).click();
  const preview = page.locator('[data-frame-state="ready"]');
  await expect(preview).toBeVisible();
  const frame = page.locator('iframe');
  const src = new URL((await frame.getAttribute('src'))!, page.url());
  expect(src.origin).toBe(new URL(baseURL!).origin);
  expect(src.pathname).toBe('/ui-studio/effect-preview.html');
  await page.frameLocator('iframe').getByRole('button', { name: '切换深色', exact: true }).press('Escape');
  await expect(frame).toHaveCount(0);

  await page.getByRole('button', { name: 'coss ui 组件', exact: true }).click();
  const collection = page.getByRole('region', { name: 'coss ui 组件' });
  await expect(collection.getByText('可加入页面', { exact: true })).toHaveCount(12);
  for (const name of ['按钮', '分段控件', '侧栏']) {
    await expect(collection.getByRole('button', { name: `选用 coss ${name}`, exact: true })).toBeEnabled();
  }
});
