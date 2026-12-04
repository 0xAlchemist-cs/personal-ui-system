import { useState } from 'react';
import type { CSSProperties } from 'react';
import type { Device, DesignDoc } from './types';
import { DEVICE_LABELS, DEVICE_WIDTHS, docTreeStyle, flexItemStyle, orderedChildren, planContainer } from './doc-tree-style';
import { getDefinition } from '../gallery/registry';
import { StudioPreviewProvider } from '../StudioPreviewProvider';
import { PreviewRuntime } from '../gallery/runtime';
import '../gallery/gallery.css';
import './doc-tree.css';

/** Session-only editor hooks: selection marker and transient drag/resize preview per node. */
export type DocTreeEditorHooks = {
  selectedNodeId?: string | null;
  styleOverrides?: Record<string, CSSProperties>;
};

/**
 * Recursive document preview: containers are laid out by doc-tree-style rules for the selected
 * device, leaves reuse the registry business renderers, so gallery covers and candidate docs share
 * one rendering path. Runtime interactions stay in preview state and never write the doc.
 */
export function DocumentPreview({ doc, pageId, device, mode = 'preview', label, editor, runtime, onNavigate }: {
  doc: DesignDoc; pageId?: string; device: Device; mode?: 'edit' | 'preview'; label?: string; editor?: DocTreeEditorHooks;
  runtime?: { active: boolean; reducedMotion: boolean };
  onNavigate?: (pageId: string) => void;
}) {
  const [reducedMotion] = useState(() => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const page = doc.pages.find(item => item.id === pageId) ?? doc.pages[0];
  return <StudioPreviewProvider presetId={doc.presetId}>
    <PreviewRuntime value={{ ...(runtime ?? { active: true, reducedMotion }),
      navigation: page && { pages: doc.pages, pageId: page.id, onNavigate: mode === 'preview' ? onNavigate : undefined } }}>
      <div className="dt-frame" data-device={device} data-page-id={page?.id ?? 'missing'} data-doc-id={doc.id}
        role="region" aria-label={label ?? `${page?.title ?? '无页面'}预览 · ${DEVICE_LABELS[device]}`}
        style={{ width: DEVICE_WIDTHS[device], maxWidth: '100%' }}>
        {page ? <DocNodeView doc={doc} nodeId={page.rootNodeId} device={device} mode={mode} editor={editor} visited={[]} />
          : <p role="alert" className="dt-missing">文档没有可显示的页面。</p>}
      </div>
    </PreviewRuntime>
  </StudioPreviewProvider>;
}

function DocNodeView({ doc, nodeId, device, mode, editor, visited, freeParent = false }: {
  doc: DesignDoc; nodeId: string; device: Device; mode: 'edit' | 'preview'; editor?: DocTreeEditorHooks; visited: string[]; freeParent?: boolean;
}) {
  const node = doc.nodes[nodeId];
  if (!node) return <p role="alert" className="dt-missing">缺失节点 {nodeId}；保持文档原样，未替换内容。</p>;
  if (visited.includes(nodeId)) return <p role="alert" className="dt-missing">节点 {nodeId} 形成循环引用；已停止该分支渲染。</p>;
  const selected = editor?.selectedNodeId === node.id || undefined;
  const override = editor?.styleOverrides?.[node.id];
  const style = override ? { ...docTreeStyle(node, device), ...override } : docTreeStyle(node, device);
  // Saved free coordinates survive flow moves/mode switches but only a free parent uses them.
  if (!freeParent && style.position === 'absolute') {
    style.position = undefined; style.left = undefined; style.top = undefined;
  }
  // A ratio row that lost or gained a child falls back to plain row rendering; the panel still
  // offers set-layout row to clear the stale main/side props for good.
  const raw = planContainer(node, device);
  const plan = raw && raw.mainIndex !== null && node.children.length !== 2
    ? planContainer({ ...node, props: {} }, device) : raw;
  if (!plan) {
    const definition = getDefinition(node.componentId);
    return <div className="dt-node dt-leaf" data-node-id={node.id} data-selected={selected} style={style} tabIndex={mode === 'edit' ? -1 : undefined}>
      {definition ? definition.render(node.props, mode)
        : <p role="alert" className="dt-missing">未知组件 {node.componentId}；未替换为其他组件。</p>}
    </div>;
  }
  const children = orderedChildren(node, plan).map(index => {
    const childId = node.children[index]!;
    const childNode = doc.nodes[childId];
    const flexItem = plan.display === 'flex' && plan.flexDirection === 'row' && childNode ? flexItemStyle(childNode, device) : undefined;
    return <div className="dt-child" key={childId} data-child-index={index} style={flexItem}>
      <DocNodeView doc={doc} nodeId={childId} device={device} mode={mode} editor={editor} visited={[...visited, nodeId]} freeParent={plan.kind === 'free'} />
    </div>;
  });
  return <div className={`dt-node dt-container dt-${plan.kind}`} data-node-id={node.id} data-container={node.componentId} data-selected={selected} tabIndex={mode === 'edit' ? -1 : undefined}
    style={{ ...style, display: plan.display, flexDirection: plan.flexDirection, gridTemplateColumns: plan.gridTemplateColumns, position: style.position ?? (plan.kind === 'free' ? 'relative' : undefined) }}>
    {plan.kind === 'free' ? <div className="dt-free-content" style={{ position: 'relative', width: '100%', height: '100%' }}>{children}</div> : children}
  </div>;
}
