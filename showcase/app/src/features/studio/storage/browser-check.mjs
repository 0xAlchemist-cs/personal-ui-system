import { chromium, expect } from '@playwright/test';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../../../', import.meta.url));
const out = fileURLToPath(new URL('../../../../../../tests/manual/ui-studio/m07-core/', import.meta.url));
const profile = await mkdtemp(`${tmpdir()}/ui-studio-m07-test-`);
const harness = { name: 'm07-isolated-harness', configureServer(server) {
server.middlewares.use('/__m07', async (_req, res) => {
  res.setHeader('Content-Type', 'text/html');
  res.end(await server.transformIndexHtml('/__m07', `<!doctype html><title>M07 isolated IndexedDB harness</title><script type="module">
    try { window.m07 = {
      ...await import('/src/features/studio/storage/projects.ts'),
      ...await import('/src/features/studio/storage/preferences.ts'),
      ...await import('/src/features/studio/storage/autosave.ts'),
      ...await import('/src/features/studio/document/project.ts'),
      ...await import('/src/features/studio/export/test-fixtures.ts'),
      ...await import('/src/features/studio/cart/transitions.ts'),
      ...await import('/src/features/studio/gallery/registry.tsx'),
    }; } catch (error) { window.m07error = error.message; }
  </script>`));
});
} };
const server = await createServer({ root, configFile: false, plugins: [react(), harness],
  optimizeDeps: { noDiscovery: true, include: ['react', 'react-dom', 'react-dom/client', 'react/jsx-runtime', 'react/jsx-dev-runtime', 'antd', 'antd/locale/zh_CN', 'dayjs', 'fflate'] },
  server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
await server.listen();
const origin = server.resolvedUrls.local[0];
const options = { channel: 'chrome', headless: true, locale: 'zh-CN', timezoneId: 'Asia/Shanghai', viewport: { width: 1000, height: 700 } };
let context;
const checks = [];
const errors = [];
const report = { baseline: '595f10d58ee0f552963c802cb8dc615a88d741f6', profile, origin, checks, errors, passed: false };
const load = async page => {
  await page.goto(`${origin}__m07`);
  await expect(page).toHaveTitle('M07 isolated IndexedDB harness');
  await page.waitForFunction(() => Boolean(window.m07 || window.m07error), null, { timeout: 120000 });
  const error = await page.evaluate(() => window.m07error);
  if (error) throw new Error(error);
};
try {
  context = await chromium.launchPersistentContext(profile, options);
  context.on('page', page => page.on('pageerror', error => errors.push(error.message)));
  report.browser = context.browser().version();
  let page = await context.newPage(); await load(page);
  const initial = await page.evaluate(async () => {
    const m = window.m07;
    const project = m.exportProject(true); project.id = 'm07-test-complete'; project.title = 'M07 专用测试项目';
    project.generationHistory = project.candidates.map(candidate => ({ inputKey: candidate.inputKey, signatures: project.candidates.filter(item => item.inputKey === candidate.inputKey).map(item => item.signature) })).slice(0, 1);
    const node = Object.values(project.workingDoc.nodes).find(item => item.sourceCartId);
    node.overrides.mobile = { fontSize: 21, padding: 9 }; node.overrides.tablet = { widthMode: 'fixed', width: 360 };
    const metadata = { alternatives: {}, confirmedInputKey: m.groupingInput(project) };
    await m.saveProject(project, metadata);
    const loaded = await m.loadProjectSession(project.id);
    const first = m.saveProject({ ...project, title: 'old' });
    const secondProject = structuredClone(project); secondProject.title = 'new'; secondProject.workingDoc.revision++;
    const second = m.saveProject(secondProject); secondProject.title = 'caller mutation';
    await Promise.all([first, second]);
    const latest = await m.loadProjectSession(project.id);
    return { project, loaded, latest, expectedLatest: { ...project, title: 'new', workingDoc: { ...project.workingDoc, revision: project.workingDoc.revision + 1 } } };
  });
  expect(initial.loaded.project).toEqual(initial.project);
  expect(initial.loaded.requiresReconfirmation).toBe(false);
  expect(initial.latest.project).toEqual(initial.expectedLatest);
  expect(initial.latest.metadata).toEqual(initial.loaded.metadata);
  checks.push('Full project JSON equality: cart/pagePlan/candidates/history/workingDoc/device overrides/source relations; ordered writes snapshot caller data; single-argument save preserves sidecar');

  const crud = await page.evaluate(async () => {
    const m = window.m07; const before = await m.loadProject('m07-test-complete');
    const created = await m.newProject('新建专用测试');
    await m.renameProject(created.id, '已改名'); const renamed = await m.loadProject(created.id);
    const copy = await m.duplicateProject(before.id);
    const prepared = m.prepareProjectImport(m.serializeProject(before));
    const beforeConfirm = await m.listProjects();
    const imported = await m.confirmProjectImport(prepared);
    const randomUUID = crypto.randomUUID;
    crypto.randomUUID = () => before.id;
    let collisionRejected = false;
    try { await m.confirmProjectImport(prepared); } catch { collisionRejected = true; }
    finally { crypto.randomUUID = randomUUID; }
    const opened = await m.openProject(before.id);
    await m.deleteProject(created.id);
    return { before, renamed, copy, prepared, beforeConfirm, imported, collisionRejected, original: await m.loadProject(before.id),
      deleted: await m.loadProject(created.id), opened, preferences: await m.loadPreferences() };
  });
  expect(crud.renamed.title).toBe('已改名'); expect(crud.deleted).toBeNull();
  expect(crud.copy.id).not.toBe(crud.before.id); expect(crud.imported.project.id).not.toBe(crud.before.id);
  expect({ ...crud.copy, id: crud.before.id, title: crud.before.title }).toEqual(crud.before);
  expect({ ...crud.imported.project, id: crud.before.id }).toEqual(crud.before);
  expect(crud.beforeConfirm).toHaveLength(3); expect(crud.original).toEqual(crud.before);
  expect(crud.collisionRejected).toBe(true);
  expect(crud.imported.requiresReconfirmation).toBe(false); expect(crud.preferences.lastOpenProject).toBe(crud.before.id);
  checks.push('Create/read/rename/copy/delete/open; prepare import writes nothing; confirmed import assigns new ID without overwrite and retains internal relationships; ordinary legacy import stays usable');

  const recovery = await page.evaluate(async () => {
    const m = window.m07; const project = await m.loadProject('m07-test-complete'); const errors = [];
    const beforeIds = await m.listProjects();
    for (const text of ['{bad', m.serializeProject(project).replace('"1.0"', '"9.0"'), m.serializeProject(project).replace('Hero', 'UnknownComponent')]) {
      try { m.prepareProjectImport(text); } catch (error) { errors.push(error.message); }
    }
    const beforeCart = m.serializeProject(project.cart);
    const favorite = { componentId: 'Hero', variantId: 'default' };
    await Promise.all([m.setFavorite(favorite, true), m.setFavorite(favorite, true), m.setFavorite({ componentId: 'missing', variantId: 'old' }, true)]);
    const favorites = await m.loadPreferences();
    await m.setFavorite(favorite, false); const after = await m.loadPreferences();
    const resolved = m.resolveFavorites(after.favorites, m.COMPONENTS);
    return { errors, beforeIds, afterIds: await m.listProjects(), unchanged: JSON.stringify(await m.loadProject(project.id)) === JSON.stringify(project),
      beforeCart, afterCart: m.serializeProject(project.cart), favorites, after, resolved };
  });
  expect(recovery.errors).toHaveLength(3); expect(recovery.afterIds).toEqual(recovery.beforeIds); expect(recovery.unchanged).toBe(true);
  expect(recovery.favorites.favorites).toHaveLength(2); expect(recovery.after.favorites).toHaveLength(1);
  expect(recovery.resolved[0].available).toBe(false); expect(recovery.afterCart).toBe(recovery.beforeCart);
  expect(recovery.after.lastOpenProject).toBe('m07-test-complete');
  checks.push('Bad JSON/version/unknown component preserve current and database data; concurrent favorite dedupe, cancellation and invalid favorite retention leave cart and lastOpenProject intact');

  const sidecar = await page.evaluate(async () => {
    const m = window.m07; const project = m.createProject('双导航专用测试'); project.id = 'm07-test-navigation';
    project.cart = ['SiteHeader', 'SidebarNavigation'].map((componentId, i) => ({ id: `nav-${i}`, componentId, variantId: 'default', props: structuredClone(m.getDefinition(componentId).variants[0].props) }));
    project.pagePlan = { pages: [{ id: 'page', title: '首页', kind: 'marketing' }], assignments: { page: ['nav-0', 'nav-1'] } }; project.planConfirmed = true;
    await m.saveProject(project); const legacy = await m.loadProjectSession(project.id);
    const alternatives = { page: ['nav-1'] }; const metadata = { alternatives, confirmedInputKey: m.groupingInput(project, alternatives) };
    await m.saveProject(project, metadata); const valid = await m.loadProjectSession(project.id);
    const copy = await m.duplicateProject(project.id); const copySession = await m.loadProjectSession(copy.id);
    const imported = await m.confirmProjectImport(m.prepareProjectImport(m.serializeProject(project)));
    project.cart[0].props.title = 'changed'; await m.saveProject(project);
    const stale = await m.loadProjectSession(project.id);
    await m.renameProject(project.id, 'stale renamed'); const renamedStale = await m.loadProjectSession(project.id);
    return { legacy, valid, copySession, imported, stale, renamedStale };
  });
  expect(sidecar.legacy.requiresReconfirmation).toBe(true); expect(sidecar.valid.requiresReconfirmation).toBe(false);
  expect(sidecar.valid.metadata.alternatives).toEqual({ page: ['nav-1'] }); expect(sidecar.copySession.metadata).toEqual(sidecar.valid.metadata);
  expect(sidecar.imported.requiresReconfirmation).toBe(true); expect(sidecar.stale.metadata).toBeNull(); expect(sidecar.stale.requiresReconfirmation).toBe(true);
  expect(sidecar.renamedStale.requiresReconfirmation).toBe(true);
  checks.push('Real database legacy dual-navigation requires confirmation; valid sidecar and copy restore alternatives; file import omits sidecar and requires confirmation for conflict; stale confirmation is not activated even after rename');

  const failure = await page.evaluate(async () => {
    const m = window.m07; const project = await m.loadProject('m07-test-complete'); const states = [];
    const saver = m.createProjectSaver(state => states.push(state)); saver.schedule(project); await saver.flush();
    const originalPut = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...args) { const request = originalPut.apply(this, args); if (this.name === 'projects') this.transaction.abort(); return request; };
    const edited = structuredClone(project); edited.title = 'recover after abort'; saver.schedule(edited);
    let failed = false;
    try { await saver.flush(); } catch { failed = true; } finally { IDBObjectStore.prototype.put = originalPut; }
    const state = saver.getState(); const memory = saver.getProject(); const json = saver.getJson(); const onDisk = await m.loadProject(project.id);
    await saver.retry(); const recovered = await m.loadProject(project.id); saver.dispose();
    return { failed, state, memory, json, onDisk, recovered, states };
  });
  expect(failure.failed).toBe(true); expect(failure.state.status).toBe('unsaved'); expect(failure.state.reason).toBe('error'); expect(failure.state).not.toHaveProperty('savedAt');
  expect(JSON.parse(failure.json)).toEqual(failure.memory); expect(failure.onDisk.title).toBe('new'); expect(failure.recovered.title).toBe('recover after abort');
  checks.push('Actual IndexedDB transaction abort clears saved state, retains memory and serializable JSON, keeps previous disk version, and retries successfully');
  const expected = await page.evaluate(async () => ({ project: await window.m07.loadProject('m07-test-complete'), preferences: await window.m07.loadPreferences(),
    sessions: await Promise.all((await window.m07.listProjects()).map(item => window.m07.loadProjectSession(item.id))) }));
  await context.close(); context = null;
  // A fresh browser process/context with exactly the same isolated profile, not storageState injection.
  context = await chromium.launchPersistentContext(profile, options); page = await context.newPage(); await load(page);
  const reopened = await page.evaluate(async () => ({ project: await window.m07.loadProject('m07-test-complete'), preferences: await window.m07.loadPreferences(),
    sessions: await Promise.all((await window.m07.listProjects()).map(item => window.m07.loadProjectSession(item.id))) }));
  expect(reopened).toEqual(expected);
  checks.push('Closed persistent context/browser process, reopened same dedicated profile and origin, recovered every project session including valid/stale sidecars and confirmation semantics, complete project JSON and preferences exactly');
  report.passed = true;
} catch (error) {
  errors.push(error.stack ?? String(error)); process.exitCode = 1;
} finally {
  if (context) await context.close(); await server.close();
  await mkdir(out, { recursive: true });
  report.finishedAt = new Date().toISOString();
  await writeFile(`${out}browser-results.json`, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
}
