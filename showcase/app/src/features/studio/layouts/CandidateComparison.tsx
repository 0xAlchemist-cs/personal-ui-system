import { Modal } from 'antd';
import { Button } from '../gallery/coss/button';
import { useEffect, useId, useRef, useState } from 'react';
import type { DesignDoc, Device, StudioProject } from '../document/types';
import { DEVICE_WIDTHS } from '../document/doc-tree-style';
import { containDialogTab } from '../../../components/dialog-focus';
import { DocumentPreview } from '../document/DocTree';
import { generateCandidates, acceptCandidateBatch, candidateCountMessage } from './generate';
import { createWorkingDoc } from '../document/working-doc';
import './layouts.css';

/** Structural twin of the M03 confirmation event; the workbench hands its real event over. */
export type ComparisonEvent = { project: StudioProject; inputKey: string; alternatives: Record<string, string[]> };
const PLAN_LETTERS = ['A', 'B', 'C'];
const DEVICES: { id: Device; label: string }[] = [
  { id: 'desktop', label: '桌面 1440' }, { id: 'tablet', label: '平板 768' }, { id: 'mobile', label: '手机 375' },
];

// Fit the real device-sized document, rather than reflowing a desktop page into a card.
function CandidatePreview({ doc, pageId, device, label }: { doc: DesignDoc; pageId?: string; device: Device; label: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry!.contentRect.width));
    observer.observe(host.current!);
    return () => observer.disconnect();
  }, []);
  const scale = width ? Math.min(1, width / DEVICE_WIDTHS[device]) : 1;
  return <div className="sc-candidate-stage" ref={host}>
    <div className="sc-preview-fit" style={{ zoom: scale }}>
      <DocumentPreview doc={doc} pageId={pageId} device={device} label={label} />
    </div>
  </div>;
}

export function CandidateComparison({ event, project, currentInputKey, onChange, onEnterEditor, onTryInCopy }: {
  event: ComparisonEvent | null; project: StudioProject; currentInputKey: string;
  onChange: (project: StudioProject) => void;
  onEnterEditor?: () => void;
  onTryInCopy?: (candidateId: string, label: string) => Promise<void>;
}) {
  const [seed, setSeed] = useState(1);
  const [device, setDevice] = useState<Device>('desktop');
  const [pageId, setPageId] = useState<string>('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [replacement, setReplacement] = useState<{ candidateId: string | null } | null>(null);
  const [copying, setCopying] = useState(false);
  const [copyError, setCopyError] = useState('');
  const deviceGroup = useId();
  const stale = Boolean(event && event.inputKey !== currentInputKey);
  // Generation and manual assembly need the current confirmed grouping; an unconfirmed project
  // must not sneak past re-confirmation even when the input key happens to match.
  const canGenerate = Boolean(event) && !stale && project.planConfirmed;
  // Every candidate carries its own input key: after a rename-and-reconfirm the old batch keeps
  // its snapshots but is honestly stale and unselectable until a fresh batch is generated.
  const candidateStale = (candidate: { inputKey: string }) => candidate.inputKey !== currentInputKey || !project.planConfirmed;
  const batchStale = project.candidates.length > 0 && candidateStale(project.candidates[0]!);
  const targetIndex = project.candidates.findIndex(candidate => candidate.id === replacement?.candidateId);
  const target = project.candidates[targetIndex];
  const targetLabel = `方案 ${PLAN_LETTERS[targetIndex] ?? targetIndex + 1}`;
  const showCopy = Boolean(onTryInCopy && target && target.id !== project.sourceVariantId);
  const tryInCopy = async () => {
    if (!onTryInCopy || !target || copying || !canGenerate || candidateStale(target)) return;
    setCopying(true); setCopyError('');
    try { await onTryInCopy(target.id, targetLabel); setReplacement(null); }
    catch (caught) { setCopyError(caught instanceof Error ? caught.message : String(caught)); }
    finally { setCopying(false); }
  };
  const pages = project.candidates[0]?.doc.pages ?? [];
  const currentPage = pages.find(page => page.id === pageId) ?? pages[0];
  const workingSource = project.workingDoc
    ? (project.sourceVariantId ? `方案 ${PLAN_LETTERS[project.candidates.findIndex(candidate => candidate.id === project.sourceVariantId)] ?? '已不在当前候选中的方案'}` : '自由拼装')
    : '';
  const generate = (nextSeed: number) => {
    if (!event) { setError('尚未确认分组，请先完成第 02 步。'); return; }
    try {
      setError('');
      // Confirmed grouping snapshot plus the project's shown-signature history, so 换一批 never
      // repeats an accepted structure. Pure computation on user action only; empty batches keep
      // the previous candidates and draft untouched.
      const base = { ...event.project, generationHistory: project.generationHistory };
      const batch = generateCandidates(base, nextSeed, { alternatives: event.alternatives });
      if (batch.length) onChange(acceptCandidateBatch(project, batch));
      setSeed(nextSeed);
      setNote(candidateCountMessage(batch));
    } catch (caught) { setError(caught instanceof Error ? caught.message : String(caught)); }
  };
  const handOff = (candidateId: string | null) => {
    try {
      setError('');
      onChange(createWorkingDoc(project, candidateId));
      setNote(candidateId === null ? '已创建自由拼装稿；购物车与页面分组保留。' : '已按所选候选交接工作稿。');
      onEnterEditor?.();
    } catch (caught) { setError(caught instanceof Error ? caught.message : String(caught)); }
  };
  const choose = (candidateId: string | null) => {
    if (candidateId !== null && project.workingDoc && project.sourceVariantId === candidateId && onEnterEditor) {
      onEnterEditor();
      return;
    }
    if (project.workingDoc) { setCopyError(''); setReplacement({ candidateId }); }
    else handOff(candidateId);
  };
  return <section className="sc-compare" aria-labelledby="compare-title">
    <header className="sc-compare-intro"><span className="sc-eyebrow">03 / 方案比较</span>
      <h1 id="compare-title">同样的组件，<br />看看不同的可能。</h1>
      <p>先看页面，再选一个喜欢的起点。内容与风格不变，变化的是排列方式。</p></header>
    <div className="sc-compare-toolbar">
      <label>比较页面<select aria-label="比较页面" value={currentPage?.id ?? ''} disabled={!pages.length} onChange={e => setPageId(e.target.value)}>
        {!pages.length && <option value="">生成后可选择页面</option>}
        {pages.map(page => <option key={page.id} value={page.id}>{page.title || '未命名页面'}</option>)}
      </select></label>
      <fieldset className="sc-device-field"><legend>预览设备</legend>
        {DEVICES.map(item => <label key={item.id}><input type="radio" aria-label={item.label} name={`sc-device-${deviceGroup}`} value={item.id} checked={device === item.id} onChange={() => setDevice(item.id)} />{item.label.split(' ')[0]}<span className="sc-device-size">{item.label.split(' ')[1]}</span></label>)}
      </fieldset>
      <div className="sc-compare-actions">
        <Button disabled={!canGenerate} onClick={() => generate(seed)}>生成方案</Button>
        <Button disabled={!canGenerate} onClick={() => generate(seed + 1)}>换一批</Button>
      </div>
    </div>
    <div className="sc-compare-status" role="status">
      {!event && '尚未确认分组；先在第 02 步确认页面归属。'}
      {event && stale && '分组已变化：候选已过期，请回到第 02 步重新确认后再生成。'}
      {event && !stale && !project.candidates.length && !note && '尚未生成方案；点击“生成方案”查看最多三套结构。'}
      {batchStale && <span>当前候选来自已变更的分组输入，仅作历史参考；重新生成后才能选择，工作稿保留。</span>}
      {note ? <span>{note}</span> : project.candidates.length > 0 && !batchStale && <span>{candidateCountMessage(project.candidates)}</span>}
    </div>
    {error && <p className="sc-compare-error" role="alert">{error}</p>}
    {project.candidates.length > 0 ? <><div className="sc-results-heading"><h2>{project.candidates.length} 套真实页面</h2><p>可操作的页面预览 · 按设备原宽等比缩放</p></div>
    <ol className="sc-candidates">{project.candidates.map((candidate, index) => {
      const resumesDraft = Boolean(project.workingDoc && project.sourceVariantId === candidate.id && onEnterEditor);
      return <li key={candidate.id} className={`sc-candidate${candidateStale(candidate) ? ' sc-candidate--stale' : ''}${expanded === candidate.id ? ' sc-candidate--expanded' : ''}`} data-candidate-id={candidate.id}>
      <header><h2><span>{PLAN_LETTERS[index] ?? index + 1}</span>方案 {PLAN_LETTERS[index] ?? index + 1}</h2><button className="sc-inspect" aria-expanded={expanded === candidate.id} onClick={event => {
        const card = event.currentTarget.closest('li')!;
        setExpanded(expanded === candidate.id ? null : candidate.id);
        requestAnimationFrame(() => card.scrollIntoView({ block: 'start' }));
      }}>{expanded === candidate.id ? '收起整页' : '展开看整页'}</button></header>
      <CandidatePreview doc={candidate.doc} pageId={currentPage?.id} device={device} label={`方案 ${PLAN_LETTERS[index] ?? index + 1} · ${currentPage?.title ?? '页面'} · ${device} 预览`} />
      <div className="sc-structure"><h3>这一套的排列</h3><ul className="sc-candidate-notes">{candidate.explanation.slice(0, -1).flatMap(line => line.split('\n')).map((line, item) => <li key={item}>{line}</li>)}</ul></div>
      <footer>
        {candidateStale(candidate) && <span className="sc-candidate-stale">来自旧分组输入 · 重新生成后可选</span>}
        <Button disabled={!resumesDraft && (!canGenerate || candidateStale(candidate))} onClick={() => choose(candidate.id)}>{resumesDraft ? '继续编辑此稿' : '选这套，开始编辑'}</Button>
        {resumesDraft && <Button disabled={!canGenerate || candidateStale(candidate)} onClick={() => setReplacement({ candidateId: candidate.id })}>从原稿重新开始</Button>}
        {project.sourceVariantId === candidate.id && <span className="sc-muted">当前工作稿起点</span>}</footer>
    </li>; })}</ol></> : <div className="sc-compare-empty"><p>{event ? '还没看到页面？先生成方案，也可以直接从自由拼装开始。' : '完成分组确认后，这里会出现真实候选。'}</p></div>}
    <div className="sc-compare-footer">
      <div><h2>想按自己的方式来？</h2><p>已选组件和页面分组都留着，从空白布局开始摆。</p></div>
      <Button disabled={!canGenerate} onClick={() => choose(null)}>都不喜欢，自己拼装</Button>
    </div>
    {project.workingDoc && <aside className="sc-handoff" aria-label="已交接稿件状态">
      <strong>已交接工作稿 · 来源：{workingSource}</strong>
      <p>{project.workingDoc.pages.length} 页 · 重新生成只更新候选，你的编辑仍保留。</p>
      {onEnterEditor
        ? <Button onClick={onEnterEditor} data-testid="enter-editor">进入编辑</Button>
        : <p>编辑器由 M05 提供；本页不伪造编辑完成。</p>}
    </aside>}
    {project.candidates.length > 0 && <details className="sc-technical"><summary>查看生成记录</summary><p>同输入同 seed 可复现。候选原稿独立于编辑稿。</p>
      {project.candidates.map((candidate, index) => <p key={candidate.id}>方案 {PLAN_LETTERS[index]} · seed {candidate.seed}<br /><code>{candidate.signature}</code></p>)}
      {project.workingDoc && <p>工作稿 revision {project.workingDoc.revision}</p>}
    </details>}
    <Modal open={replacement !== null} title={showCopy ? `如何试用${targetLabel}？` : '替换当前工作稿？'} okText="替换工作稿" cancelText="保留现有稿" getContainer={false} focusable={{ trap: true }} modalRender={content => <div onKeyDownCapture={containDialogTab}>{content}</div>}
      closable={!copying} cancelButtonProps={{ disabled: copying }} okButtonProps={{ disabled: copying, danger: showCopy, type: showCopy ? 'default' : 'primary' }}
      footer={showCopy ? (_, { CancelBtn, OkBtn }) => <><CancelBtn /><OkBtn /><Button loading={copying} disabled={!canGenerate || !target || candidateStale(target)} onClick={() => void tryInCopy()}>在副本中试用{targetLabel}</Button></> : undefined}
      onCancel={() => { if (!copying) { setReplacement(null); setCopyError(''); } }} onOk={() => {
      if (!replacement) return;
      const candidateId = replacement.candidateId;
      setReplacement(null); setCopyError('');
      if (canGenerate && (candidateId === null || project.candidates.some(candidate => candidate.id === candidateId && !candidateStale(candidate)))) handOff(candidateId);
    }}>
      {showCopy && <p><strong>在副本中试用：</strong>保存当前工作稿，新建独立项目并采用{targetLabel}；原稿保留。</p>}
      <p>{showCopy && <strong>替换工作稿：</strong>}这会替换当前编辑内容，并重新开始该稿的撤销历史。购物车、页面分组和候选原稿仍保留。</p>
      {!showCopy && <p>想继续原来的设计，请选“保留现有稿”，再进入编辑。</p>}
      {copyError && <p role="alert" className="sc-compare-error">未打开副本：{copyError}</p>}
    </Modal>
  </section>;
}
