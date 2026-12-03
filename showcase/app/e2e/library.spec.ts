import { test, expect, chromium, type Page } from '@playwright/test';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { CATALOG } from '../src/features/studio/gallery/catalog';
import { magicuiEntries } from '../src/features/studio/library/catalog';

const evidence = path.resolve(import.meta.dirname, '../../../tests/manual/component-library/s02', process.env.LIBRARY_RUN || 'run-01');
test.beforeEach(async () => { await mkdir(evidence, { recursive: true }); });
async function openEffect(page: Page, slug: string) {
  await page.getByRole('button', { name: new RegExp(`magicui/${slug}$`) }).click();
  await expect(page.locator('[data-frame-state="ready"]')).toBeVisible();
}
async function closeFromFrame(page: Page) {
  await page.frameLocator('iframe').getByRole('button', { name: '切换深色', exact: true }).focus();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('iframe')).toHaveCount(0);
}

for (const width of [375, 768, 1440]) test(`gallery and prompt readable at ${width}`, async ({ page }) => {
  const scripts: string[] = [];
  page.on('request', request => { if (request.resourceType() === 'script') scripts.push(request.url()); });
  await page.setViewportSize({ width, height: 900 });
  await page.goto('/');
  await expect(page.locator('.sg-card')).toHaveCount(CATALOG.length + magicuiEntries.length);
  await expect(page.locator('iframe')).toHaveCount(0);
  expect(scripts.some(url => /aurora-text-demo|magic-card-demo|confetti-demo/.test(url))).toBe(false);
  const firstImage = page.locator('.sg-effect-card img').first();
  await expect(firstImage).toBeVisible();
  expect(await firstImage.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBe(960);
  const featureCover = page.locator('.sg-card-image img').first();
  expect((await featureCover.boundingBox())!.y).toBeLessThan(620);
  await page.screenshot({ path: path.join(evidence, `gallery-${width}.png`) });
  await page.locator('.sg-legacy-filters summary').click();
  await page.getByLabel('来源', { exact: true }).selectOption('magicui');
  await page.getByLabel('效果分类', { exact: true }).selectOption('text');
  await expect(page.locator('.sg-card')).toHaveCount(magicuiEntries.filter(entry => entry.category === 'text').length);
  await openEffect(page, 'aurora-text');
  await expect(page.getByRole('button', { name: '加入购物车', exact: true })).toHaveCount(0);
  await page.getByText('查看完整提示词', { exact: true }).click();
  await expect(page.getByRole('textbox', { name: '完整中文提示词' })).toHaveValue(/37ce829f18dd7d0a7219531a4249b664419933ea/);
  await page.screenshot({ path: path.join(evidence, `aurora-detail-${width}.png`) });
  await page.getByRole('button', { name: '复制提示词', exact: true }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: path.join(evidence, `prompt-${width}.png`) });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await closeFromFrame(page);
  await expect(page.getByRole('button', { name: /magicui\/aurora-text$/ })).toBeFocused();
  await expect(page.getByLabel('来源', { exact: true })).toHaveValue('magicui');
  await expect(page.getByLabel('效果分类', { exact: true })).toHaveValue('text');
});

test('effect search, copy shortcut and category browsing preserve the gallery route', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 900 });
  await page.goto('/');
  await page.getByRole('searchbox', { name: '搜索组件' }).fill('Globe');
  const play = page.getByRole('button', { name: /magicui\/globe$/ });
  await play.click();
  await expect(page.locator('[data-frame-state="ready"]')).toBeVisible();
  const route = page.url();
  await page.getByRole('button', { name: /跳到复制区/ }).click();
  await expect(page.getByRole('region', { name: 'Globe 专属提示词' }).locator('..')).toBeFocused();
  expect(page.url()).toBe(route);
  await closeFromFrame(page);
  await expect(play).toBeFocused();
  await page.getByRole('searchbox', { name: '搜索组件' }).clear();
  await page.getByRole('button', { name: /^动效 \d/ }).click();
  await page.getByRole('button', { name: '文字动效', exact: true }).click();
  await expect(page.locator('.sg-card')).toHaveCount(magicuiEntries.filter(entry => entry.category === 'text').length);
});

test('real clipboard, other previews, legacy variant/props/cart and favorites', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  const color = await page.locator('.sa-nav').evaluate(el => getComputedStyle(el).color);
  for (const slug of ['magic-card', 'confetti']) {
    await openEffect(page, slug);
    await page.getByRole('button', { name: '复制提示词', exact: true }).click();
    await expect(page.getByText('已复制完整提示词', { exact: true })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(slug);
    await page.screenshot({ path: path.join(evidence, `${slug}-detail.png`) });
    await closeFromFrame(page);
  }
  expect(await page.locator('.sa-nav').evaluate(el => getComputedStyle(el).color)).toBe(color);
  await page.locator('.sg-legacy-filters summary').click();
  await page.getByLabel('类别', { exact: true }).selectOption('primitive');
  await page.getByRole('searchbox').fill('Button');
  await page.getByRole('button', { name: / Button$/ }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('变体', { exact: true }).selectOption('disabled');
  await dialog.getByLabel('预览风格').selectOption('developer-editorial');
  await dialog.getByRole('button', { name: '复制提示词', exact: true }).click();
  await expect(dialog.getByText('已复制完整提示词', { exact: true })).toBeVisible();
  await dialog.getByLabel('按钮文字', { exact: true }).fill('S02 真实操作');
  await dialog.getByText('查看完整提示词', { exact: true }).click();
  await expect(dialog.getByRole('textbox', { name: '完整中文提示词' })).toHaveValue(/S02 真实操作/);
  await expect(dialog.getByText('已复制完整提示词', { exact: true })).toHaveCount(0);
  await dialog.getByRole('button', { name: '收藏组件', exact: true }).click();
  await expect(dialog.getByRole('button', { name: '取消收藏', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await dialog.getByRole('button', { name: '加入购物车', exact: true }).click();
  await expect(page).toHaveURL(/\/cart$/);
  await expect(page.locator('pre[data-testid="studio-project"]')).toContainText('S02 真实操作');
  await expect(page.locator('pre[data-testid="studio-project"]')).toContainText('disabled');
});

test('clipboard refusal selects text; loader failure retries without losing filters', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => { throw new DOMException('test refusal', 'NotAllowedError'); } } }));
  await page.goto('/');
  await page.getByRole('searchbox').fill('confetti');
  let reject = true;
  await page.route('**/assets/confetti-demo-*.js', route => reject ? route.abort('failed') : route.continue());
  await page.getByRole('button', { name: /magicui\/confetti$/ }).click();
  await expect(page.locator('[data-frame-state="error"]')).toBeVisible();
  await page.screenshot({ path: path.join(evidence, 'loader-error.png') });
  reject = false;
  await page.locator('.frame-error').getByRole('button', { name: '重试', exact: true }).click();
  await expect(page.locator('[data-frame-state="ready"]')).toBeVisible();
  await page.getByRole('button', { name: '复制提示词', exact: true }).click();
  await expect(page.getByText(/未能访问剪贴板/)).toBeVisible();
  const text = page.getByRole('textbox', { name: '完整中文提示词' });
  await expect(text).toBeFocused();
  expect(await text.evaluate((el: HTMLTextAreaElement) => el.selectionEnd - el.selectionStart)).toBeGreaterThan(1000);
  await page.screenshot({ path: path.join(evidence, 'clipboard-refused-recovered.png') });
  await closeFromFrame(page);
  await expect(page.getByRole('searchbox')).toHaveValue('confetti');
});

test('missing cover stays honest; keyboard can enter and leave the iframe', async ({ page }) => {
  await page.route('**/library-covers/magicui-s01/magic-card.png', route => route.abort());
  await page.goto('/');
  const card = page.locator('.sg-effect-card').filter({ has: page.getByRole('button', { name: /magicui\/magic-card$/ }) });
  await expect(card.getByText('封面暂不可用', { exact: true })).toBeVisible();
  await card.getByRole('button').focus(); await page.keyboard.press('Enter');
  await expect(page.locator('[data-frame-state="ready"]')).toBeVisible();
  await page.locator('.frame-toolbar').getByRole('button').focus();
  await page.keyboard.press('Tab');
  await expect(page.frameLocator('iframe').getByRole('button', { name: '切换深色', exact: true })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(page.locator('.frame-toolbar').getByRole('button')).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(card.getByRole('button')).toBeFocused();
  await page.screenshot({ path: path.join(evidence, 'missing-cover-keyboard-restored.png') });
});

test('existing project editor history survives gallery and iframe visit', async ({ page }) => {
  await page.goto('/');
  for (const id of ['SidebarNavigation', 'SearchFilters', 'StatsOverview', 'DataTable', 'PaginationBar']) {
    if (await page.getByRole('button', { name: '01 浏览图库', exact: true }).count()) await page.getByRole('button', { name: '01 浏览图库', exact: true }).click();
    await page.getByRole('searchbox').fill(id);
    await page.getByRole('button', { name: new RegExp(` ${id}$`) }).click();
    await page.getByRole('dialog').getByRole('button', { name: '加入购物车', exact: true }).click();
    await expect(page).toHaveURL(/\/cart$/);
  }
  await page.getByLabel('新页面名称', { exact: true }).fill('S02 隔离会话');
  await page.getByRole('combobox', { name: /^页面用途/ }).selectOption('dashboard');
  await page.getByRole('button', { name: '新建页面', exact: true }).click();
  for (const checkbox of await page.locator('.sc-matrix input').all()) await checkbox.check();
  await page.getByRole('button', { name: '确认分组并生成' }).click();
  await page.getByRole('button', { name: '生成方案', exact: true }).click();
  await page.getByRole('button', { name: '选这套，开始编辑' }).nth(1).click();
  await page.locator('.se-tree-select').filter({ hasText: 'StatsOverview' }).click();
  const title = page.locator('.se-right').getByLabel('标题', { exact: true });
  await title.fill('S02 历史仍在'); await title.press('Tab');
  await expect(page.getByTestId('se-undo')).toBeEnabled();
  await page.getByRole('button', { name: '01 浏览图库', exact: true }).click();
  await page.getByRole('searchbox').fill('aurora');
  await openEffect(page, 'aurora-text'); await closeFromFrame(page);
  await page.getByRole('button', { name: '04 编辑工作稿', exact: true }).click();
  await expect(title).toHaveValue('S02 历史仍在');
  await page.getByTestId('se-undo').click();
  await expect(title).toHaveValue('演示成员概览');
  await page.getByTestId('se-redo').click();
  await expect(title).toHaveValue('S02 历史仍在');
  await page.screenshot({ path: path.join(evidence, 'history-preserved.png') });
});

test('legacy scene filter and member page remain usable without effect styles', async ({ page }) => {
  await page.goto('/');
  await page.locator('.sg-legacy-filters summary').click();
  await page.getByLabel('来源', { exact: true }).selectOption('personal-ui');
  await page.getByLabel('使用场景', { exact: true }).selectOption('blog');
  await expect(page.locator('.sg-effect-card')).toHaveCount(0);
  await page.getByRole('searchbox').fill('ArticleDetail');
  await expect(page.locator('.sg-card')).toHaveCount(1);
  await page.getByRole('button', { name: / ArticleDetail$/ }).click();
  await page.getByText('查看完整提示词', { exact: true }).click();
  await expect(page.getByRole('textbox', { name: '完整中文提示词' })).toHaveValue(/body.*正文/);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const effects: string[] = [];
  page.on('request', request => { if (/effects-.*\.css|effect-preview\.html/.test(request.url())) effects.push(request.url()); });
  await page.goto('/#/examples/members');
  await expect(page.getByRole('status')).toHaveText('共 30 位成员 · 第 1–10 位');
  await page.getByRole('textbox', { name: '姓名或邮箱', exact: true }).fill('MEMBER0');
  await expect(page.getByRole('status')).toHaveText('共 9 位成员 · 第 1–9 位');
  expect(effects).toEqual([]);
  await page.screenshot({ path: path.join(evidence, 'members-adjacent.png') });
});

test('native Chromium 200 percent zoom, not CSS emulation', async ({ baseURL }) => {
  const extension = path.resolve(import.meta.dirname, '../../../docs/records/component-library/evidence/s02/zoom-extension');
  const profile = await mkdtemp(path.join(os.tmpdir(), 's02-zoom-'));
  const context = await chromium.launchPersistentContext(profile, { channel: 'chromium', headless: true, viewport: { width: 1440, height: 900 }, args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`] });
  try {
    const worker = context.serviceWorkers()[0] || await context.waitForEvent('serviceworker');
    const page = context.pages()[0]!;
    const targetUrl = process.env.LIBRARY_URL || baseURL!;
    await page.goto(targetUrl);
    const zoom = await worker.evaluate(async target => {
      // Browser extension API runs only in this fresh automation profile.
      const api = (globalThis as unknown as { chrome: { tabs: { query: (query: object) => Promise<{ id: number; url: string }[]>; setZoom: (id: number, zoom: number) => Promise<void>; getZoom: (id: number) => Promise<number> } } }).chrome;
      const tabs = await api.tabs.query({}); const tab = tabs.find(tab => tab.url.startsWith(target))!;
      await api.tabs.setZoom(tab.id, 2); return api.tabs.getZoom(tab.id);
    }, targetUrl);
    expect(zoom).toBe(2);
    await expect.poll(() => page.evaluate(() => innerWidth)).toBe(720);
    const metrics = await page.evaluate(() => ({ devicePixelRatio, innerWidth, cssZoom: getComputedStyle(document.documentElement).zoom }));
    expect(metrics.devicePixelRatio).toBe(2); expect(metrics.cssZoom).toBe('1');
    await writeFile(path.join(evidence, 'native-zoom.json'), JSON.stringify({ zoom, metrics, method: 'chrome.tabs.setZoom in disposable local extension/profile' }, null, 2));
    await page.screenshot({ path: path.join(evidence, 'gallery-native-200.png') });
    await openEffect(page, 'magic-card');
    // Chromium's screenshot clip is offset when a fixed modal opens above a scrolled,
    // natively zoomed page. Reset only the background scroll; keep the real browser zoom.
    await page.evaluate(() => scrollTo(0, 0));
    await page.getByRole('dialog').evaluate(async element => { await Promise.all(element.getAnimations({ subtree: true }).filter(animation => animation.effect?.getTiming().iterations !== Infinity).map(animation => animation.finished)); });
    await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    await page.screenshot({ path: path.join(evidence, 'detail-native-200.png') });
    await page.getByRole('button', { name: '复制提示词', exact: true }).scrollIntoViewIfNeeded();
    await page.evaluate(() => scrollTo(0, 0));
    await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    await page.screenshot({ path: path.join(evidence, 'prompt-native-200.png') });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await closeFromFrame(page);
  } finally { await context.close(); }
});
