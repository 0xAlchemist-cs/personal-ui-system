import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { strFromU8, unzipSync, unzlibSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { COMPONENTS } from '../gallery/registry';
import { parseProject } from '../document/project';
import { createExporter, packageExport } from './bundle';
import { promptFromSnapshot } from './build-prompt';
import { prepareExport } from './snapshot';
import { exportProject, fixtureCaptures } from './test-fixtures';

async function unzip(blob: Blob) { return unzipSync(new Uint8Array(await blob.arrayBuffer())); }

describe('M06 ZIP transaction (fixture PNG, not DOM screenshots)', () => {
  it('unpacks complete multi-page all ZIP; manifest, readable PNG and JSON match every version', async () => {
    const project = exportProject(true);
    project.workingDoc!.revision = 23;
    const hero = Object.values(project.workingDoc!.nodes).find(node => node.componentId === 'Hero')!;
    hero.props.title = '冻结的实际编辑标题';
    hero.style.background = { kind: 'hex', value: '#204060' };
    hero.overrides.mobile = { widthMode: 'fixed', width: 321 };
    project.candidates.forEach((candidate, index) => { candidate.doc.revision = index + 1; });
    for (const candidate of project.candidates) candidate.doc.pages.forEach(page => { page.title = '重名页面'; });
    project.workingDoc!.pages.forEach(page => { page.title = '重名页面'; });
    const snapshot = prepareExport(project, 'all', ['tablet', 'mobile']);
    const captures = fixtureCaptures(snapshot);
    const blob = packageExport(snapshot, captures);
    const files = await unzip(blob);
    const manifest = JSON.parse(strFromU8(files['manifest.json']!));
    expect(blob.type).toBe('application/zip');
    expect(manifest.images).toHaveLength(36);
    expect(new Set(manifest.images.map((image: { path: string }) => image.path)).size).toBe(36);
    expect(Object.keys(files).sort()).toEqual(manifest.files.sort());
    expect(manifest.documents.map((doc: { revision: number }) => doc.revision)).toEqual([1, 23, 3]);
    expect(strFromU8(files['prompt.md']!)).toBe(promptFromSnapshot(snapshot));
    expect(parseProject(JSON.parse(strFromU8(files['project.json']!)), COMPONENTS)).toEqual(snapshot.project);
    const instances = JSON.parse(strFromU8(files['components.json']!)).instances;
    const editedHero = instances.find((row: { docId: string; nodeId: string }) => row.docId === project.workingDoc!.id && row.nodeId === hero.id);
    expect(editedHero.props).toEqual(hero.props);
    expect(editedHero.style).toEqual(hero.style);
    expect(editedHero.overrides).toEqual(hero.overrides);
    expect(strFromU8(files['prompt.md']!)).toContain('冻结的实际编辑标题');
    expect(strFromU8(files['prompt.md']!)).toContain('#204060');
    for (const image of manifest.images) {
      expect(image.exportId).toBe(snapshot.exportId);
      expect(snapshot.requests.some(request => request.docId === image.docId && request.revision === image.revision && request.pageId === image.pageId && request.device === image.device && request.path === image.path)).toBe(true);
      const png = files[image.path]!;
      const header = new DataView(png.buffer, png.byteOffset, png.byteLength);
      expect(header.getUint32(16)).toBe(image.width);
      expect(header.getUint32(20)).toBe(image.height);
      // Independently inflate the fixture PNG's IDAT: scanline + full RGBA pixel bytes.
      const idatLength = header.getUint32(33);
      expect(unzlibSync(png.subarray(41, 41 + idatLength)).length).toBe((image.width * 4 + 1) * image.height);
      expect(instances.some((instance: { docId: string; revision: number; pageId: string }) => instance.docId === image.docId && instance.revision === image.revision && instance.pageId === image.pageId)).toBe(true);
      expect(image.frame).toContain('TEST FIXTURE');
    }
    expect(manifest.sources.some((source: { id: string; license: string }) => source.id === 'antd' && source.license === 'MIT')).toBe(true);
    expect(manifest.sources.some((source: { id: string; version: string }) => source.id === 'fflate' && source.version === '0.8.3')).toBe(true);
    for (const name of ['prompt.md', 'components.json', 'manifest.json', 'project.json', 'interactions.md']) expect(strFromU8(files[name]!)).not.toMatch(/C:\\Users|node_modules|api[_-]?key|supplierObject/);
    // Optional durable review specimen; every image is explicitly a fixture.
    if (process.env.M06_ARTIFACT_DIR) {
      mkdirSync(process.env.M06_ARTIFACT_DIR, { recursive: true });
      writeFileSync(join(process.env.M06_ARTIFACT_DIR, 'fixture-reference.zip'), new Uint8Array(await blob.arrayBuffer()));
      writeFileSync(join(process.env.M06_ARTIFACT_DIR, 'manifest.fixture.json'), files['manifest.json']!);
    }
  });

  it('requires all pages, even when another page captured successfully; text remains available', () => {
    const snapshot = prepareExport(exportProject(true));
    const captures = fixtureCaptures(snapshot);
    expect(() => packageExport(snapshot, captures.slice(1))).toThrow(snapshot.requests[0]!.pageId);
    expect(promptFromSnapshot(snapshot)).toContain(snapshot.project.purpose);
  });

  it.each(['duplicate', 'extra', 'revision', 'exportId', 'png', 'dimensions', 'frame'] as const)('rejects %s capture results with no partial ZIP', issue => {
    const snapshot = prepareExport(exportProject());
    const captures = fixtureCaptures(snapshot);
    const result = captures[0]!;
    if (issue === 'duplicate') captures.push({ ...result });
    if (issue === 'extra') captures.push({ ...result, pageId: 'unexpected' });
    if (issue === 'revision') result.revision++;
    if (issue === 'exportId') result.exportId = 'other-export';
    if (issue === 'png') result.png = new Uint8Array([0]);
    if (issue === 'dimensions') result.width = 1;
    if (issue === 'frame') result.frame = ' ';
    expect(() => packageExport(snapshot, captures)).toThrow();
  });

  it('does not mix ongoing edits into capture callbacks, text or project JSON', async () => {
    const project = exportProject(true);
    const start = structuredClone(project);
    const requests: string[] = [];
    const exporter = createExporter({ capture: async request => {
      requests.push(`${request.exportId}/${request.docId}/${request.pageId}/${request.revision}`);
      project.workingDoc!.revision++;
      project.purpose = '进行中编辑';
      return fixtureCaptures({ ...prepareExport(start), exportId: request.exportId, requests: [request] })[0]!;
    } });
    const files = await unzip(await exporter.exportBundle(project, 'final'));
    expect(requests).toHaveLength(4);
    expect(new Set(requests.map(request => request.split('/')[0])).size).toBe(1);
    expect(JSON.parse(strFromU8(files['project.json']!))).toEqual(start);
    expect(strFromU8(files['prompt.md']!)).not.toContain('进行中编辑');
  });

  it('localizes capture exceptions to page/device/version and permits explicit retry', async () => {
    const project = exportProject(true);
    let calls = 0;
    const exporter = createExporter({ capture: async request => {
      calls++;
      if (calls === 2) throw new Error('font/image loading failed');
      return fixtureCaptures({ ...prepareExport(project), requests: [request] })[0]!;
    } });
    await expect(exporter.exportBundle(project)).rejects.toThrow(new RegExp(`${project.workingDoc!.pages[1]!.id}.*desktop.*截图失败`));
    expect(calls).toBe(2);
    expect(project.workingDoc).not.toBeNull();
    const snapshot = prepareExport(project);
    expect(packageExport(snapshot, fixtureCaptures(snapshot))).toBeInstanceOf(Blob);
  });

  it('creates independent export IDs and filenames; ID-based paths survive encoded separators', () => {
    const project = exportProject();
    project.workingDoc!.pages[0]!.id = '../重复/页面';
    const a = prepareExport(project);
    const b = prepareExport(project);
    expect(a.exportId).not.toBe(b.exportId);
    expect(a.filename).not.toBe(b.filename);
    expect(a.filename).toBe(`ui-system-${encodeURIComponent(project.id)}-${a.exportId}.zip`);
    expect(a.requests[0]!.path).toContain('..%2F');
    expect(a.requests[0]!.path.split('/')).toHaveLength(3);
  });

  it('defaults to desktop for every page and adds requested devices only once', () => {
    const project = exportProject(true);
    expect(prepareExport(project).requests).toHaveLength(4);
    const snapshot = prepareExport(project, 'final', ['mobile', 'mobile']);
    expect(snapshot.requests).toHaveLength(8);
    expect(snapshot.requests.map(request => request.viewportWidth)).toEqual([1440, 375, 1440, 375, 1440, 375, 1440, 375]);
  });

  it('reports the actual Progress timer and reduced-motion conditions from renderer source', () => {
    const project = exportProject();
    const node = Object.values(project.workingDoc!.nodes).find(value => value.componentId === 'Hero')!;
    // A typed design fixture, not an imported unknown project or rendered page.
    node.componentId = 'Progress';
    node.props = { initialValue: 35 };
    const source = project.workingDoc!.sourceCart.find(item => item.id === node.sourceCartId)!;
    source.componentId = 'Progress'; source.props = { initialValue: 35 };
    const snapshot = prepareExport(project);
    expect(promptFromSnapshot(snapshot)).toContain('每500ms加5');
    expect(promptFromSnapshot(snapshot)).toContain('减少动态时仅手动推进');
  });
});
