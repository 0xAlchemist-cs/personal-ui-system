import { Button, Modal } from 'antd';
import { FavoriteButton } from '../storage/FavoriteButton';
import { useState } from 'react';
import { containDialogTab } from '../../../components/dialog-focus';
import type { Json, PresetId } from '../document/types';
import { CATALOG, PRESET_LABELS, PRESETS } from './catalog';
import { getDefinition } from './registry';
import { PreviewStage } from './PreviewStage';
import { PromptPanel } from '../library/PromptPanel';
import { legacyPromptFacts } from '../library/prompt';
import './gallery.css';

export type GallerySelection = { componentId: string; variantId: string; props: Record<string, Json> };
export function ComponentDetail({ componentId, onClose, onAfterClose, onAdd, initialPreset = 'minimal-saas' }: {
  componentId: string; onClose: () => void; onAfterClose?: () => void; onAdd: (event: GallerySelection) => void; initialPreset?: PresetId;
}) {
  const definition = getDefinition(componentId)!;
  const entry = CATALOG.find(item => item.id === componentId)!;
  const [presetId, setPresetId] = useState(initialPreset);
  const [variantId, setVariantId] = useState('default');
  const [props, setProps] = useState({ ...definition.variants[0]!.props });
  const [reset, setReset] = useState(0);
  const [open, setOpen] = useState(true);
  const close = () => { setOpen(false); onClose(); };
  return <Modal title={`${definition.title} · ${componentId}`} open={open} onCancel={close} afterClose={onAfterClose} width={1120} footer={null} getContainer={false} destroyOnHidden
    className="sg-detail" focusable={{ trap: true, focusTriggerAfterClose: false }} mask={{ closable: false }}
    modalRender={content => <div onKeyDownCapture={containDialogTab}>{content}</div>}>
    <p className="sg-detail-purpose">{entry.purpose}</p>
    <div className="sg-detail-controls"><label>预览风格<select value={presetId} onChange={e => setPresetId(e.target.value as PresetId)}>{PRESETS.map(id => <option key={id} value={id}>{PRESET_LABELS[id]}</option>)}</select></label>
      <label>变体<select aria-label="变体" value={variantId} onChange={e => { const variant = definition.variants.find(v => v.id === e.target.value)!; setVariantId(variant.id); setProps({ ...variant.props }); setReset(reset + 1); }}>{definition.variants.map(variant => <option key={variant.id} value={variant.id}>{variant.title}</option>)}</select></label>
      <Button onClick={() => setReset(reset + 1)}>重新演示 / 恢复初始状态</Button>
    </div>
    <p className="sg-muted">当前仅运行这一个预览。离屏暂停进度；减少动态效果时关闭闪动，进度可手动推进。</p>
    <div className="sl-legacy-grid"><PreviewStage key={`${presetId}-${reset}`} definition={definition} props={props} presetId={presetId} /><PromptPanel key={`${componentId}-${variantId}`} facts={legacyPromptFacts(entry, props)} /></div>
    <div className="sg-detail-bottom"><section><h3>设计初始属性</h3><p className="sg-muted">现场操作不改这些属性；加入事件仅包含下面的初始值。</p><div className="sg-props">{entry.fields.filter(field => !field.pageNavigation).map(field => <label key={field.key}>{field.label}{field.type === 'boolean' ? <input type="checkbox" checked={props[field.key] as boolean} onChange={e => { setProps({ ...props, [field.key]: e.target.checked }); setReset(reset + 1); }} /> : field.options ? <select value={String(props[field.key] ?? '')} onChange={e => { setProps({ ...props, [field.key]: e.target.value }); setReset(reset + 1); }}>{field.options.map(value => <option key={value}>{value}</option>)}</select> : <input type={field.type === 'number' ? 'number' : 'text'} min={field.min} max={field.max} value={String(props[field.key] ?? '')} onChange={e => {
      const value = field.type === 'number' ? Math.min(field.max!, Math.max(field.min!, Math.round(Number(e.target.value)))) : e.target.value;
      setProps({ ...props, [field.key]: value }); setReset(reset + 1);
    }} />}</label>)}</div></section><section><h3>可体验的行为</h3>{definition.interactions.length ? <ul>{definition.interactions.map(item => <li key={item.id}>{item.action} → {item.expected}</li>)}</ul> : <p>静态内容展示；可修改上方设计属性。</p>}<div className="sg-detail-actions"><Button type="primary" onClick={() => onAdd({ componentId, variantId, props: { ...props } })}>加入购物车</Button><FavoriteButton componentId={componentId} variantId={variantId} /></div></section></div>
  </Modal>;
}
