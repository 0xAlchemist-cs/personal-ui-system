import { strToU8, zipSync } from 'fflate';
import type { ExportScope, StudioProject } from '../document/types';
import { promptFromSnapshot } from './build-prompt';
import { componentInventory, exportSources, interactionsFromSnapshot } from './content';
import { prepareExport } from './snapshot';
import type { Capture, CaptureResult, ExportSnapshot } from './snapshot';

/** Captures are external data: validate once here, never return a partial archive. */
export function packageExport(snapshot: ExportSnapshot, captures: readonly CaptureResult[]): Blob {
  const images = snapshot.requests.map(request => {
    const label = `${request.pageTitle} [${request.pageId}] / ${request.variantId ?? 'final'} / ${request.device} / ${request.docId}@${request.revision}`;
    const matches = captures.filter(result => result.docId === request.docId && result.pageId === request.pageId && result.device === request.device && result.variantId === request.variantId);
    if (matches.length !== 1) throw new Error(`${label}：截图${matches.length ? '重复' : '缺失'}，请重试。`);
    const result = matches[0]!;
    if (result.exportId !== snapshot.exportId || result.revision !== request.revision) throw new Error(`${label}：截图不属于本次冻结版本。`);
    const png = result.png;
    const signature = [137, 80, 78, 71, 13, 10, 26, 10];
    if (!(png instanceof Uint8Array) || png.length < 57 || !signature.every((byte, index) => png[index] === byte) ||
      String.fromCharCode(...png.subarray(12, 16)) !== 'IHDR' || String.fromCharCode(...png.subarray(-8, -4)) !== 'IEND') throw new Error(`${label}：PNG 数据无效。`);
    const header = new DataView(png.buffer, png.byteOffset, png.byteLength);
    if (result.width !== request.viewportWidth || !Number.isSafeInteger(result.height) || result.height <= 0 ||
      header.getUint32(16) !== result.width || header.getUint32(20) !== result.height) throw new Error(`${label}：PNG 尺寸与设备/捕获结果不符。`);
    if (typeof result.frame !== 'string' || !result.frame.trim()) throw new Error(`${label}：缺少实际截图帧说明。`);
    return {
      path: request.path, exportId: snapshot.exportId, variantId: request.variantId,
      docId: request.docId, revision: request.revision, pageId: request.pageId, pageTitle: request.pageTitle,
      device: request.device, width: result.width, height: result.height, frame: result.frame,
    };
  });
  if (captures.length !== images.length) throw new Error('截图集合包含本次请求之外的页面/设备，请重试。');
  const inventory = componentInventory(snapshot);
  const sources = exportSources(inventory);
  const manifest = {
    kind: 'personal-ui-studio-reference', exportId: snapshot.exportId, filename: snapshot.filename, scope: snapshot.scope,
    projectId: snapshot.project.id, projectSchemaVersion: snapshot.project.schemaVersion,
    documents: snapshot.documents.map(({ variantId, edited, doc }) => ({ variantId, edited, docId: doc.id, revision: doc.revision, presetId: doc.presetId, pageIds: doc.pages.map(page => page.id) })),
    images, notices: snapshot.notices, sources,
    files: ['prompt.md', 'project.json', 'components.json', 'interactions.md', 'manifest.json', ...images.map(image => image.path)],
  };
  const files: Record<string, Uint8Array> = {
    'prompt.md': strToU8(promptFromSnapshot(snapshot)),
    'project.json': strToU8(JSON.stringify(snapshot.project, null, 2)),
    'components.json': strToU8(JSON.stringify({ exportId: snapshot.exportId, sources, instances: inventory }, null, 2)),
    'interactions.md': strToU8(interactionsFromSnapshot(snapshot)),
    'manifest.json': strToU8(JSON.stringify(manifest, null, 2)),
  };
  snapshot.requests.forEach((request, index) => {
    const image = images[index]!;
    files[request.path] = captures.find(result => result.docId === image.docId && result.pageId === image.pageId && result.device === image.device && result.variantId === image.variantId)!.png;
  });
  const bytes = zipSync(files, { level: 0 });
  return new Blob([new Uint8Array(bytes)], { type: 'application/zip' });
}

export function createExporter({ capture, devices }: { capture: Capture; devices?: Parameters<typeof prepareExport>[2] }) {
  return {
    async exportBundle(project: StudioProject, scope: ExportScope = 'final'): Promise<Blob> {
      const snapshot = prepareExport(project, scope, devices);
      const captures: CaptureResult[] = [];
      for (const request of snapshot.requests) {
        try {
          captures.push(await capture(request));
        } catch (error) {
          throw new Error(`${request.pageTitle} [${request.pageId}] / ${request.device} / ${request.docId}@${request.revision}：截图失败，请重试。`, { cause: error });
        }
      }
      return packageExport(snapshot, captures);
    },
  };
}
