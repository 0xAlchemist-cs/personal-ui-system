import type { DesignDoc, DesignPage, Device, ExportScope, StudioProject } from '../document/types';

export type Frozen<T> = T extends object ? { readonly [K in keyof T]: Frozen<T[K]> } : T;
export type ExportDocument = { variantId: string | null; edited: boolean; doc: DesignDoc };
export type CaptureRequest = {
  exportId: string; variantId: string | null; docId: string; revision: number;
  pageId: string; pageTitle: string; device: Device; viewportWidth: number; path: string;
  doc: DesignDoc; page: DesignPage;
};
export type ExportSnapshot = Frozen<{
  exportId: string; filename: string; scope: ExportScope; project: StudioProject;
  documents: ExportDocument[]; requests: CaptureRequest[]; notices: string[];
}>;
export type CaptureResult = {
  exportId: string; docId: string; revision: number; pageId: string; device: Device;
  variantId: string | null; png: Uint8Array; width: number; height: number; frame: string;
};
export type Capture = (request: Frozen<CaptureRequest>) => Promise<CaptureResult>;

const widths = { desktop: 1440, tablet: 768, mobile: 375 } as const;

/** One transaction boundary: clone once, resolve versions, then freeze before any await. */
export function prepareExport(project: StudioProject, scope: ExportScope = 'final', devices: readonly Device[] = ['desktop']): ExportSnapshot {
  if (!project.purpose.trim()) throw new Error('project.purpose：请先填写实际用途，再复制或导出。');
  const frozen = structuredClone(project);
  const notices: string[] = [];
  let documents: ExportDocument[];
  if (scope === 'final') {
    if (!frozen.workingDoc) throw new Error('final：请先选择候选或创建工作稿。');
    documents = [{ variantId: frozen.sourceVariantId, edited: true, doc: frozen.workingDoc }];
  } else {
    if (frozen.sourceVariantId === null && frozen.workingDoc) throw new Error('all：自由拼装稿不适用全部三套，请使用 final 单独导出。');
    if (frozen.candidates.length !== 3) throw new Error(`all：当前只有 ${frozen.candidates.length} 套候选，需要三套；不会复制凑数。`);
    documents = frozen.candidates.map(candidate => {
      const edited = frozen.workingDoc !== null && candidate.id === frozen.sourceVariantId;
      return { variantId: candidate.id, edited, doc: edited ? frozen.workingDoc! : candidate.doc };
    });
    if (frozen.workingDoc && !frozen.candidates.some(candidate => candidate.id === frozen.sourceVariantId)) notices.push('当前工作稿来源不在这批候选中，本包保留当前三候选原稿；工作稿可用 final 单独导出。');
  }
  for (const { doc } of documents) {
    if (!doc.pages.length || !Object.values(doc.nodes).some(node => node.sourceCartId !== null)) throw new Error(`文档 ${doc.id}：至少需要一个页面和一个普通组件。`);
  }
  const exportId = crypto.randomUUID();
  const selectedDevices = [...new Set<Device>(['desktop', ...devices])];
  const requests = documents.flatMap(({ variantId, doc }, index) => doc.pages.flatMap((page, pageIndex) => selectedDevices.map(device => ({
    exportId, variantId, docId: doc.id, revision: doc.revision, pageId: page.id, pageTitle: page.title,
    device, viewportWidth: widths[device],
    path: `previews/${index + 1}-${encodeURIComponent(variantId ?? 'final')}/${pageIndex + 1}-${encodeURIComponent(page.id)}-${device}.png`,
    doc, page,
  }))));
  const snapshot = { exportId, filename: `ui-system-${encodeURIComponent(frozen.id)}-${exportId}.zip`, scope, project: frozen, documents, requests, notices };
  function freeze(value: object): void {
    Object.freeze(value);
    for (const child of Object.values(value)) if (child && typeof child === 'object' && !Object.isFrozen(child)) freeze(child);
  }
  freeze(snapshot);
  // Runtime freeze establishes this boundary; don't structurally expand recursive Json.
  return snapshot as unknown as ExportSnapshot;
}
