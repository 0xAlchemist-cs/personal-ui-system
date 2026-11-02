import { chromium, expect } from '@playwright/test';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { unzipSync, strFromU8 } from 'fflate';

// Phase-1 cross-module consumption journey: ProjectLibrary → SaveBoundary → Workbench →
// StudioEditor → ExportDialog on one dedicated browser profile, including a full browser
// process close/reopen. Only this new journey runs here; the old module matrices stay as recorded.
const root = fileURLToPath(new URL('../../../', import.meta.url));
const out = fileURLToPath(new URL('../../../../../tests/manual/ui-studio/integration-phase1/', import.meta.url));
await mkdir(out, { recursive: true });
const profile = await mkdtemp(`${tmpdir()}/ui-studio-integration-`);
const plugin = { name: 'integration-journey', configureServer(server) {
  server.middlewares.use('/__integration', async (_req, res) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(await server.transformIndexHtml('/__integration', `<!doctype html><html lang="zh-CN"><title>UI Studio 集成消费旅程</title><div id="root"></div><script type="module" src="/src/features/studio/integration-host-entry.tsx"></script></html>`));
  });
} };
const server = await createServer({ root, configFile: false, plugins: [react(), plugin], optimizeDeps: { noDiscovery: true,
  include: ['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','antd','antd/locale/zh_CN','dayjs','fflate','modern-screenshot'] },
  server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
await server.listen();
const origin = server.resolvedUrls.local[0];
// Node-side self-check: the page and its entry module must both transform before any browser runs.
{
  const pageHtml = await (await fetch(new URL('__integration', origin).href)).text();
  const entrySrc = [...pageHtml.matchAll(/<script type="module" src="([^"]+)"/g)].map(match => match[1]).find(src => src.includes('integration-host-entry'));
  if (!entrySrc) throw new Error(`integration page missing host entry module: ${pageHtml.slice(0, 200)}`);
  const entry = await fetch(new URL(`${entrySrc}?import`, origin).href);
  if (!entry.ok) throw new Error(`host entry module failed: ${entry.status} ${(await entry.text()).slice(0, 400)}`);
}
const options = { channel: 'chrome', headless: true, locale: 'zh-CN', timezoneId: 'Asia/Shanghai', deviceScaleFactor: 1, viewport: { width: 1440, height: 900 } };
const checks = []; const errors = [];
const report = { profile, origin, options, started: new Date().toISOString(), checks, errors, passed: false };
const saveStatus = page => page.locator('.sl-session-bar [role="status"]');
const saved = async page => { await expect(saveStatus(page)).toContainText('已保存到本机', { timeout: 15000 }); };
const openProjectRow = (page, title) => page.locator('.sl-projects li').filter({ hasText: title }).getByRole('button', { name: /打\s*开/ });
// Autosave settles asynchronously; assert the durable record, not the transient status bar.
const storedSessionSatisfies = async (page, id, assert, timeout = 15000) => {
  await expect(async () => { const session = await page.evaluate(async projectId => window.api.loadProjectSession(projectId), id); await assert(session); }).toPass({ timeout });
};
const addFromGallery = async (page, cardLabel) => {
  await page.getByRole('button', { name: /01 浏览图库/ }).click(); // adding switches to grouping; come back for the next card
  await page.getByRole('button', { name: cardLabel, exact: true }).click();
  await page.getByRole('button', { name: '加入购物车', exact: true }).click();
};
// Suggestions leave shared (cross-page) items unassigned; assign each into the first page like a user would.
const assignAllPending = async page => {
  for (let guard = 0; guard < 12; guard++) {
    const pending = page.locator('.sc-matrix tbody tr').filter({ hasText: '待分配' });
    if (!(await pending.count())) return;
    await pending.first().locator('input[type="checkbox"]').first().check();
  }
  throw new Error('pending grouping items did not settle');
};
let context; let activePage;
const load = async page => { await page.goto(`${origin}__integration`); await expect(page).toHaveTitle('UI Studio 集成消费旅程'); await page.waitForFunction(() => Boolean(window.api)); await expect(page.getByRole('heading', { name: '项目库', exact: true })).toBeVisible(); };
try {
  context = await chromium.launchPersistentContext(profile, options);
  context.on('page', page => page.on('pageerror', error => errors.push(error.message)));
  report.browser = context.browser().version();
  let page = await context.newPage(); activePage = page; await load(page);

  // --- J1 entry: candidate handoff, on a project created through the real library UI ---
  await page.getByLabel('项目名称', { exact: true }).fill('集成旅程项目'); await page.getByRole('button', { name: '新建项目', exact: true }).click();
  await expect(page.getByRole('heading', { name: '工作稿编辑器' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: /UI STUDIO/ })).toBeVisible();
  await expect(saveStatus(page)).toContainText('已从本机打开');
  const j1Id = await page.evaluate(() => window.api.loadPreferences().then(preferences => preferences.lastOpenProject));
  await page.getByRole('button', { name: /01 浏览图库/ }).click();
  for (const card of ['预览侧栏导航 SidebarNavigation', '预览搜索筛选 SearchFilters', '预览数据概览 StatsOverview', '预览成员表格 DataTable', '预览分页导航 PaginationBar']) await addFromGallery(page, card);
  await expect(page.getByRole('button', { name: /02 购物车与分组 \(5\)/ })).toBeVisible();
  await page.getByRole('button', { name: '建议分组', exact: true }).click();
  await assignAllPending(page);
  await page.getByRole('button', { name: '确认分组并生成', exact: true }).click();
  await expect(page.getByRole('heading', { name: '比较真实的结构差异，再决定起点。' })).toBeVisible();
  await saved(page);
  await storedSessionSatisfies(page, j1Id, session => {
    expect(session.requiresReconfirmation).toBe(false);
    expect(session.project.planConfirmed).toBe(true);
    expect(session.metadata.alternatives).toEqual({});
    expect(session.metadata.confirmedInputKey).toBeTruthy();
  });
  const confirmedInputKeyValid = await page.evaluate(async id => { const session = await window.api.loadProjectSession(id); return session.metadata.confirmedInputKey === window.api.groupingInput(session.project, session.metadata.alternatives); }, j1Id);
  expect(confirmedInputKeyValid).toBe(true);
  checks.push('J1: library-created project → 5 gallery adds → suggested grouping → confirmation commits sidecar {alternatives,confirmedInputKey} and 800ms-saves');

  await page.getByRole('button', { name: '生成方案', exact: true }).click();
  await expect(page.locator('.sc-candidates > li')).toHaveCount(3);
  await page.locator('.sc-candidates > li').nth(1).getByRole('button', { name: '使用此方案并交接' }).click();
  await expect(page.locator('.sc-compare-status')).toContainText('已按所选候选交接工作稿');
  await page.getByTestId('enter-editor').click();
  await expect(page.getByTestId('studio-editor')).toBeVisible();
  await saved(page);
  await storedSessionSatisfies(page, j1Id, session => {
    expect(session.project.workingDoc.revision).toBe(0);
    expect(session.project.candidates.map(item => item.id)).toContain(session.project.sourceVariantId);
  });
  checks.push('J1: three candidates generated; second one handed off and persisted as workingDoc revision 0 with sourceVariantId');

  // One real complete gesture: base padding on the first node, revision +1, autosave.
  const nodeButton = page.locator('.se-tree-select[title]').first();
  await nodeButton.click();
  const paddingField = page.locator('.se-right').getByLabel('padding 0–96', { exact: true });
  await paddingField.fill('20'); await paddingField.press('Enter');
  await expect(page.locator('.se-toolbar .se-tree-kind')).toContainText('revision 1');
  await saved(page);
  checks.push('J1: real style edit via properties panel → complete commit → revision 1 → 800ms autosave');

  // Export from the workbench: writeback keeps the newest workingDoc; ZIP, storage and UI share one revision.
  await page.getByTestId('workbench-export').click();
  await page.getByLabel('项目实际用途').fill('团队管理员检索成员并编辑姓名和邮箱');
  await page.getByLabel('框架', { exact: true }).fill('React'); await page.getByLabel('语言', { exact: true }).fill('TypeScript'); await page.getByLabel('UI 体系').fill('Ant Design');
  await page.getByRole('button', { name: '准备导出版本', exact: true }).click();
  await expect(page.getByRole('region', { name: '冻结导出版本' })).toBeVisible();
  const uiRevision = await page.locator('.se-toolbar .se-tree-kind').textContent();
  const zipDownload = page.waitForEvent('download', { timeout: 120000 });
  await page.getByRole('button', { name: '下载完整参考包', exact: true }).click();
  const zip = await zipDownload; const zipPath = `${out}j1-reference.zip`; await zip.saveAs(zipPath);
  const files = unzipSync(new Uint8Array(await readFile(zipPath)));
  const manifest = JSON.parse(strFromU8(files['manifest.json'])); const exported = JSON.parse(strFromU8(files['project.json']));
  expect(strFromU8(files['prompt.md'])).toContain('团队管理员检索成员并编辑姓名和邮箱');
  expect(exported.purpose).toBe('团队管理员检索成员并编辑姓名和邮箱'); expect(exported.targetStack).toEqual({ framework: 'React', language: 'TypeScript', ui: 'Ant Design' });
  expect(manifest.documents.filter(item => item.edited)).toHaveLength(1);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await storedSessionSatisfies(page, j1Id, session => {
    expect(session.project.workingDoc.revision).toBe(exported.workingDoc.revision);
    expect(session.project.purpose).toBe(exported.purpose);
    expect(session.project.targetStack).toEqual(exported.targetStack);
  });
  expect(uiRevision).toContain(`revision ${exported.workingDoc.revision}`);
  checks.push(`J1: export dialog purpose/stack writeback committed; ZIP project.json+prompt and stored session share workingDoc revision ${exported.workingDoc.revision} — newest draft not lost`);

  // Same project view switches keep editor history; a JSON reload rebuilds it.
  await page.getByRole('button', { name: /02 购物车与分组/ }).click();
  await expect(page.getByRole('heading', { name: '让每个组件有去处。' })).toBeVisible();
  await page.getByRole('button', { name: /03 方案比较/ }).click();
  await expect(page.getByRole('heading', { name: '比较真实的结构差异，再决定起点。' })).toBeVisible();
  await page.getByRole('button', { name: /04 编辑工作稿/ }).click();
  await expect(page.getByTestId('studio-editor')).toBeVisible();
  await expect(page.getByTestId('se-undo')).toBeEnabled();
  await page.getByTestId('se-undo').click();
  await expect(page.locator('.se-toolbar .se-tree-kind')).toContainText('revision 0');
  await page.getByTestId('se-redo').click();
  await expect(page.locator('.se-toolbar .se-tree-kind')).toContainText('revision 1');
  await saved(page);
  checks.push('J1: switching cart/compare/edit within the project keeps history (undo→revision 0, redo→revision 1)');
  const jsonDownload = page.waitForEvent('download');
  await page.getByTestId('se-download-json').click();
  const backup = await jsonDownload; const backupPath = `${out}j1-editor-download.json`; await backup.saveAs(backupPath);
  await page.locator('.se-root input[type="file"]').setInputFiles({ name: 'project.json', mimeType: 'application/json', buffer: await readFile(backupPath) });
  await expect(page.locator('.se-feedback')).toContainText('已从 JSON 恢复项目');
  await expect(page.getByTestId('se-undo')).toBeDisabled();
  await saved(page);
  checks.push('J1: external JSON reload rebuilds history (undo disabled) and commits the restored project');

  await page.getByRole('button', { name: '保存并返回项目库' }).click();
  await expect(page.getByRole('heading', { name: '项目库', exact: true })).toBeVisible();

  // --- Close the whole dedicated browser process, reopen, and restore from storage ---
  const durable = await page.evaluate(async id => window.api.loadProjectSession(id), j1Id);
  await context.close();
  context = await chromium.launchPersistentContext(profile, options);
  context.on('page', page => page.on('pageerror', error => errors.push(error.message)));
  page = await context.newPage(); activePage = page; await load(page);
  const reopened = await page.evaluate(async id => window.api.loadProjectSession(id), j1Id);
  expect(reopened).toEqual(durable);
  await openProjectRow(page, '集成旅程项目').click();
  await expect(page.getByTestId('studio-editor')).toBeVisible();
  await expect(page.locator('.se-toolbar .se-tree-kind')).toContainText(`revision ${reopened.project.workingDoc.revision}`);
  const reopenedSession = await page.evaluate(async id => { const session = await window.api.loadProjectSession(id); return { purpose: session.project.purpose, stack: session.project.targetStack, requiresReconfirmation: session.requiresReconfirmation,
    sidecarValid: session.metadata ? session.metadata.confirmedInputKey === window.api.groupingInput(session.project, session.metadata.alternatives) : false }; }, j1Id);
  expect(reopenedSession.purpose).toBe('团队管理员检索成员并编辑姓名和邮箱'); expect(reopenedSession.stack).toEqual({ framework: 'React', language: 'TypeScript', ui: 'Ant Design' });
  expect(reopenedSession.requiresReconfirmation).toBe(false); expect(reopenedSession.sidecarValid).toBe(true);
  await page.screenshot({ path: `${out}j1-reopened-editor.png`, fullPage: true });
  checks.push('J1: dedicated browser process closed and reopened → project restores to editor with purpose/stack/sidecar and equal session');

  // --- Stale sidecar gate: cart changed after confirmation → reopen demands re-confirmation ---
  await page.getByRole('button', { name: /01 浏览图库/ }).click();
  await addFromGallery(page, '预览操作按钮 Button');
  await saved(page);
  await page.getByRole('button', { name: '保存并返回项目库' }).click();
  await expect(page.getByRole('heading', { name: '项目库', exact: true })).toBeVisible();
  await context.close();
  context = await chromium.launchPersistentContext(profile, options);
  context.on('page', page => page.on('pageerror', error => errors.push(error.message)));
  page = await context.newPage(); activePage = page; await load(page);
  await openProjectRow(page, '集成旅程项目').click();
  await expect(page.getByRole('alert')).toContainText(/重新确认/);
  await expect(page.getByRole('heading', { name: '让每个组件有去处。' })).toBeVisible();
  const gated = await page.evaluate(async id => { const session = await window.api.loadProjectSession(id); return { requiresReconfirmation: session.requiresReconfirmation, revision: session.project.workingDoc.revision }; }, j1Id);
  expect(gated.requiresReconfirmation).toBe(true);
  const workbenchProject = JSON.parse(await page.getByTestId('studio-project').textContent());
  expect(workbenchProject.workingDoc.revision).toBe(gated.revision);
  await page.screenshot({ path: `${out}j1-stale-sidecar-gate.png`, fullPage: true });
  checks.push('J1: cart edit after confirmation stales the sidecar → reopen lands on grouping step with explicit re-confirmation issue and intact draft');
  await page.getByRole('button', { name: '保存并返回项目库' }).click();
  await expect(page.getByRole('heading', { name: '项目库', exact: true })).toBeVisible();

  // --- J2 entry: nothing liked → free assembly draft ---
  await page.getByLabel('项目名称', { exact: true }).fill('自由拼装旅程'); await page.getByRole('button', { name: '新建项目', exact: true }).click();
  await expect(page.getByLabel('图库筛选')).toBeVisible();
  await addFromGallery(page, '预览操作按钮 Button');
  await expect(page.getByRole('heading', { name: '把选择，组织成页面。' })).toBeVisible();
  await page.getByRole('button', { name: '建议分组', exact: true }).click();
  // A lone primitive gets no suggested page; create one explicitly, then assign the button into it.
  await page.getByLabel('新页面名称', { exact: true }).fill('工具页');
  await page.getByRole('button', { name: '新建页面', exact: true }).click();
  await assignAllPending(page);
  await page.getByRole('button', { name: '确认分组并生成', exact: true }).click();
  await page.getByRole('button', { name: '生成方案', exact: true }).click();
  await page.getByRole('button', { name: '都不喜欢，自己拼装', exact: true }).click();
  await expect(page.locator('.sc-compare-status')).toContainText('已创建自由拼装稿');
  await page.getByTestId('enter-editor').click();
  await expect(page.getByTestId('studio-editor')).toBeVisible();
  const insertButton = page.locator('.se-insert-list').getByRole('button', { name: '操作按钮', exact: true });
  await expect(insertButton).toBeVisible();
  await insertButton.click();
  await expect(page.locator('.se-toolbar .se-tree-kind')).toContainText('revision 1');
  await saved(page);
  const j2Id = await page.evaluate(() => window.api.loadPreferences().then(preferences => preferences.lastOpenProject));
  await storedSessionSatisfies(page, j2Id, session => {
    expect(Object.values(session.project.workingDoc.nodes).map(node => node.componentId)).toContain('Button');
    expect(session.project.sourceVariantId).toBeNull();
  });
  checks.push('J2: all-disliked → free assembly draft with empty structure and cart insert zone; inserted Button committed and autosaved');

  await page.getByTestId('workbench-export').click();
  await expect(page.getByLabel('全部三套（工作稿仅替换其来源候选）')).toBeDisabled();
  await expect(page.getByRole('dialog')).toContainText('自由拼装只有一份工作稿');
  await page.getByLabel('项目实际用途').fill('个人工具页面实施参考');
  await page.getByRole('button', { name: '准备导出版本', exact: true }).click();
  const j2ZipDownload = page.waitForEvent('download', { timeout: 120000 });
  await page.getByRole('button', { name: '下载完整参考包', exact: true }).click();
  const j2Zip = await j2ZipDownload; const j2Path = `${out}j2-free-reference.zip`; await j2Zip.saveAs(j2Path);
  const j2Files = unzipSync(new Uint8Array(await readFile(j2Path)));
  const j2Exported = JSON.parse(strFromU8(j2Files['project.json']));
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: '保存并返回项目库' }).click();
  await expect(page.getByRole('heading', { name: '项目库', exact: true })).toBeVisible();
  await storedSessionSatisfies(page, j2Id, session => {
    expect(j2Exported.workingDoc.revision).toBe(session.project.workingDoc.revision);
    expect(session.project.purpose).toBe('个人工具页面实施参考');
  });
  checks.push('J2: all-scope honestly disabled for a free draft; final export ZIP revision equals the stored revision after a flushed leave');

  await context.close();
  context = await chromium.launchPersistentContext(profile, options);
  context.on('page', page => page.on('pageerror', error => errors.push(error.message)));
  page = await context.newPage(); activePage = page; await load(page);
  await openProjectRow(page, '自由拼装旅程').click();
  await expect(page.getByTestId('studio-editor')).toBeVisible();
  const j2Reopened = await page.evaluate(async id => { const session = await window.api.loadProjectSession(id); return { componentIds: Object.values(session.project.workingDoc.nodes).map(node => node.componentId), revision: session.project.workingDoc.revision, purpose: session.project.purpose }; }, j2Id);
  expect(j2Reopened.componentIds).toContain('Button'); expect(j2Reopened.revision).toBe(j2Exported.workingDoc.revision); expect(j2Reopened.purpose).toBe('个人工具页面实施参考');
  await page.screenshot({ path: `${out}j2-reopened-editor.png`, fullPage: true });
  checks.push('J2: browser process reopened → free-assembly project restores with inserted Button, same revision and persisted purpose');
  report.passed = true;
} catch (error) {
  report.failure = error.stack;
  if (activePage && !activePage.isClosed()) { report.dom = await activePage.locator('body').innerText(); await activePage.screenshot({ path: `${out}failure-${Date.now()}.png`, fullPage: true }); }
  console.error(error); process.exitCode = 1;
} finally {
  if (context) await context.close();
  await server.close();
  report.ended = new Date().toISOString();
  await writeFile(`${out}browser-results.json`, JSON.stringify(report, null, 2));
}
console.log(JSON.stringify(report, null, 2));
