import { Button, Modal } from 'antd';
import { useRef, useState } from 'react';
import type { StudioProject } from '../document/types';
import { getDefinition } from '../gallery/registry';
import { PreviewStage } from '../gallery/PreviewStage';
import { containDialogTab } from '../../../components/dialog-focus';
import { addItem, clearCart, removeItem } from './transitions';

export function CartPanel({ project, onChange, selectedId, onSelect }: {
  project: StudioProject; onChange: (project: StudioProject) => void; selectedId: string | null; onSelect: (id: string | null) => void;
}) {
  const [clearOpen, setClearOpen] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [failedCovers, setFailedCovers] = useState<Record<string, true>>({});
  const trigger = useRef<HTMLElement | null>(null);
  const detail = project.cart.find(item => item.id === detailId);
  return <section className="sc-cart" aria-labelledby="cart-title"><div className="sc-section-heading"><h2 id="cart-title">已选组件 <span>{project.cart.length}</span></h2><Button danger disabled={!project.cart.length} onClick={() => setClearOpen(true)}>清空购物车</Button></div>
    {!project.cart.length && <p className="sc-empty">从图库打开真实预览，再加入购物车。</p>}
    {project.cart.length > 0 && <p className="sc-cover-note">参考封面：默认变体 · Minimal SaaS。当前实例效果见详情。</p>}
    <ul className="sc-items">{project.cart.map((item, index) => <li key={item.id} className={selectedId === item.id ? 'is-selected' : ''} data-cart-id={item.id}>
      <button id={`cart-${item.id}`} className="sc-item-select" aria-pressed={selectedId === item.id} onClick={() => onSelect(item.id)}><span className="sc-index">{String(index + 1).padStart(2, '0')}</span><span className="sc-item-cover">{item.componentId.startsWith('coss/') ? <span>coss ui</span> : failedCovers[item.componentId] ? <span>封面不可用</span> : <img src={item.componentId === gridPatternBlock.id ? gridPatternCover : `${import.meta.env.BASE_URL}studio-covers/${item.componentId}.png`} alt="" width={72} height={64} loading="lazy" onError={() => setFailedCovers(current => ({ ...current, [item.componentId]: true }))} />}</span><span className="sc-item-copy"><strong>{getDefinition(item.componentId)!.title}</strong><small>{item.componentId} · {item.variantId}</small></span></button>
      <div className="sc-item-actions"><Button onClick={e => { trigger.current = e.currentTarget; setDetailId(item.id); setDetailOpen(true); }}>详情</Button><Button onClick={() => { const next = addItem(project, item, true); onChange(next.project); onSelect(next.selectedId); }}>复制一份</Button><Button danger onClick={() => { const next = removeItem(project, item.id); onChange(next); onSelect(next.cart[index]?.id ?? next.cart[index - 1]?.id ?? null); }}>移除</Button></div>
    </li>)}</ul>
    <Modal title="清空购物车？" open={clearOpen} onCancel={() => setClearOpen(false)} onOk={() => { onChange(clearCart(project)); onSelect(null); setClearOpen(false); }} okText="确认清空" cancelText="取消" okButtonProps={{ danger: true }} getContainer={false} focusable={{ trap: true }} mask={{ closable: false }} modalRender={content => <div onKeyDownCapture={containDialogTab}>{content}</div>}><p>移除全部 {project.cart.length} 个实例及其页面归属。已有工作稿和候选快照保留。</p></Modal>
    {detail && <Modal title={`${getDefinition(detail.componentId)!.title} · 已选实例`} open={detailOpen} onCancel={() => setDetailOpen(false)} footer={null} width={1120} getContainer={false} focusable={{ trap: true, focusTriggerAfterClose: false }} afterClose={() => { setDetailId(null); trigger.current?.focus(); }} modalRender={content => <div onKeyDownCapture={containDialogTab}>{content}</div>}><p>真实预览使用这个实例的设计属性；现场操作不改购物车。</p><PreviewStage definition={getDefinition(detail.componentId)!} props={detail.props} presetId={project.presetId} /><pre className="sc-props">{JSON.stringify(detail.props, null, 2)}</pre></Modal>}
  </section>;
}
import { gridPatternBlock, gridPatternCover } from '../gallery/catalog';
