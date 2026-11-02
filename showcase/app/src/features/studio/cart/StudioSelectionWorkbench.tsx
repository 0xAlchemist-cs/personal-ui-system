import { Button } from 'antd';
import { useEffect, useState } from 'react';
import { createProject } from '../document/project';
import type { StudioProject } from '../document/types';
import { GalleryPage } from '../gallery/GalleryPage';
import { StudioPreviewProvider } from '../StudioPreviewProvider';
import type { GallerySelection } from '../gallery/ComponentDetail';
import { StudioEditor } from '../editor/StudioEditor';
import { CartPanel } from './CartPanel';
import { PageGrouping } from './PageGrouping';
import { CandidateComparison } from '../layouts/CandidateComparison';
import { addItem, confirmationIssues, confirmPlan, groupingInput } from './transitions';
import type { NavigationAlternatives } from './transitions';
import './cart.css';

export type GroupingConfirmation = { project: StudioProject; inputKey: string; alternatives: NavigationAlternatives };
export function StudioSelectionWorkbench({ initialProject, onConfirm }: { initialProject?: StudioProject; onConfirm?: (event: GroupingConfirmation) => void }) {
  const [project, setProject] = useState(() => {
    const initial = initialProject ?? createProject('我的界面选型');
    return initial.planConfirmed && confirmationIssues(initial).length ? { ...initial, planConfirmed: false } : initial;
  });
  const [view, setView] = useState<'gallery' | 'grouping' | 'candidates' | 'editor'>(initialProject?.workingDoc ? 'editor' : initialProject ? 'grouping' : 'gallery');
  const [selected, setSelected] = useState<string | null>(null);
  const [alternatives, setAlternatives] = useState<NavigationAlternatives>({});
  const [feedback, setFeedback] = useState('');
  const [event, setEvent] = useState<GroupingConfirmation | null>(null);
  useEffect(() => { if (view === 'grouping' && selected) document.getElementById(`cart-${selected}`)?.focus(); }, [selected, view, project.cart.length]);
  const change = (next: StudioProject) => { setProject(next); setAlternatives({}); setFeedback('选型已更新，请重新确认分组。'); };
  const add = (selection: GallerySelection) => {
    const next = addItem(project, selection);
    if (next.added) { setProject(next.project); setAlternatives({}); }
    setSelected(next.selectedId); setView('grouping');
    setFeedback(next.added ? '已加入购物车。' : '已有相同组件与变体，已定位原实例；需要另一份请点“复制一份”。');
  };
  return <StudioPreviewProvider presetId="minimal-saas"><div className="sc-workbench"><header className="sc-topbar"><a href="#studio-selection" className="sc-brand">UI STUDIO <span>/ 选型工作台</span></a><nav aria-label="选型步骤"><Button type={view === 'gallery' ? 'primary' : 'default'} onClick={() => setView('gallery')}>01 浏览图库</Button><Button type={view === 'grouping' ? 'primary' : 'default'} onClick={() => setView('grouping')}>02 购物车与分组 ({project.cart.length})</Button><Button type={view === 'candidates' ? 'primary' : 'default'} disabled={!event} onClick={() => setView('candidates')}>03 方案比较</Button><Button type={view === 'editor' ? 'primary' : 'default'} disabled={!project.workingDoc} onClick={() => { setView('editor'); setFeedback('正在编辑工作稿；候选原稿保持不变。'); }}>04 编辑工作稿</Button></nav></header><div className="sc-feedback" role="status">{feedback || '先选真实组件，再决定页面结构。'}</div>
    {view === 'gallery' ? <GalleryPage onAdd={add} /> : view === 'candidates' ? <main id="studio-selection" className="sc-selection"><CandidateComparison event={event} project={project} currentInputKey={groupingInput(project, alternatives)} onChange={next => { setProject(next); setFeedback('方案比较已更新项目；工作稿与候选快照按选择保留。'); }} onEnterEditor={() => { setView('editor'); setFeedback('已进入工作稿编辑；候选原稿保持不变。'); }} /></main> : view === 'editor' ? <main id="studio-selection" className="sc-selection"><StudioEditor project={project} onChange={setProject} /></main> : <main id="studio-selection" className="sc-selection"><header className="sc-intro"><span className="sc-eyebrow">PERSONAL UI SYSTEM / 选择 → 组织 → 确认</span><h1>把选择，组织成页面。</h1><p>先明确每个实例的去处，再开始下一步设计。</p></header><div className="sc-columns"><CartPanel project={project} onChange={change} selectedId={selected} onSelect={setSelected} /><PageGrouping project={project} onChange={change} alternatives={alternatives} onAlternatives={value => { setAlternatives(value); setProject({ ...project, planConfirmed: false }); }} onConfirm={() => {
      const confirmed = confirmPlan(project, alternatives);
      const next = { project: confirmed, inputKey: groupingInput(confirmed, alternatives), alternatives: structuredClone(alternatives) };
      setProject(confirmed); setEvent(structuredClone(next)); setView('candidates'); setFeedback('分组已确认，进入方案比较。'); onConfirm?.(next);
    }} /></div>{project.candidates.length > 0 && <p role="status">{project.candidates.some(candidate => !project.planConfirmed || candidate.inputKey !== groupingInput(project, alternatives)) ? '已有候选已过期；快照和工作稿保留。' : '已有候选与当前输入一致。'}</p>}
    </main>}
    {view !== 'gallery' && view !== 'editor' && <div className="sc-event-wrap"><details className="sc-event"><summary>实际确认事件{event ? ' · 已发出' : ' · 尚未触发'}</summary><pre aria-label="实际确认事件">{event ? JSON.stringify(event, null, 2) : '尚未触发确认；没有生成布局。'}</pre></details><details className="sc-event"><summary>当前 StudioProject</summary><pre data-testid="studio-project">{JSON.stringify(project, null, 2)}</pre></details></div>}
  </div></StudioPreviewProvider>;
}
