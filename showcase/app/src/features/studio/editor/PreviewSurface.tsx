import { useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, RefObject } from 'react';
import type { Device, DesignDoc, DocNode, EditCommand, StylePatch } from '../document/types';
import { DocumentPreview } from '../document/DocTree';
import { resolveStyle } from '../document/styles';
import { DEVICE_LABELS, DEVICE_WIDTHS } from '../document/doc-tree-style';
import { projectFreeLayout } from './free-layout';
import type { FreeLayoutIssue, FreeRect } from './free-layout';
import {
  RESIZE_DIRS, applyResize, containerInsertAxis, containerTitle, insertionIndex, issueDetail, issueLabel,
  parentOf, scopeForDevice, toLocalPoint, transientOverride,
} from './adapter';
import type { Point, ResizeDir, SiblingRect } from './adapter';
import './editor.css';

/**
 * The design canvas. Edit mode maps completed pointer gestures to one EditCommand batch
 * (pointermove only updates the session preview, never the doc or history); runtime preview
 * hands the same doc to registry renderers with interactions live and every editor affordance
 * (selection box, handles, drag layer, shortcuts) removed.
 */

type Gesture =
  | { kind: 'free-move'; nodeId: string; startClient: Point; current: Point; startRect: FreeRect }
  | { kind: 'resize'; nodeId: string; dir: ResizeDir; startClient: Point; current: Point; startRect: FreeRect }
  | { kind: 'flow-move'; nodeId: string; client: Point; targetParentId: string | null };

type LocalBox = { left: number; top: number; width: number; height: number };
type Metrics = {
  selection: LocalBox | null;
  dropTarget: LocalBox | null;
  freeLabels: { nodeId: string; box: LocalBox; text: string }[];
  issues: { issue: FreeLayoutIssue; box: LocalBox; detail: string }[];
};

const EMPTY_METRICS: Metrics = { selection: null, dropTarget: null, freeLabels: [], issues: [] };

export function PreviewSurface({ doc, pageId, device, zoom, mode, selectedId, previewSession, canvasRef, onSelect, onGesture, onNavigate }: {
  doc: DesignDoc; pageId: string; device: Device; zoom: number; mode: 'edit' | 'preview';
  selectedId: string | null; previewSession: number;
  onNavigate?: (pageId: string) => void;
  canvasRef: RefObject<HTMLDivElement | null>;
  onSelect: (nodeId: string | null) => void;
  onGesture: (commands: readonly EditCommand[]) => void;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [gesture, setGesture] = useState<Gesture | null>(null);
  const gestureRef = useRef<Gesture | null>(null);
  const [metrics, setMetrics] = useState<Metrics>(EMPTY_METRICS);
  const [mobilePreviewScale, setMobilePreviewScale] = useState(1);
  const fitMobilePreview = mode === 'preview' && device === 'mobile';

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!fitMobilePreview || !canvas) return;
    // Scale the presentation, not the simulated viewport or the document layout.
    const fit = () => setMobilePreviewScale(Math.min(1, canvas.clientWidth / DEVICE_WIDTHS.mobile));
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [canvasRef, fitMobilePreview]);

  const page = doc.pages.find(item => item.id === pageId) ?? doc.pages[0];
  const editorHooks = mode === 'edit' && selectedId !== undefined
    ? { selectedNodeId: selectedId, styleOverrides: gesture ? overlayOverrides(gesture, zoom) : undefined }
    : undefined;

  // Session mirror for the ResizeObserver callback; synced in the first layout effect so the
  // measurement effect below observes the latest gesture without render-phase ref writes.
  useLayoutEffect(() => { gestureRef.current = gesture; }, [gesture]);

  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (!frame || !page || mode !== 'edit') { setMetrics(EMPTY_METRICS); return; }
    const compute = () => setMetrics(measureCanvas(frame, doc, page.rootNodeId, device, zoom, selectedId, gestureRef.current));
    compute();
    const observer = new ResizeObserver(compute);
    observer.observe(frame);
    window.addEventListener('resize', compute);
    return () => { observer.disconnect(); window.removeEventListener('resize', compute); };
  }, [doc, page, device, zoom, mode, selectedId, gesture]);

  // Esc during a gesture cancels it; session pointer state is discarded, no command, no history.
  useLayoutEffect(() => {
    if (!gesture) return;
    const cancel = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.stopPropagation(); setGesture(null); }
    };
    window.addEventListener('keydown', cancel, true);
    return () => window.removeEventListener('keydown', cancel, true);
  }, [gesture]);

  const beginGesture = (event: React.PointerEvent<HTMLDivElement>) => {
    if (mode !== 'edit' || event.button !== 0) return;
    canvasRef.current?.focus();
    const target = event.target as Element;
    if (target.closest('.se-issue')) return; // diagnostic chips select their node on click
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const handle = target.closest('[data-resize-handle]');
    const nodeId = handle ? selectedId : target.closest('[data-node-id]')?.getAttribute('data-node-id') ?? null;
    if (!nodeId || !doc.nodes[nodeId]) { onSelect(null); return; }
    onSelect(nodeId);
    const el = nodeElement(frameRef.current, nodeId);
    if (!el) return;
    const start = { x: event.clientX, y: event.clientY };
    if (handle) {
      const dir = handle.getAttribute('data-resize-handle') as ResizeDir;
      setGesture({ kind: 'resize', nodeId, dir, startClient: start, current: start, startRect: measuredRect(el, nodeId) });
      return;
    }
    if (resolveStyle(doc.nodes[nodeId]!, device).position === 'free' && parentOf(doc, nodeId)?.componentId === 'layout.free') {
      setGesture({ kind: 'free-move', nodeId, startClient: start, current: start, startRect: measuredRect(el, nodeId) });
    } else setGesture({ kind: 'flow-move', nodeId, client: start, targetParentId: null });
  };

  const moveGesture = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!gesture) return;
    const current = { x: event.clientX, y: event.clientY };
    setGesture(gesture.kind === 'flow-move'
      ? { ...gesture, client: current, targetParentId: dropTargetFor(doc, gesture.nodeId, current.x, current.y, page?.rootNodeId) }
      : { ...gesture, current });
  };

  const endGesture = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!gesture) return;
    const client = { x: event.clientX, y: event.clientY };
    const node = doc.nodes[gesture.nodeId];
    setGesture(null);
    if (!node) return;
    const scope = scopeForDevice(device);
    if (gesture.kind === 'free-move') {
      const dx = Math.round((client.x - gesture.startClient.x) / zoom);
      const dy = Math.round((client.y - gesture.startClient.y) / zoom);
      if (dx === 0 && dy === 0) return;
      const targetId = dropTargetFor(doc, node.id, client.x, client.y, page?.rootNodeId);
      const currentParent = parentOf(doc, node.id);
      if (targetId && targetId !== currentParent?.id) {
        const target = doc.nodes[targetId]!;
        const targetEl = nodeElement(frameRef.current, targetId);
        if (target.componentId === 'layout.free' && targetEl) {
          const local = pointInContainer(targetEl, client.x, client.y, zoom);
          onGesture([
            { type: 'move', nodeId: node.id, parentId: targetId, index: target.children.length },
            { type: 'set-style', nodeId: node.id, device: scope, patch: { position: 'free', x: local.x, y: local.y } },
          ]);
        } else onGesture([
          { type: 'move', nodeId: node.id, parentId: targetId, index: target.children.length },
          { type: 'set-style', nodeId: node.id, device: scope, patch: { position: 'flow' } },
        ]);
        return;
      }
      onGesture([{ type: 'set-style', nodeId: node.id, device: scope, patch: { position: 'free', x: gesture.startRect.x + dx, y: gesture.startRect.y + dy } }]);
      return;
    }
    if (gesture.kind === 'resize') {
      const dx = Math.round((client.x - gesture.startClient.x) / zoom);
      const dy = Math.round((client.y - gesture.startClient.y) / zoom);
      const next = applyResize({ rect: gesture.startRect, origin: { x: 0, y: 0 } }, { x: dx, y: dy }, gesture.dir);
      if (next.width === gesture.startRect.width && next.height === gesture.startRect.height && next.x === gesture.startRect.x && next.y === gesture.startRect.y) return;
      const patch: StylePatch = { widthMode: 'fixed', width: next.width, heightMode: 'fixed', height: next.height };
      if (resolveStyle(node, device).position === 'free' && (gesture.dir.includes('n') || gesture.dir.includes('w'))) {
        patch.position = 'free'; patch.x = next.x; patch.y = next.y;
      }
      onGesture([{ type: 'set-style', nodeId: node.id, device: scope, patch }]);
      return;
    }
    // flow-move: move (+ free conversion in the same batch) is still one history entry.
    const parentId = gesture.targetParentId ?? dropTargetFor(doc, node.id, client.x, client.y, page?.rootNodeId);
    if (!parentId || !doc.nodes[parentId]) return;
    const parent = doc.nodes[parentId]!;
    const currentParent = parentOf(doc, node.id);
    const axis = containerInsertAxis(parent, device);
    const siblings = parent.children.filter(id => id !== node.id);
    const rects: SiblingRect[] = [];
    for (const id of siblings) {
      const box = nodeElement(frameRef.current, id)?.getBoundingClientRect();
      if (box) rects.push({ id, left: box.left, top: box.top, width: box.width, height: box.height });
    }
    const index = axis ? insertionIndex(client, rects, axis) : siblings.length;
    const wasFree = resolveStyle(node, device).position === 'free';
    const dropFree = parent.componentId === 'layout.free';
    if (currentParent?.id === parentId && index === parent.children.indexOf(node.id) && !wasFree && !dropFree) return;
    const commands: EditCommand[] = [{ type: 'move', nodeId: node.id, parentId, index }];
    const parentEl = nodeElement(frameRef.current, parentId);
    if (dropFree && parentEl) {
      const local = pointInContainer(parentEl, client.x, client.y, zoom);
      if (wasFree) commands.push({ type: 'set-style', nodeId: node.id, device: scope, patch: { position: 'free', x: local.x, y: local.y } });
      else {
        const el = nodeElement(frameRef.current, node.id);
        const size = el ? { width: el.offsetWidth, height: el.offsetHeight } : { width: 240, height: 64 };
        commands.push({ type: 'set-style', nodeId: node.id, device: scope, patch: { position: 'free', x: local.x, y: local.y, widthMode: 'fixed', width: size.width, heightMode: 'fixed', height: size.height } });
      }
    } else if (wasFree) commands.push({ type: 'set-style', nodeId: node.id, device: scope, patch: { position: 'flow' } });
    onGesture(commands);
  };

  return <div className="se-surface" data-mode={mode}>
    {mode === 'edit' && <p className="se-gesture-status" role="status">{gestureStatus(gesture, doc)}</p>}
    {mode === 'edit' && metrics.issues.length > 0 && <div className="se-diagnostics" aria-label="自由布局诊断">
      {metrics.issues.map((item, index) => <button key={index} type="button" className="se-chipbtn" title={item.detail}
        onClick={() => onSelect(item.issue.nodeIds[0] ?? null)}>{issueLabel(item.issue)} · {item.issue.nodeIds.join('、')}</button>)}
    </div>}
    <div className="se-canvas-scroll" ref={canvasRef} tabIndex={0} data-canvas="true" data-dragging={gesture ? true : undefined}
      aria-label={`设计画布 · ${page?.title ?? '无页面'} · ${DEVICE_LABELS[device]}`}
      onPointerDown={beginGesture} onPointerMove={moveGesture} onPointerUp={endGesture} onPointerCancel={() => setGesture(null)}>
      <div className="se-frame-wrap">
        <div ref={frameRef} style={{ zoom: fitMobilePreview ? mobilePreviewScale : mode === 'preview' ? 1 : zoom, width: DEVICE_WIDTHS[device] }} data-testid="se-frame">
          {page && <DocumentPreview doc={doc} pageId={page.id} device={device} mode={mode === 'preview' ? 'preview' : 'edit'} editor={editorHooks}
            onNavigate={onNavigate}
            label={`设计画布 · ${page.title} · ${DEVICE_LABELS[device]}`}
            key={mode === 'preview' ? `preview-${previewSession}-${page.id}` : 'edit'} />}
        </div>
        {mode === 'edit' && <div className="se-overlay">
          {metrics.dropTarget && <div className="se-droptarget" style={boxStyle(metrics.dropTarget, zoom)} />}
          {metrics.selection && selectedId && <div className="se-selbox" style={boxStyle(metrics.selection, zoom)} data-selected-box={selectedId}>
            {RESIZE_DIRS.map(dir => <span key={dir} className={`se-handle se-handle--${dir}`} data-resize-handle={dir} role="presentation" />)}
          </div>}
          {metrics.freeLabels.map(label => <span key={label.nodeId} className="se-free-label" style={{ left: label.box.left * zoom, top: (label.box.top - 20) * zoom }}>{label.text}</span>)}
          {metrics.issues.map((item, index) => <button key={`${item.issue.type}-${index}`} type="button" className={`se-issue se-issue--${item.issue.type}`}
            style={{ left: item.box.left * zoom, top: (item.box.top + item.box.height) * zoom }}
            title={item.detail} onClick={event => { event.stopPropagation(); onSelect(item.issue.nodeIds[0] ?? null); }}>
            {issueLabel(item.issue)}</button>)}
          {page && !doc.nodes[page.rootNodeId]?.children.length && <p className="se-empty-page">空页面：从左侧插入组件或容器开始拼装。</p>}
        </div>}
      </div>
    </div>
  </div>;
}

/** Session-only preview: dragged free nodes and resizes render live deltas, flow drags ghost. */
function overlayOverrides(gesture: Gesture, zoom: number): Record<string, CSSProperties> {
  if (gesture.kind === 'flow-move') return { [gesture.nodeId]: { opacity: 0.45 } };
  const dx = Math.round((gesture.current.x - gesture.startClient.x) / zoom);
  const dy = Math.round((gesture.current.y - gesture.startClient.y) / zoom);
  const rect = gesture.kind === 'free-move'
    ? { ...gesture.startRect, x: gesture.startRect.x + dx, y: gesture.startRect.y + dy }
    : applyResize({ rect: gesture.startRect, origin: { x: 0, y: 0 } }, { x: dx, y: dy }, gesture.dir);
  return { [gesture.nodeId]: { ...transientOverride(rect), pointerEvents: 'none' } };
}

function measuredRect(el: HTMLElement, nodeId: string): FreeRect {
  return { nodeId, x: el.offsetLeft, y: el.offsetTop, width: el.offsetWidth, height: el.offsetHeight };
}

function gestureStatus(gesture: Gesture | null, doc: DesignDoc): string {
  if (!gesture) return '画布：点击选中；拖动自由节点改 x/y，拖组件换容器；Esc 取消，松开一次提交。';
  if (gesture.kind === 'free-move') return '拖动自由节点：松开保存 x/y；Esc 取消，不产生历史。';
  if (gesture.kind === 'resize') return `调整大小（${gesture.dir.toUpperCase()}）：松开保存宽高；Esc 取消。`;
  const target = gesture.targetParentId ? doc.nodes[gesture.targetParentId] : null;
  return target ? `移动组件：松开放入「${containerTitle(doc, target.id)}」；Esc 取消。` : '移动组件：拖到目标容器上方；Esc 取消。';
}

function nodeElement(frame: HTMLElement | null, nodeId: string): HTMLElement | null {
  return frame?.querySelector(`[data-node-id="${CSS.escape(nodeId)}"]`) ?? null;
}

function boxStyle(box: LocalBox, zoom: number): CSSProperties {
  return { left: box.left * zoom, top: box.top * zoom, width: box.width * zoom, height: box.height * zoom };
}

/** Pointer position inside a container's content box — the free x/y coordinate space. */
function pointInContainer(el: HTMLElement, clientX: number, clientY: number, zoom: number): Point {
  const box = el.getBoundingClientRect();
  const style = getComputedStyle(el);
  const local = toLocalPoint(clientX, clientY, { left: box.left, top: box.top }, zoom);
  return { x: local.x - parseFloat(style.paddingLeft || '0'), y: local.y - parseFloat(style.paddingTop || '0') };
}

/** Innermost valid drop container under the pointer; blank canvas falls back to the page root. */
function dropTargetFor(doc: DesignDoc, draggedId: string, clientX: number, clientY: number, fallbackRootId?: string): string | null {
  const hit = document.elementFromPoint(clientX, clientY);
  let nodeId = hit?.closest('[data-node-id]')?.getAttribute('data-node-id') ?? null;
  if (!nodeId && hit?.closest('.dt-frame') && fallbackRootId && doc.nodes[fallbackRootId] && fallbackRootId !== draggedId) return fallbackRootId;
  while (nodeId) {
    const node = doc.nodes[nodeId];
    if (!node) return null;
    if (nodeId !== draggedId && node.componentId.startsWith('layout.') && !descendantOf(doc, nodeId, draggedId)) return nodeId;
    nodeId = parentOf(doc, nodeId)?.id ?? null;
  }
  return null;
}

function descendantOf(doc: DesignDoc, candidateId: string, ancestorId: string): boolean {
  let current = parentOf(doc, candidateId);
  while (current) {
    if (current.id === ancestorId) return true;
    current = parentOf(doc, current.id);
  }
  return false;
}

function localBox(el: HTMLElement, frame: HTMLElement, zoom: number): LocalBox {
  const rect = el.getBoundingClientRect();
  const origin = frame.getBoundingClientRect();
  return { left: (rect.left - origin.left) / zoom, top: (rect.top - origin.top) / zoom, width: rect.width / zoom, height: rect.height / zoom };
}

function measureCanvas(frame: HTMLElement, doc: DesignDoc, rootId: string, device: Device, zoom: number, selectedId: string | null, gesture: Gesture | null): Metrics {
  const collect = (nodeId: string, visit: string[] = []): DocNode[] => {
    const node = doc.nodes[nodeId];
    if (!node || visit.includes(nodeId)) return [];
    return [node, ...node.children.flatMap(child => collect(child, [...visit, nodeId]))];
  };
  const nodes = collect(rootId);
  const metrics: Metrics = { selection: null, dropTarget: null, freeLabels: [], issues: [] };
  const selectedEl = selectedId ? nodeElement(frame, selectedId) : null;
  if (selectedEl) metrics.selection = localBox(selectedEl, frame, zoom);
  if (gesture?.kind === 'flow-move' && gesture.targetParentId) {
    const targetEl = nodeElement(frame, gesture.targetParentId);
    if (targetEl) metrics.dropTarget = localBox(targetEl, frame, zoom);
  }
  for (const node of nodes) {
    if (resolveStyle(node, device).position !== 'free') continue;
    const el = nodeElement(frame, node.id);
    if (!el) continue;
    const resolved = resolveStyle(node, device);
    metrics.freeLabels.push({ nodeId: node.id, box: localBox(el, frame, zoom), text: `x ${Math.round(resolved.x ?? el.offsetLeft)} · y ${Math.round(resolved.y ?? el.offsetTop)}` });
  }
  for (const container of nodes.filter(node => node.componentId === 'layout.free')) {
    const el = nodeElement(frame, container.id);
    if (!el) continue;
    const style = getComputedStyle(el);
    const bounds = {
      width: el.clientWidth - parseFloat(style.paddingLeft || '0') - parseFloat(style.paddingRight || '0'),
      height: el.clientHeight - parseFloat(style.paddingTop || '0') - parseFloat(style.paddingBottom || '0'),
    };
    const rects: FreeRect[] = [];
    for (const childId of container.children) {
      const childEl = nodeElement(frame, childId);
      if (childEl) rects.push(measuredRect(childEl, childId));
    }
    for (const issue of projectFreeLayout(bounds, rects).issues) {
      const firstEl = issue.nodeIds[0] ? nodeElement(frame, issue.nodeIds[0]) : null;
      metrics.issues.push({
        issue,
        box: firstEl ? localBox(firstEl, frame, zoom) : { left: 0, top: 0, width: 0, height: 0 },
        detail: issueDetail(issue, id => `${containerTitle(doc, id)}（${id}）`),
      });
    }
  }
  return metrics;
}
