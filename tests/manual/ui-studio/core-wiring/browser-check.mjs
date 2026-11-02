import { createRequire } from 'node:module';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../../../../showcase/app/', import.meta.url));
const out = fileURLToPath(new URL('./', import.meta.url));
const require = createRequire(`${root}package.json`);
const { chromium, expect } = require('@playwright/test');
const { createServer } = await import(pathToFileURL(require.resolve('vite')));
const { default: react } = await import(pathToFileURL(require.resolve('@vitejs/plugin-react')));
const { unzipSync, strFromU8 } = await import(pathToFileURL(require.resolve('fflate')));
const profile = await mkdtemp(`${tmpdir()}/ui-studio-core-wiring-`);
const modules = ['document/project', 'document/working-doc', 'document/commands', 'document/styles',
  'layouts/fixtures', 'layouts/generate', 'cart/transitions', 'gallery/registry',
  'storage/projects', 'storage/autosave', 'export/snapshot', 'export/build-prompt', 'export/bundle', 'export/test-fixtures'];
const harness = { name: 'core-wiring-isolated-harness', configureServer(server) {
  server.middlewares.use('/__core_wiring', async (_req, res) => {
    res.setHeader('Content-Type', 'text/html');
    res.end(await server.transformIndexHtml('/__core_wiring', `<!doctype html><title>Core wiring isolated harness</title><script type="module">
      try { window.core = Object.assign({}, ...await Promise.all(${JSON.stringify(modules)}.map(name => import('/src/features/studio/' + name + (name === 'gallery/registry' ? '.tsx' : '.ts'))))); }
      catch (error) { window.coreError = error.message; }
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
const report = { baseline: '1cfe1022fc99ae0ff7c7ee1001a1485a0f7125f8', profile, origin,
  capture: 'Explicit fixture adapter; transparent pixel strips, NOT actual page PNG', checks: [], errors: [], passed: false };
const load = async page => {
  page.on('pageerror', error => report.errors.push(error.message));
  await page.goto(`${origin}__core_wiring`);
  await expect(page).toHaveTitle('Core wiring isolated harness');
  await page.waitForFunction(() => Boolean(window.core || window.coreError), null, { timeout: 120000 });
  const error = await page.evaluate(() => window.coreError);
  if (error) throw new Error(error);
};
try {
  context = await chromium.launchPersistentContext(profile, options);
  report.browser = context.browser().version();
  let page = await context.newPage(); await load(page);
  const edit = await page.evaluate(async () => {
    const m = window.core;
    let project = m.fixtureA();
    project.id = 'core-wiring-navigation'; project.title = '核心接线 TEST FIXTURE';
    project.purpose = '编辑官网文案与自由区域，在手机覆盖后保存恢复并导出实施参考';
    const alternate = { id: 'alternative-nav', componentId: 'SidebarNavigation', variantId: 'default',
      props: structuredClone(m.getDefinition('SidebarNavigation').variants[0].props) };
    project.cart.push(alternate); project.pagePlan.assignments['page-1'].push(alternate.id);
    const alternatives = { 'page-1': [alternate.id] };
    project = m.confirmPlan(project, alternatives);
    const metadata = { alternatives, confirmedInputKey: m.groupingInput(project, alternatives) };
    project = m.acceptCandidateBatch(project, m.generateCandidates(project, 42, { alternatives }));
    project = m.createWorkingDoc(project, project.candidates[1].id);
    const before = structuredClone(project);
    const doc = project.workingDoc;
    const hero = Object.values(doc.nodes).find(node => node.componentId === 'Hero');
    const sibling = Object.values(doc.nodes).find(node => node.componentId === 'FeatureGrid');
    const parent = doc.nodes[doc.pages[0].rootNodeId];
    // The properties form validates merged external values once before committing commands.
    const props = m.getDefinition('Hero').validateProps({ ...hero.props, title: '已编辑的官网标题' });
    const editedHistory = m.executeBatch(m.createHistory(doc), [
      { type: 'set-layout', nodeId: parent.id, mode: 'free', style: { width: 1440, height: 1200 } },
      { type: 'set-props', nodeId: hero.id, patch: props },
      { type: 'set-style', nodeId: hero.id, device: 'base', patch: { color: { kind: 'hex', value: '#123456' }, position: 'free', x: 620, y: 40, widthMode: 'fixed', width: 640, heightMode: 'fixed', height: 240 } },
      { type: 'set-style', nodeId: hero.id, device: 'mobile', patch: { x: 16, y: 24, width: 343, color: { kind: 'hex', value: '#654321' } } },
      { type: 'move', nodeId: sibling.id, parentId: parent.id, index: 0 },
      { type: 'move', nodeId: hero.id, parentId: parent.id, index: 0 },
      { type: 'move', nodeId: hero.id, parentId: parent.id, index: parent.children.length + (parent.children.includes(sibling.id) ? 0 : 1) + (parent.children.includes(hero.id) ? 0 : 1) - 1 },
    ]);
    project = { ...project, workingDoc: editedHistory.present };
    const states = [];
    const saver = m.createProjectSaver(state => states.push(state));
    saver.schedule(project, metadata); await saver.flush();
    const loadedEdited = await m.loadProjectSession(project.id);
    // A newer save request may have a LOWER revision after undo. Never max(revision).
    saver.schedule(project); const first = saver.flush();
    const undone = { ...project, workingDoc: m.undo(editedHistory).present };
    saver.schedule(undone); const second = saver.flush();
    await Promise.all([first, second]);
    const loadedUndo = await m.loadProjectSession(project.id);
    const redone = { ...project, workingDoc: m.redo(m.undo(editedHistory)).present };
    saver.schedule(redone); await saver.flush(); saver.dispose();
    return { before, edited: project, metadata, heroId: hero.id, parentId: parent.id, alternate,
      historyDepth: editedHistory.past.length, loadedEdited, loadedUndo, undone, states,
      resolvedMobile: m.resolveStyle(project.workingDoc.nodes[hero.id], 'mobile'),
      resolvedDesktop: m.resolveStyle(project.workingDoc.nodes[hero.id], 'desktop') };
  });
  expect(edit.edited.candidates).toHaveLength(3);
  expect(edit.edited.candidates).toEqual(edit.before.candidates);
  expect(edit.edited.generationHistory).toEqual(edit.before.generationHistory);
  expect(edit.edited.workingDoc.sourceCart).toEqual(edit.before.workingDoc.sourceCart);
  expect(edit.edited.workingDoc.sourceCart).toContainEqual(edit.alternate);
  expect(Object.values(edit.edited.workingDoc.nodes).some(node => node.sourceCartId === edit.alternate.id)).toBe(false);
  expect(edit.edited.workingDoc.revision).toBe(edit.before.workingDoc.revision + 1);
  expect(edit.historyDepth).toBe(1);
  expect(edit.edited.workingDoc.nodes[edit.heroId].props.title).toBe('已编辑的官网标题');
  expect(edit.edited.workingDoc.nodes[edit.parentId].children.at(-1)).toBe(edit.heroId);
  expect(edit.resolvedMobile).toMatchObject({ x: 16, y: 24, width: 343, color: { kind: 'hex', value: '#654321' } });
  expect(edit.resolvedDesktop).toMatchObject({ x: 620, y: 40, width: 640, color: { kind: 'hex', value: '#123456' } });
  expect(edit.loadedEdited.project).toEqual(edit.edited);
  expect(edit.loadedEdited.metadata).toEqual(edit.metadata);
  expect(edit.loadedEdited.requiresReconfirmation).toBe(false);
  expect(edit.loadedUndo.project).toEqual(edit.undone);
  expect(edit.loadedUndo.project.workingDoc).toEqual(edit.before.workingDoc);
  expect(edit.loadedUndo.metadata).toEqual(edit.metadata);
  expect(edit.loadedUndo.requiresReconfirmation).toBe(false);
  expect(edit.states.at(-1).status).toBe('saved');
  report.checks.push('Confirmed alternative navigation → accepted three candidates/history → isolated working copy → one batch text/color/free geometry/mobile override/layer order; one revision/history; original candidates and source snapshots unchanged');
  report.checks.push('Real IndexedDB saver → full edited session equality; overlapping edited→undo flushes persist LOWER revision by call order; sidecar preserved by single-argument scheduling; redo saved');
  await context.close(); context = null;
  context = await chromium.launchPersistentContext(profile, options);
  page = await context.newPage(); await load(page);
  const reopened = await page.evaluate(async () => window.core.openProject('core-wiring-navigation'));
  expect(reopened.project).toEqual(edit.edited);
  expect(reopened.metadata).toEqual(edit.metadata);
  expect(reopened.requiresReconfirmation).toBe(false);
  report.checks.push('Closed browser process, reopened same dedicated profile/origin; openProject restores exact edited project and valid alternative-navigation sidecar');
  const exported = await page.evaluate(async () => {
    const m = window.core; const session = await m.openProject('core-wiring-navigation');
    const project = session.project;
    const snapshots = ['final', 'all'].map(scope => m.prepareExport(project, scope, ['desktop', 'tablet', 'mobile']));
    // This later in-memory edit must NOT leak into either export transaction or disk.
    const hero = Object.values(project.workingDoc.nodes).find(node => node.componentId === 'Hero');
    project.workingDoc = m.applyEdit(project.workingDoc, { type: 'set-props', nodeId: hero.id, patch: { title: '冻结后尚未保存的新标题' } });
    const bundles = [];
    for (const snapshot of snapshots) {
      const prompt = m.promptFromSnapshot(snapshot);
      const fixtureAdapterResults = m.fixtureCaptures(snapshot);
      const zip = m.packageExport(snapshot, fixtureAdapterResults);
      bundles.push({ scope: snapshot.scope, filename: snapshot.filename, project: snapshot.project,
        documents: snapshot.documents, requests: snapshot.requests.map(({ doc: _doc, page: _page, ...identity }) => identity),
        frozen: Object.isFrozen(snapshot.project.workingDoc.nodes[hero.id].props), prompt,
        bytes: Array.from(new Uint8Array(await zip.arrayBuffer())) });
    }
    return { bundles, disk: await m.loadProject(project.id), laterRevision: project.workingDoc.revision };
  });
  expect(exported.disk).toEqual(edit.edited);
  expect(exported.laterRevision).toBe(edit.edited.workingDoc.revision + 1);
  for (const bundle of exported.bundles) {
    expect(bundle.frozen).toBe(true); expect(bundle.project).toEqual(edit.edited);
    const docs = bundle.scope === 'final' ? [{ variantId: edit.edited.sourceVariantId, edited: true, doc: edit.edited.workingDoc }]
      : edit.edited.candidates.map(candidate => ({ variantId: candidate.id, edited: candidate.id === edit.edited.sourceVariantId,
        doc: candidate.id === edit.edited.sourceVariantId ? edit.edited.workingDoc : candidate.doc }));
    expect(bundle.documents).toEqual(docs);
    const files = unzipSync(new Uint8Array(bundle.bytes));
    const parse = name => JSON.parse(strFromU8(files[name]));
    const manifest = parse('manifest.json'); const inventory = parse('components.json').instances;
    expect(parse('project.json')).toEqual(edit.edited);
    expect(strFromU8(files['prompt.md'])).toBe(bundle.prompt);
    expect(bundle.prompt).not.toContain('冻结后尚未保存的新标题');
    const jsonSections = [...bundle.prompt.matchAll(/```json\n([\s\S]*?)\n```/g)].map(match => JSON.parse(match[1]));
    expect(jsonSections[0]).toEqual(inventory);
    expect(jsonSections[1]).toEqual(inventory.map(row => ({ docId: row.docId, revision: row.revision, pageId: row.pageId, nodeId: row.nodeId,
      devices: Object.fromEntries(['desktop', 'tablet', 'mobile'].map(device => [device, { ...row.style, ...row.overrides[device] }])) })));
    expect(manifest.documents).toEqual(docs.map(({ variantId, edited, doc }) => ({ variantId, edited, docId: doc.id, revision: doc.revision, presetId: doc.presetId, pageIds: doc.pages.map(page => page.id) })));
    expect(manifest.images).toHaveLength(docs.reduce((count, { doc }) => count + doc.pages.length * 3, 0));
    expect(Object.keys(files).sort()).toEqual([...manifest.files].sort());
    for (const { doc } of docs) {
      expect(bundle.prompt).toContain(`${doc.id}@${doc.revision}`);
      for (const node of Object.values(doc.nodes)) {
        const row = inventory.find(row => row.docId === doc.id && row.nodeId === node.id);
        expect(row.props).toEqual(node.props); expect(row.children).toEqual(node.children);
        expect(row.style).toEqual(node.style); expect(row.overrides).toEqual(node.overrides);
        expect(row.sourceCartId).toBe(node.sourceCartId);
        if (node.sourceCartId !== null) expect(row.variant).toBe(doc.sourceCart.find(item => item.id === node.sourceCartId).variantId);
      }
    }
    for (const request of bundle.requests) expect(manifest.images.find(image => image.path === request.path)).toMatchObject({
      exportId: request.exportId, variantId: request.variantId, docId: request.docId, revision: request.revision,
      pageId: request.pageId, device: request.device, width: request.viewportWidth, height: 1,
    });
    await writeFile(`${out}${bundle.scope}-fixture.zip`, new Uint8Array(bundle.bytes));
    await writeFile(`${out}${bundle.scope}-manifest.json`, JSON.stringify(manifest, null, 2));
  }
  await writeFile(`${out}edited-session.json`, JSON.stringify(reopened, null, 2));
  report.checks.push('Restored session → final/all frozen snapshots → prompt/inventory/device resolution exact equality → fixture ZIP readback; selected source replaced only in all, unselected candidates intact; every doc/node/revision/props/children/style/override/source and capture identity checked; later edit excluded');
  expect(report.errors).toEqual([]);
  report.passed = true;
} catch (error) {
  report.errors.push(error.stack ?? String(error)); process.exitCode = 1;
} finally {
  if (context) await context.close(); await server.close();
  await mkdir(out, { recursive: true }); report.finishedAt = new Date().toISOString();
  await writeFile(`${out}browser-results.json`, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
}
