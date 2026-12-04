import { zlibSync } from 'fflate';
import { createWorkingDoc } from '../document/working-doc';
import { fixtureA, fixtureD } from '../layouts/fixtures';
import { generateCandidates } from '../layouts/generate';
import type { CaptureResult, ExportSnapshot } from './snapshot';

export function exportProject(multiPage = false) {
  const project = multiPage ? fixtureD() : fixtureA();
  project.title = 'M06 核心 TEST FIXTURE（非真实页面截图）';
  project.purpose = '比较并编辑本地组件布局，供目标项目实施参考';
  project.candidates = generateCandidates(project, 42);
  return createWorkingDoc(project, project.candidates[1]!.id);
}

/** Valid solid-pixel PNG for ZIP tests only. Never imported by production exports. */
function fixturePng(width: number, height = 1): Uint8Array {
  function chunk(name: string, data: Uint8Array) {
    const bytes = new Uint8Array(data.length + 12);
    const view = new DataView(bytes.buffer);
    view.setUint32(0, data.length);
    bytes.set(new TextEncoder().encode(name), 4);
    bytes.set(data, 8);
    let crc = 0xffffffff;
    for (const byte of bytes.subarray(4, bytes.length - 4)) {
      crc ^= byte;
      for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
    view.setUint32(bytes.length - 4, (crc ^ 0xffffffff) >>> 0);
    return bytes;
  }
  const header = new Uint8Array(13);
  const view = new DataView(header.buffer);
  view.setUint32(0, width); view.setUint32(4, height);
  header[8] = 8; header[9] = 6;
  const pixels = new Uint8Array((width * 4 + 1) * height);
  const chunks = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header), chunk('IDAT', zlibSync(pixels)), chunk('IEND', new Uint8Array())];
  const png = new Uint8Array(chunks.reduce((size, value) => size + value.length, 0));
  let offset = 0;
  for (const bytes of chunks) { png.set(bytes, offset); offset += bytes.length; }
  return png;
}

export function fixtureCaptures(snapshot: ExportSnapshot): CaptureResult[] {
  return snapshot.requests.map(request => ({
    exportId: request.exportId, variantId: request.variantId, docId: request.docId,
    revision: request.revision, pageId: request.pageId, device: request.device,
    png: fixturePng(request.viewportWidth), width: request.viewportWidth, height: 1,
    frame: 'TEST FIXTURE：透明像素条，仅验证 ZIP/manifest 事务，非真实 DOM 截图。',
  }));
}
