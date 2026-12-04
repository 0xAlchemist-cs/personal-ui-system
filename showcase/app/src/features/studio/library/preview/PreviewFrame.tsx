import { useEffect, useRef, useState } from 'react';
import type { EffectId } from '../contracts';
import { readPreviewMessage } from './lifecycle';

export interface PreviewFrameProps {
  id: EffectId;
  title: string;
  onClose: () => void;
}

// S02 can reuse this host-side component; it imports no vendor code or Tailwind.
export function PreviewFrame({ id, title, onClose }: PreviewFrameProps) {
  return <FrameSession key={id} id={id} title={title} onClose={onClose} />;
}

function FrameSession({ id, title, onClose }: PreviewFrameProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{ phase: 'loading' | 'ready' | 'error'; message: string }>({ phase: 'loading', message: '' });
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const message = readPreviewMessage(event, id, frame.current?.contentWindow ?? null, location.origin);
      if (message?.type === 'library-preview-ready') setState(previous => previous.phase === 'error' ? previous : { phase: 'ready', message: '' });
      if (message?.type === 'library-preview-error') setState({ phase: 'error', message: message.message });
      if (message?.type === 'library-preview-escape') onClose();
    };
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('message', onMessage);
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('message', onMessage); window.removeEventListener('keydown', onKey); };
  }, [id, attempt, onClose]);
  return <section className="preview-frame-host" aria-label={`${title} 预览容器`}>
    <div className="frame-toolbar"><p role="status" data-frame-state={state.phase}>{state.phase === 'ready' ? `${title} 已就绪` : state.phase === 'error' ? `${title} 预览失败` : `正在加载 ${title}…`}</p><button className="preview-button" onClick={onClose}>关闭预览</button></div>
    {state.phase === 'error' && <div role="alert" className="frame-error"><p>{state.message}</p><button className="preview-button" onClick={() => { setState({ phase: 'loading', message: '' }); setAttempt(attempt + 1); }}>重试</button></div>}
    <iframe key={`${id}/${attempt}`} ref={frame} title={`${title} 交互预览`} src={`${import.meta.env.BASE_URL}effect-preview.html?id=${encodeURIComponent(id)}`} />
  </section>;
}
