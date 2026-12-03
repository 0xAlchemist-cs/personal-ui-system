import { fixtureA, fixtureC, fixtureD } from '../layouts/fixtures';
import { generateCandidates } from '../layouts/generate';
import { createWorkingDoc } from '../document/working-doc';
import { applyEdit } from '../document/commands';

/** Real document and real renderer in Stories; no raster fixtures. */
export function referenceProject(multiPage = false) {
  const base = multiPage ? fixtureD() : fixtureA();
  base.id = 'frontend-reference'; base.title = '团队设计参考';
  base.purpose = '团队管理员比较布局并在目标项目实施页面';
  base.candidates = generateCandidates(base, 42);
  const project = createWorkingDoc(base, base.candidates[1]!.id);
  const node = Object.values(project.workingDoc!.nodes).find(item => item.componentId === 'Hero')!;
  project.workingDoc = applyEdit(project.workingDoc!, { type: 'set-props', nodeId: node.id, patch: { title: '团队成员 · 冻结版本' } });
  project.workingDoc = applyEdit(project.workingDoc, { type: 'set-style', nodeId: node.id, device: 'base', patch: { background: { kind: 'hex', value: '#e0f2fe' }, padding: 24 } });
  project.workingDoc = applyEdit(project.workingDoc, { type: 'set-style', nodeId: node.id, device: 'mobile', patch: { padding: 12, fontSize: 18 } });
  return project;
}

/** Representative dependency check for A's free content origin and actual control paint. */
export function styledFreeProject(flow = false) {
  const base = fixtureC(); base.id = 'renderer-dependency'; base.title = flow ? '保留坐标的流式稿' : '自由定位样式稿';
  base.purpose = '验证自由内容坐标与按钮文字、颜色、设备覆盖在真实导出中一致';
  const project = createWorkingDoc(base, null);
  const page = project.workingDoc!.pages[0]!;
  let doc = applyEdit(project.workingDoc!, { type: 'set-layout', nodeId: page.rootNodeId, mode: 'free', style: { widthMode: 'fixed', width: 1440, heightMode: 'fixed', height: 500, padding: 32 } });
  doc = applyEdit(doc, { type: 'insert', pageId: page.id, parentId: page.rootNodeId, index: 0, item: base.cart[0]! });
  const button = Object.values(doc.nodes).find(node => node.componentId === 'Button')!;
  doc = applyEdit(doc, { type: 'set-props', nodeId: button.id, patch: { label: '冻结样式按钮' } });
  doc = applyEdit(doc, { type: 'set-style', nodeId: button.id, device: 'base', patch: { position: 'free', x: 120, y: 80, widthMode: 'fixed', width: 240, heightMode: 'fixed', height: 160, color: { kind: 'hex', value: '#1e3a8a' }, background: { kind: 'hex', value: '#dbeafe' }, fontSize: 24, fontWeight: 700 } });
  doc = applyEdit(doc, { type: 'set-style', nodeId: page.rootNodeId, device: 'mobile', patch: { width: 375, height: 400, padding: 16 } });
  doc = applyEdit(doc, { type: 'set-style', nodeId: button.id, device: 'mobile', patch: { x: 16, y: 40, width: 220, fontSize: 20 } });
  if (flow) doc = applyEdit(doc, { type: 'set-layout', nodeId: page.rootNodeId, mode: 'column' });
  project.workingDoc = doc;
  return project;
}
