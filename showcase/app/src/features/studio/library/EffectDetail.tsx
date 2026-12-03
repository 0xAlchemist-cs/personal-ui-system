import { Modal } from 'antd';
import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { containDialogTab } from '../../../components/dialog-focus';
import type { EffectEntry } from './catalog';
import { PreviewFrame } from './PreviewFrame';
import { PromptPanel } from './PromptPanel';
import './library.css';

export function EffectDetail({ entry, onClose, onAfterClose, pageAction }: { entry: EffectEntry; onClose: () => void; onAfterClose: () => void; pageAction?: ReactNode }) {
  const prompt = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(true);
  const close = () => { setOpen(false); onClose(); };
  return <Modal title={`${entry.title} · Magic UI`} open={open} onCancel={close} afterClose={onAfterClose} keyboard={false} width={1240} footer={null} getContainer={false} destroyOnHidden
    className="sl-detail" focusable={{ trap: true, focusTriggerAfterClose: false }} mask={{ closable: false }}
    modalRender={content => <div onKeyDownCapture={containDialogTab}>{content}</div>}>
    <div className="sl-detail-intro"><p>{entry.purpose}</p></div>
    {pageAction}
    <button type="button" className="sl-jump" onClick={() => prompt.current?.focus()}>跳到复制区 ↓</button>
    <div className="sl-detail-grid"><section aria-label="可交互预览"><h3 className="sl-preview-label">动手试试</h3><PreviewFrame id={entry.id} title={entry.title} onClose={close} /></section><div ref={prompt} tabIndex={-1}><PromptPanel facts={entry} /></div></div>
  </Modal>;
}
