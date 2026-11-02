import { useState } from 'react';
import type { Device, DesignDoc } from './types';
import { DEVICE_LABELS, DEVICE_WIDTHS, docTreeStyle, flexItemStyle, planContainer } from './doc-tree-style';
import { getDefinition } from '../gallery/registry';
import { StudioPreviewProvider } from '../StudioPreviewProvider';
import { PreviewRuntime } from '../gallery/runtime';
import '../gallery/gallery.css';
import './doc-tree.css';

/**
 * Recursive document preview: containers are laid out by doc-tree-style rules for the selected
 * device, leaves reuse the registry business renderers, so gallery covers and candidate docs share
 * one rendering path. Runtime interactions stay in preview state and never write the doc.
 */
export function DocumentPreview({ doc, pageId, device, mode = 'preview', label }: {
  doc: DesignDoc; pageId?: string; device: Device; mode?: 'edit' | 'preview'; label?: string;
}) {
  const [reducedMotion] = useState(() => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const page = doc.pages.find(item => item.id === pageId) ?? doc.pages[0];
  return <StudioPreviewProvider presetId={doc.presetId}>
    <PreviewRuntime value={{ active: true, reducedMotion }}>
      <div className="dt-frame" data-device={device} data-page-id={page?.id ?? 'missing'} data-doc-id={doc.id}
        role="region" aria-label={label ?? `${page?.title ?? '无页面'}预览 · ${DEVICE_LABELS[device]}`}
        style={{ width: DEVICE_WIDTHS[device], maxWidth: '100%' }}>
        {page ? <DocNodeView doc={doc} nodeId={page.rootNodeId} device={device} mode={mode} visited={[]} />
          : <p role="alert" className="dt-missing">文档没有可显示的页面。</p>}
      </div>
    </PreviewRuntime>
  </StudioPreviewProvider>;
}

function DocNodeView({ doc, nodeId, device, mode, visited }: {
  doc: DesignDoc; nodeId: string; device: Device; mode: 'edit' | 'preview'; visited: string[];
}) {
  const node = doc.nodes[nodeId];
  if (!node) return <p role="alert" className="dt-missing">缺失节点 {nodeId}；保持文档原样，未替换内容。</p>;
  if (visited.includes(nodeId)) return <p role="alert" className="dt-missing">节点 {nodeId} 形成循环引用；已停止该分支渲染。</p>;
  const style = docTreeStyle(node, device);
  const plan = planContainer(node, device);
  if (!plan) {
    const definition = getDefinition(node.componentId);
    return <div className="dt-node dt-leaf" data-node-id={node.id} style={style}>
      {definition ? definition.render(node.props, mode)
        : <p role="alert" className="dt-missing">未知组件 {node.componentId}；未替换为其他组件。</p>}
    </div>;
  }
  return <div className={`dt-node dt-container dt-${plan.kind}`} data-node-id={node.id} data-container={node.componentId}
    style={{ ...style, display: plan.display, flexDirection: plan.flexDirection, gridTemplateColumns: plan.gridTemplateColumns, position: plan.kind === 'free' ? 'relative' : style.position }}>
    {node.children.map((childId, index) => {
      const childNode = doc.nodes[childId];
      const mainFirst = plan.mainIndex === index && plan.display === 'flex';
      const flexItem = plan.display === 'flex' && plan.flexDirection === 'row' && childNode ? flexItemStyle(childNode, device) : undefined;
      return <div className="dt-child" key={childId} data-child-index={index}
        style={{ ...flexItem, ...(mainFirst ? { order: -1 } : undefined) }}>
        <DocNodeView doc={doc} nodeId={childId} device={device} mode={mode} visited={[...visited, nodeId]} />
      </div>;
    })}
  </div>;
}
