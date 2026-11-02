import { Button } from 'antd';
import { useId, useState } from 'react';
import type { Device, StudioProject } from '../document/types';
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

export function CandidateComparison({ event, project, currentInputKey, onChange, onEnterEditor }: {
  event: ComparisonEvent | null; project: StudioProject; currentInputKey: string;
  onChange: (project: StudioProject) => void;
  onEnterEditor?: () => void;
}) {
  const [seed, setSeed] = useState(1);
  const [device, setDevice] = useState<Device>('desktop');
  const [pageId, setPageId] = useState<string>('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const deviceGroup = useId();
  const stale = Boolean(event && event.inputKey !== currentInputKey);
  // Generation and manual assembly need the current confirmed grouping; an unconfirmed project
  // must not sneak past re-confirmation even when the input key happens to match.
  const canGenerate = Boolean(event) && !stale && project.planConfirmed;
  // Every candidate carries its own input key: after a rename-and-reconfirm the old batch keeps
  // its snapshots but is honestly stale and unselectable until a fresh batch is generated.
  const candidateStale = (candidate: { inputKey: string }) => candidate.inputKey !== currentInputKey || !project.planConfirmed;
  const batchStale = project.candidates.length > 0 && candidateStale(project.candidates[0]!);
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
    } catch (caught) { setError(caught instanceof Error ? caught.message : String(caught)); }
  };
  return <section className="sc-compare" aria-labelledby="compare-title">
    <header className="sc-compare-intro"><span className="sc-eyebrow">03 / 方案比较</span>
      <h1 id="compare-title">比较真实的结构差异，再决定起点。</h1>
      <p>每套方案保持相同页面、组件与风格，只在布局决策上不同；选择前不覆盖任何已有稿件。</p></header>
    <div className="sc-compare-toolbar">
      <label>比较页面<select aria-label="比较页面" value={currentPage?.id ?? ''} disabled={!pages.length} onChange={e => setPageId(e.target.value)}>
        {!pages.length && <option value="">生成后可选择页面</option>}
        {pages.map(page => <option key={page.id} value={page.id}>{page.title || '未命名页面'}</option>)}
      </select></label>
      <fieldset className="sc-device-field"><legend>预览设备</legend>
        {DEVICES.map(item => <label key={item.id}><input type="radio" name={`sc-device-${deviceGroup}`} value={item.id} checked={device === item.id} onChange={() => setDevice(item.id)} />{item.label}</label>)}
      </fieldset>
      <div className="sc-compare-actions">
        <Button type="primary" disabled={!canGenerate} onClick={() => generate(seed)}>生成方案</Button>
        <Button disabled={!canGenerate} onClick={() => generate(seed + 1)}>换一批</Button>
      </div>
    </div>
    <div className="sc-compare-status" role="status">
      {!event && '尚未确认分组；先在第 02 步确认页面归属。'}
      {event && stale && '分组已变化：候选已过期，请回到第 02 步重新确认后再生成。'}
      {event && !stale && !project.candidates.length && !note && '尚未生成方案；点击“生成方案”查看最多三套结构。'}
      {batchStale && <span>当前候选来自已变更的分组输入，仅作历史参考；重新生成后才能选择，工作稿保留。</span>}
      {note && <span>{note}</span>}
      {project.candidates.length > 0 && !batchStale && <small>seed {seed} · 同输入同 seed 可复现；候选原稿不会被编辑覆盖。</small>}
    </div>
    {error && <p className="sc-compare-error" role="alert">{error}</p>}
    {project.candidates.length > 0 ? <ol className="sc-candidates">{project.candidates.map((candidate, index) => <li key={candidate.id} className={candidateStale(candidate) ? 'sc-candidate sc-candidate--stale' : 'sc-candidate'} data-candidate-id={candidate.id}>
      <header><h2>方案 {PLAN_LETTERS[index] ?? index + 1}</h2><code title={candidate.signature}>{candidate.signature.slice(0, 8)}…{candidate.signature.slice(-6)}</code></header>
      <ul className="sc-candidate-notes">{candidate.explanation.map((line, item) => <li key={item}>{line}</li>)}</ul>
      <div className="sc-candidate-stage">
        <DocumentPreview doc={candidate.doc} pageId={currentPage?.id} device={device} label={`方案 ${PLAN_LETTERS[index] ?? index + 1} · ${currentPage?.title ?? '页面'} · ${device} 预览`} />
      </div>
      <footer>
        {candidateStale(candidate) && <span className="sc-candidate-stale">来自旧分组输入 · 重新生成后可选</span>}
        <Button type="primary" disabled={!canGenerate || candidateStale(candidate)} onClick={() => handOff(candidate.id)}>使用此方案并交接</Button>
        {project.sourceVariantId === candidate.id && <span className="sc-muted">当前工作稿起点</span>}</footer>
    </li>)}</ol> : <div className="sc-compare-empty"><p>{event ? '当前没有可比较的候选；可重新生成，或直接自由拼装。' : '完成分组确认后，这里会出现真实候选。'}</p></div>}
    <div className="sc-compare-footer">
      <Button disabled={!canGenerate} onClick={() => handOff(null)}>都不喜欢，自己拼装</Button>
      <p className="sc-muted">保留购物车与页面分组，按已确认分组创建空容器工作稿。</p>
    </div>
    {project.workingDoc && <aside className="sc-handoff" aria-label="已交接稿件状态">
      <strong>已交接工作稿 · 来源：{workingSource}</strong>
      <p>revision {project.workingDoc.revision} · {project.workingDoc.pages.length} 页。重新生成候选不修改此稿。</p>
      {onEnterEditor
        ? <Button type="primary" onClick={onEnterEditor} data-testid="enter-editor">进入编辑</Button>
        : <p>编辑器由 M05 提供；本页不伪造编辑完成。</p>}
    </aside>}
  </section>;
}
