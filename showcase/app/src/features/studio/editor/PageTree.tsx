import { Button } from 'antd';
import type { CartItem, DesignDoc, DocNode, EditCommand, LayoutMode } from '../document/types';
import { getDefinition } from '../gallery/registry';
import { containerTitle, nodeInSubtree, nodeTitle, parentOf } from './adapter';
import './editor.css';

/**
 * Left column: the real document tree (selection and cross-page moves reuse the same move
 * contract as canvas gestures) plus the component insert area fed by the current cart — the
 * free-assembly entry never secretly reuses a disliked candidate.
 */

const CONTAINER_LABELS: Record<LayoutMode, string> = { row: '行', column: '列', grid: '网格', free: '自由' };

export function PageTree({ doc, cart, pageId, selectedId, insertTarget, onSelect, onSelectPage, onGesture, onInsert, onInsertContainer }: {
  doc: DesignDoc; cart: readonly CartItem[]; pageId: string; selectedId: string | null;
  insertTarget: { pageId: string; parentId: string } | null;
  onSelect: (nodeId: string | null) => void;
  onSelectPage: (pageId: string) => void;
  onGesture: (commands: readonly EditCommand[]) => void;
  onInsert: (item: CartItem) => void;
  onInsertContainer: (mode: LayoutMode) => void;
}) {
  const selected = selectedId ? doc.nodes[selectedId] : undefined;
  const pageOf = (nodeId: string): string | null => {
    for (const page of doc.pages) if (nodeInSubtree(doc, page.rootNodeId, nodeId)) return page.id;
    return null;
  };
  const selectedPage = selected ? pageOf(selected.id) : null;
  const moveWithin = (node: DocNode, delta: -1 | 1) => {
    const parent = parentOf(doc, node.id);
    if (!parent) return;
    const index = parent.children.indexOf(node.id);
    const target = index + delta; // move index counts after removing the child itself
    if (target < 0 || target >= parent.children.length) return;
    onGesture([{ type: 'move', nodeId: node.id, parentId: parent.id, index: target }]);
  };
  return <div className="se-left">
    <section className="se-panel" aria-labelledby="se-tree-title">
      <h2 id="se-tree-title">页面与结构</h2>
      <p>点击选中；跨页移动用「移到本页」。画布拖动与这里的移动走同一条命令。</p>
      <div className="se-tree" role="tree" aria-label="文档结构树">
        {doc.pages.map(page => <div key={page.id} role="group" aria-label={`页面 ${page.title}`}>
          <div role="treeitem" aria-selected={pageId === page.id} className="se-tree-node se-tree-page">
            <button type="button" className="se-tree-select" onClick={() => { onSelectPage(page.id); onSelect(null); }}>
              <span className="se-tree-title">{page.title || '未命名页面'}</span>
              <span className="se-tree-kind">{page.kind}</span>
            </button>
          </div>
          {selected && selectedPage !== null && selectedPage !== page.id && page.rootNodeId !== selected.id && (
            <button type="button" className="se-tree-node" onClick={() => onGesture([{ type: 'move', nodeId: selected.id, parentId: page.rootNodeId, index: doc.nodes[page.rootNodeId]!.children.length }])}>
              <span className="se-tree-title">↳ 把「{nodeTitle(doc, selected.id)}」移到本页</span>
            </button>
          )}
          {doc.nodes[page.rootNodeId]?.children.map(childId => <TreeNode key={childId} doc={doc} nodeId={childId} depth={1} selectedId={selectedId} onSelect={onSelect} onGesture={onGesture} moveWithin={moveWithin} />)}
        </div>)}
      </div>
    </section>
    <section className="se-panel" aria-labelledby="se-insert-title">
      <h2 id="se-insert-title">插入组件</h2>
      <p>{insertTarget ? `插入到：${containerTitle(doc, insertTarget.parentId)}` : '先在画布或树中选择一个容器。'}</p>
      {cart.length ? <div className="se-insert-list">
        {cart.map(item => <Button key={item.id} disabled={!insertTarget} block onClick={() => onInsert(item)}
          title={`${item.componentId} · ${item.variantId}`}>{getDefinition(item.componentId)?.title ?? item.componentId}{cart.filter(other => other.componentId === item.componentId).length > 1 ? `（${item.id}）` : ''}</Button>)}
      </div> : <p className="se-tree-empty">购物车为空；回到图库添加组件后可继续插入。</p>}
      <h3 style={{ margin: 0, fontSize: 13 }}>插入容器</h3>
      <div className="se-container-buttons">
        {(Object.keys(CONTAINER_LABELS) as LayoutMode[]).map(mode => <Button key={mode} disabled={!insertTarget} onClick={() => onInsertContainer(mode)}>{CONTAINER_LABELS[mode]}</Button>)}
      </div>
      <p>自由容器默认 720×480，可在属性面板修改宽高。</p>
    </section>
  </div>;
}

function TreeNode({ doc, nodeId, depth, selectedId, onSelect, onGesture, moveWithin }: {
  doc: DesignDoc; nodeId: string; depth: number; selectedId: string | null;
  onSelect: (nodeId: string | null) => void;
  onGesture: (commands: readonly EditCommand[]) => void;
  moveWithin: (node: DocNode, delta: -1 | 1) => void;
}) {
  const node = doc.nodes[nodeId];
  if (!node) return null;
  const isRoot = doc.pages.some(page => page.rootNodeId === nodeId);
  const parent = parentOf(doc, nodeId);
  const index = parent ? parent.children.indexOf(nodeId) : -1;
  const ratioBroken = node.componentId === 'layout.row' && (node.props.mainRatio === 2 || node.props.mainRatio === 3) && node.children.length !== 2;
  return <>
    <div role="treeitem" aria-selected={selectedId === nodeId} className="se-tree-node" style={{ paddingLeft: 6 + depth * 14 }}>
      <button type="button" className="se-tree-select" onClick={() => onSelect(nodeId)} title={nodeId}>
        <span className="se-tree-title">{nodeTitle(doc, nodeId)}</span>
        <span className="se-tree-kind">{node.componentId.replace('layout.', '')}</span>
      </button>
      {!isRoot && parent && <span className="se-tree-actions">
        <button type="button" title="上移" aria-label={`上移 ${nodeTitle(doc, nodeId)}`} disabled={index <= 0} onClick={event => { event.stopPropagation(); moveWithin(node, -1); }}>↑</button>
        <button type="button" title="下移" aria-label={`下移 ${nodeTitle(doc, nodeId)}`} disabled={index === parent.children.length - 1} onClick={event => { event.stopPropagation(); moveWithin(node, 1); }}>↓</button>
        <button type="button" title="复制" aria-label={`复制 ${nodeTitle(doc, nodeId)}`} onClick={event => { event.stopPropagation(); onGesture([{ type: 'duplicate', nodeId }]); }}>⧉</button>
        <button type="button" title="删除" aria-label={`删除 ${nodeTitle(doc, nodeId)}`} onClick={event => { event.stopPropagation(); onGesture([{ type: 'remove', nodeId }]); }}>✕</button>
      </span>}
    </div>
    {ratioBroken && <p className="se-warning" style={{ margin: `0 0 0 ${14 + depth * 14}px` }}>
      主辅行需要恰好两个子区，当前 {node.children.length} 个；显示已退回普通行。
      <button type="button" className="se-chipbtn" onClick={() => onGesture([{ type: 'set-layout', nodeId, mode: 'row' }])}>清除主辅参数</button>
    </p>}
    {node.children.map(child => <TreeNode key={child} doc={doc} nodeId={child} depth={depth + 1} selectedId={selectedId} onSelect={onSelect} onGesture={onGesture} moveWithin={moveWithin} />)}
  </>;
}

// nodeTitle/containerTitle/parentOf live in adapter.tsx (pure doc-tree lookups).
