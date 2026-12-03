import { Component, Suspense, lazy, useCallback, useEffect, useState, type ReactNode } from 'react';
import { ThemeProvider } from 'next-themes';
import type { PreviewMessage } from '../contracts';
import { magicuiEntries } from '../catalog';
import { afterFirstPaint } from './lifecycle';
import { loaders, resolvePreviewId, type PreviewId } from './loaders';
import { PreviewThemeContext } from './ThemeContext';

function send(message: PreviewMessage) {
  if (window.parent !== window) window.parent.postMessage(message, window.location.origin);
}

function ReadySignal({ onReady }: { onReady: () => void }) {
  useEffect(() => afterFirstPaint(onReady), [onReady]);
  return null;
}

class RenderBoundary extends Component<{ children: ReactNode; onError: (message: string) => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: Error) { this.props.onError(error.message); }
  render() { return this.state.failed ? null : this.props.children; }
}

function PreviewSession({ id }: { id: PreviewId }) {
  const [Demo] = useState(() => lazy(loaders[id]));
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [visible, setVisible] = useState(() => document.visibilityState === 'visible');
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');
  const facts = magicuiEntries.find(entry => entry.id === id)!;
  const fail = useCallback((message: string) => {
    setError(message); setPhase('error');
    send({ type: 'library-preview-error', id, message });
  }, [id]);
  const ready = useCallback(() => {
    setPhase('ready'); send({ type: 'library-preview-ready', id });
  }, [id]);

  useEffect(() => {
    const onError = (event: ErrorEvent) => fail(event.message || '组件运行失败');
    const onRejection = (event: PromiseRejectionEvent) => fail(event.reason instanceof Error ? event.reason.message : String(event.reason));
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') send({ type: 'library-preview-escape', id }); };
    const onVisibility = () => { setVisible(document.visibilityState === 'visible'); };
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
    window.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [fail, id]);

  return <ThemeProvider attribute="class" forcedTheme={theme} enableSystem={false} storageKey="ui-library-preview-theme">
    <PreviewThemeContext.Provider value={{ theme, setTheme }}>
    <div className="preview-shell" data-preview-state={phase}>
      <header className="preview-header">
        <div><p className="preview-kicker">MAGIC UI <span>/</span> LIVE COMPONENT</p><h1>{facts.title}</h1></div>
        <div className="preview-controls">
          <button className="preview-button" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>{theme === 'light' ? '切换深色' : '切换浅色'}</button>
          {window.parent !== window && <button className="preview-button" onClick={() => send({ type: 'library-preview-escape', id })}>返回组件详情 <span aria-hidden="true">↗</span></button>}
        </div>
      </header>
      <main className="preview-stage" aria-label={`${facts.title} 真实预览`}>
        {phase === 'error' ? <section className="preview-error" role="alert"><p className="preview-kicker">PREVIEW ERROR</p><h2>{facts.title} 暂时无法运行</h2><p>{error}</p><button className="preview-button" onClick={() => location.reload()}>重试预览</button></section> :
          visible ? <RenderBoundary onError={fail}><Suspense fallback={<p role="status">正在加载 {facts.title}…</p>}><Demo /><ReadySignal onReady={ready} /></Suspense></RenderBoundary> : <p role="status">页面不可见，组件已卸载；返回后恢复。</p>}
      </main>
      <footer className="preview-footer"><p>{facts.purpose}</p><a href={`${facts.source.repository}/blob/${facts.source.commit}/${facts.source.files[0]}`} target="_blank" rel="noreferrer">固定源码 · MIT <span aria-hidden="true">↗</span></a></footer>
    </div>
    </PreviewThemeContext.Provider>
  </ThemeProvider>;
}

function UnknownPreview({ id }: { id: string }) {
  const message = '此组件没有可用的本地预览入口。';
  useEffect(() => send({ type: 'library-preview-error', id, message }), [id]);
  return <main className="preview-unknown" role="alert"><p className="preview-kicker">PREVIEW UNAVAILABLE</p><h1>未找到组件预览</h1><p>{message}</p><code>{id || '未提供组件 ID'}</code><a className="preview-button" href="?check=1">打开 S01 接入验证</a></main>;
}

export function PreviewApp({ id }: { id: string }) {
  const resolved = resolvePreviewId(id);
  return resolved ? <PreviewSession key={resolved} id={resolved} /> : <UnknownPreview id={id} />;
}
