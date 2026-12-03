import { Input, Modal } from 'antd';
import { Button } from '../gallery/coss/button';
import { useRef, useState } from 'react';
import type { Device, ExportScope, StudioProject } from '../document/types';
import { capture as realCapture } from './capture';
import type { Capture, ExportSnapshot } from './snapshot';
import { prepareExport } from './snapshot';
import { promptFromSnapshot } from './build-prompt';
import { packageExport } from './bundle';
import './export.css';

export type ExportDialogProps = {
  project: StudioProject; onProjectChange: (project: StudioProject) => void; onClose: () => void;
  /** Explicit capture seam for host integration/tests; defaults to the real renderer. */
  capture?: Capture;
};

export function ExportDialog({ project, onProjectChange, onClose, capture = realCapture }: ExportDialogProps) {
  const [scope, setScope] = useState<ExportScope>('final');
  const [purpose, setPurpose] = useState(project.purpose);
  const [devices, setDevices] = useState<Device[]>(['desktop']);
  const [stack, setStack] = useState(project.targetStack ?? { framework: '', language: '', ui: '' });
  const [snapshot, setSnapshot] = useState<ExportSnapshot | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const textRef = useRef<HTMLTextAreaElement>(null);
  const purposeRef = useRef<HTMLInputElement>(null);
  const allReason = project.workingDoc && project.sourceVariantId === null ? '自由拼装只有一份工作稿，请导出最终稿。'
    : project.candidates.length !== 3 ? `当前只有 ${project.candidates.length} 套候选，需要三套才能导出全部。` : '';
  const text = snapshot ? promptFromSnapshot(snapshot) : '';
  const freeze = () => {
    setError(''); setStatus('');
    if (!purpose.trim()) { purposeRef.current?.focus(); setError('请填写项目实际用途。'); return; }
    try {
      const next = { ...project, purpose: purpose.trim(), targetStack: Object.values(stack).every(value => !value.trim()) ? null : stack };
      onProjectChange(next); setSnapshot(prepareExport(next, scope, devices));
    }
    catch (failure) { setError(failure instanceof Error ? failure.message : String(failure)); }
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setStatus('提示词已复制。'); setError(''); }
    catch { setError('浏览器拒绝剪贴板访问。请全选下方文本，按 Ctrl+C（Mac：⌘C）手动复制。'); textRef.current?.focus(); textRef.current?.select(); }
  };
  const download = async () => {
    if (!snapshot) return;
    setBusy(true); setError(''); setStatus('正在捕获冻结版本的全部页面…');
    try {
      const captures = [];
      for (const request of snapshot.requests) captures.push(await capture(request));
      const blob = packageExport(snapshot, captures);
      const url = URL.createObjectURL(blob); const link = document.createElement('a');
      link.href = url; link.download = snapshot.filename; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      setStatus('完整参考包已生成并交给浏览器下载。');
    } catch (failure) { setStatus(''); setError(`${failure instanceof Error ? failure.message : String(failure)}；未生成参考包。可重试同一版本，或复制下方提示词。`); }
    finally { setBusy(false); }
  };
  const updateStack = (key: 'framework' | 'language' | 'ui', value: string) => {
    setStack({ ...stack, [key]: value });
  };
  const stackIncomplete = Object.values(stack).some(value => value.trim()) && Object.values(stack).some(value => !value.trim());
  return <Modal open title="导出实施参考" width={800} onCancel={busy ? undefined : onClose} closable={!busy} keyboard={!busy}
    mask={{ closable: !busy }} style={{ top: 24 }} styles={{
      container: { maxHeight: 'calc(100dvh - 48px)', display: 'flex', flexDirection: 'column' },
      body: { overflowY: 'auto', minHeight: 0, paddingRight: 4 }, header: { flexShrink: 0 }, footer: { flexShrink: 0 },
    }}
    footer={<div className="se-footer">{snapshot && <div className="se-actions"><Button variant="outline" onClick={() => { textRef.current?.focus(); textRef.current?.select(); }}>全选文本</Button><Button variant="outline" onClick={() => void copy()}>复制提示词</Button><Button loading={busy} onClick={() => void download()}>{error ? '重试下载同一版本' : '下载完整参考包'}</Button></div>}
      {error && <p role="alert" className="se-error">{error}</p>}<p role="status">{status}</p></div>}>
    <div className="se-dialog">
      <p>提示词、项目 JSON 与 PNG 使用同一冻结版本。PNG 是静态帧，真实交互与动效另附说明。</p>
      <label>项目实际用途 <input ref={purposeRef} value={purpose} onChange={event => setPurpose(event.target.value)} placeholder="例如：团队管理员检索成员并编辑姓名和邮箱" /></label>
      <fieldset><legend>目标项目技术栈（可留空，沿用既有栈）</legend><div className="se-stack">
        {(['framework', 'language', 'ui'] as const).map((key, index) => <label key={key}>{['框架', '语言', 'UI 体系'][index]}<Input value={stack[key]} onChange={event => updateStack(key, event.target.value)} /></label>)}
      </div>{stackIncomplete && <p role="alert">请补全三项，或全部清空以沿用既有栈。</p>}</fieldset>
      <fieldset><legend>导出范围</legend><label className="se-choice"><input type="radio" name="export-scope" checked={scope === 'final'} onChange={() => setScope('final')} />最终工作稿</label>
        <label className="se-choice"><input type="radio" name="export-scope" checked={scope === 'all'} disabled={Boolean(allReason)} onChange={() => setScope('all')} />全部三套（工作稿仅替换其来源候选）</label>
        {allReason && <p>{allReason}</p>}{!project.workingDoc && <p>最终稿需要先选择候选或创建工作稿。</p>}</fieldset>
      <fieldset><legend>PNG 设备</legend><span>桌面 1440px（始终包含）</span>{(['tablet', 'mobile'] as const).map(device => <label className="se-choice" key={device}><input type="checkbox" checked={devices.includes(device)} onChange={event => setDevices(event.target.checked ? [...devices, device] : devices.filter(item => item !== device))} />{device === 'tablet' ? '平板 768px' : '手机 375px'}</label>)}</fieldset>
      <Button disabled={busy || stackIncomplete} onClick={freeze}>{snapshot ? '以当前项目创建新版本' : '准备导出版本'}</Button>
      {snapshot && <section aria-label="冻结导出版本"><h3>本次版本 · {snapshot.project.title}</h3>
        <ul>{snapshot.documents.map(item => <li key={item.doc.id}>{item.edited ? '工作稿' : '候选'} · {item.doc.pages.length} 页</li>)}</ul>
        <details className="se-export-technical"><summary>文件与版本详情</summary><p className="se-filename">{snapshot.filename}</p><ul>{snapshot.documents.map(item => <li key={item.doc.id}>{item.doc.id} · 修订 {item.doc.revision}</li>)}</ul></details>{snapshot.notices.map(notice => <p key={notice}>{notice}</p>)}
        <label>完整提示词<textarea ref={textRef} readOnly value={text} rows={10} /></label>
      </section>}
    </div>
  </Modal>;
}
