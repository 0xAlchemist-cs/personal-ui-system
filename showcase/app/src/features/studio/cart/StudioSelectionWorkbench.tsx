import type { PageSampleId } from '../gallery/PageSample';
import { Button } from '../gallery/coss/button';
import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { createProject } from '../document/project';
import type { StudioProject } from '../document/types';
import { GalleryPage } from '../gallery/GalleryPage';
import { StudioPreviewProvider } from '../StudioPreviewProvider';
import type { GallerySelection } from '../gallery/ComponentDetail';
import { ExportDialog } from '../export/ExportDialog';
import { CartPanel } from './CartPanel';
import { PageGrouping } from './PageGrouping';
import { CandidateComparison } from '../layouts/CandidateComparison';
import { addItem, removeItem, confirmationIssues, confirmPlan, groupingInput } from './transitions';
import type { NavigationAlternatives } from './transitions';
import './cart.css';

// The editor runtime (canvas, tree, properties panel) only loads when editing is first entered;
// gallery covers and candidate previews never preload it.
const StudioEditor = lazy(() => import('../editor/StudioEditor').then(module => ({ default: module.StudioEditor })));

export type GroupingConfirmation = { project: StudioProject; inputKey: string; alternatives: NavigationAlternatives };
export type WorkbenchRouteView = 'gallery' | 'cart' | 'compare' | 'edit';
export type StudioSelectionWorkbenchProps = {
  initialProject?: StudioProject;
  onConfirm?: (event: GroupingConfirmation) => void;
  /** Save-boundary host: upstream project reference; every complete edit flows back through onProjectChange. */
  project?: StudioProject;
  onProjectChange?: (next: StudioProject) => void;
  /** Restored sidecar navigation alternatives for the opened session. */
  initialAlternatives?: NavigationAlternatives;
  /** Opened session demands a fresh grouping confirmation before candidate generation. */
  requiresReconfirmation?: boolean;
  confirmationIssue?: string | null;
  /** Route-driven view: hash navigation sets the step; internal transitions report back via onRouteView. */
  routeView?: WorkbenchRouteView;
  onRouteView?: (page: WorkbenchRouteView) => void;
  onTryCandidateInCopy?: (candidateId: string, label: string) => Promise<void>;
  /** Selection handed over by a session-less gallery host; applied once per new reference. */
  pendingSelection?: GallerySelection;
  /** Default selections collected while browsing; same addItem contract, one project commit. */
  pendingSelections?: GallerySelection[];
  onUsePageSample?: (id: PageSampleId) => Promise<void>;
};

export function StudioSelectionWorkbench({ initialProject, onConfirm, project: upstreamProject, onProjectChange, initialAlternatives, requiresReconfirmation = false, confirmationIssue, routeView, onRouteView, onTryCandidateInCopy, pendingSelection, pendingSelections, onUsePageSample }: StudioSelectionWorkbenchProps) {
  const initial = initialProject ?? upstreamProject;
  const [project, setProject] = useState(() => {
    const base = initial ?? createProject('我的界面选型');
    return base.planConfirmed && confirmationIssues(base, initialAlternatives ?? {}).length ? { ...base, planConfirmed: false } : base;
  });
  const [view, setView] = useState<'gallery' | 'grouping' | 'candidates' | 'editor'>(() => {
    // A genuinely blank project starts from the gallery; the re-confirmation gate only
    // pins the grouping step for sessions that actually carry prior content.
    const blank = !initial || (!initial.cart.length && !initial.pagePlan.pages.length && !initial.candidates.length && !initial.workingDoc);
    if (routeView) return routeView === 'edit' ? 'editor' : routeView === 'compare' ? 'candidates' : routeView === 'cart' ? 'grouping' : 'gallery';
    if (requiresReconfirmation && !blank) return 'grouping';
    return initial?.workingDoc ? 'editor' : initial && !blank ? 'grouping' : 'gallery';
  });
  // Keep-alive: once entered, the editor stays mounted (hidden) so cart/compare switches inside
  // the same project never rebuild history; external replacement still rebuilds inside StudioEditor.
  const [editorOpened, setEditorOpened] = useState(() => routeView ? routeView === 'edit' : Boolean(initial?.workingDoc) && !requiresReconfirmation);
  const [selected, setSelected] = useState<string | null>(null);
  const [alternatives, setAlternatives] = useState<NavigationAlternatives>(() => initialAlternatives ? structuredClone(initialAlternatives) : {});
  const [feedback, setFeedback] = useState(() => requiresReconfirmation ? (confirmationIssue ?? '分组需要重新确认，请重新确认页面归属。') : '');
  const [event, setEvent] = useState<GroupingConfirmation | null>(() => initial?.planConfirmed && !requiresReconfirmation && !confirmationIssues(initial, initialAlternatives ?? {}).length
    ? { project: initial, alternatives: structuredClone(initialAlternatives ?? {}), inputKey: groupingInput(initial, initialAlternatives ?? {}) } : null);
  const [exportOpen, setExportOpen] = useState(false);
  useEffect(() => { if (view === 'grouping' && selected) document.getElementById(`cart-${selected}`)?.focus(); }, [selected, view, project.cart.length]);
  useEffect(() => { if (view === 'editor') document.getElementById('studio-selection')?.focus(); }, [view]);
  const upstreamRef = useRef(upstreamProject);
  // Boundary echoes committed projects back; adopt them unless it is our own reference.
  useEffect(() => {
    if (upstreamProject === undefined || upstreamProject === upstreamRef.current) return;
    upstreamRef.current = upstreamProject;
    setProject(current => (current === upstreamProject ? current : upstreamProject));
  }, [upstreamProject]);
  // Hash navigation drives the step. Route changes adjust the view during render (the React
  // documented pattern for prop-derived state); internal transitions echo back as new routes.
  const [lastRouteView, setLastRouteView] = useState(routeView);
  if (routeView !== lastRouteView) {
    setLastRouteView(routeView);
    setView(routeView === 'edit' ? 'editor' : routeView === 'compare' ? 'candidates' : routeView === 'cart' ? 'grouping' : 'gallery');
  }
  if (routeView === 'edit' && !editorOpened) setEditorOpened(true);
  const routeOf = (next: 'gallery' | 'grouping' | 'candidates' | 'editor'): WorkbenchRouteView =>
    next === 'gallery' ? 'gallery' : next === 'candidates' ? 'compare' : next === 'editor' ? 'edit' : 'cart';
  const goTo = (next: 'gallery' | 'grouping' | 'candidates' | 'editor') => { setView(next); onRouteView?.(routeOf(next)); };
  const applyChange = (next: StudioProject) => { setProject(next); onProjectChange?.(next); };
  const change = (next: StudioProject) => { applyChange(next); setAlternatives({}); setFeedback('选型已更新，请重新确认分组。'); };
  const add = (selections: GallerySelection[]) => {
    let nextProject = project;
    let selectedId = selected;
    let added = 0;
    for (const selection of selections) {
      const next = addItem(nextProject, selection);
      nextProject = next.project; selectedId = next.selectedId; if (next.added) added++;
    }
    if (added) { applyChange(nextProject); setAlternatives({}); }
    setSelected(selectedId); goTo('grouping');
    setFeedback(added ? `已带入 ${added} 项组件，请确认页面归属。` : '已有相同组件与变体，已定位原实例；需要另一份请点“复制一份”。');
  };
  // A session-less gallery hands its first selection over; apply it once per new reference.
  const appliedSelectionRef = useRef<GallerySelection | GallerySelection[] | null>(null);
  const addRef = useRef(add);
  useEffect(() => { addRef.current = add; });
  useEffect(() => {
    const incoming = pendingSelections ?? pendingSelection;
    if (!incoming || appliedSelectionRef.current === incoming) return;
    appliedSelectionRef.current = incoming;
    addRef.current(Array.isArray(incoming) ? incoming : [incoming]);
  }, [pendingSelection, pendingSelections]);
  const enterEditor = (message: string) => { setEditorOpened(true); goTo('editor'); setFeedback(message); };
  const sourceIndex = project.candidates.findIndex(candidate => candidate.id === project.sourceVariantId);
  const draftTitle = project.sourceVariantId
    ? `${sourceIndex >= 0 ? `方案 ${String.fromCharCode(65 + sourceIndex)}` : '已保留方案'}的工作稿`
    : '自由拼装稿';
  return <StudioPreviewProvider presetId="minimal-saas"><div className="sc-workbench"><header className="sc-topbar"><span className="sc-brand">选型工作台</span><nav aria-label="选型步骤"><Button variant={view === 'gallery' ? 'default' : 'ghost'} onClick={() => goTo('gallery')}>01 浏览图库</Button><Button variant={view === 'grouping' ? 'default' : 'ghost'} onClick={() => goTo('grouping')}>02 购物车与分组 ({project.cart.length})</Button><Button variant={view === 'candidates' ? 'default' : 'ghost'} disabled={!event} onClick={() => goTo('candidates')}>03 方案比较</Button><Button variant={view === 'editor' ? 'default' : 'ghost'} disabled={!project.workingDoc} onClick={() => enterEditor('正在编辑工作稿；候选原稿保持不变。')}>04 编辑工作稿</Button></nav><div className="sc-topbar-actions">{project.workingDoc && view !== 'editor' && <Button onClick={() => setExportOpen(true)} data-testid="workbench-export">导出实施参考</Button>}</div></header><div className="sc-feedback" role="status" hidden={view === 'editor'}>{feedback || '先选真实组件，再决定页面结构。'}</div>
    {view === 'gallery' && <GalleryPage onUsePageSample={onUsePageSample} onAdd={selection => add([selection])} selection={{ items: project.cart,
      onToggleDefault: entry => {
        const existing = project.cart.find(item => item.componentId === entry.id && item.variantId === 'default');
        if (existing) change(removeItem(project, existing.id));
        else { const next = addItem(project, { componentId: entry.id, variantId: 'default', props: entry.defaults }); change(next.project); setSelected(next.selectedId); }
      },
      onRemove: id => change(removeItem(project, id)), onContinue: () => { setSelected(project.cart[0]?.id ?? null); goTo('grouping'); },
    }} />}
    {view === 'candidates' && <main id="studio-selection" className="sc-selection"><CandidateComparison event={event} project={project} currentInputKey={groupingInput(project, alternatives)} onChange={next => { applyChange(next); setFeedback('方案比较已更新项目；工作稿与候选快照按选择保留。'); }} onEnterEditor={() => enterEditor('已进入工作稿编辑；候选原稿保持不变。')} onTryInCopy={onTryCandidateInCopy} /></main>}
    {editorOpened && <main id={view === 'editor' ? 'studio-selection' : undefined} className="sc-selection" tabIndex={-1} aria-label="工作稿编辑" data-testid="workbench-editor" hidden={view !== 'editor'}>
      {project.workingDoc && <header className="sc-edit-context" aria-labelledby="sc-draft-title">
        <div className="sc-edit-identity">
          <span className="sc-eyebrow">04 / 编辑工作稿</span>
          <h1 id="sc-draft-title">{draftTitle}<span className="sc-edit-badge">独立工作稿</span></h1>
          <p>在下方调整页面；候选原稿保留不变。满意后，导出这份工作稿。</p>
        </div>
        <div className="sc-edit-actions">
          <Button variant="outline" onClick={() => goTo('candidates')}>返回方案比较</Button>
          <Button onClick={() => setExportOpen(true)} data-testid="workbench-export">导出实施参考</Button>
        </div>
      </header>}
      <Suspense fallback={<p role="status" className="sc-editor-loading">正在加载编辑器…</p>}><StudioEditor project={project} onChange={applyChange} /></Suspense></main>}
    {view === 'grouping' && <main id="studio-selection" className="sc-selection"><header className="sc-intro"><span className="sc-eyebrow">PERSONAL UI SYSTEM / 选择 → 组织 → 确认</span><h1>把选择，组织成页面。</h1><p>先明确每个实例的去处，再开始下一步设计。</p></header><div className="sc-columns"><CartPanel project={project} onChange={change} selectedId={selected} onSelect={setSelected} /><PageGrouping project={project} onChange={change} alternatives={alternatives} onAlternatives={value => { setAlternatives(value); applyChange({ ...project, planConfirmed: false }); }} onConfirm={() => {
      const confirmed = confirmPlan(project, alternatives);
      const next = { project: confirmed, inputKey: groupingInput(confirmed, alternatives), alternatives: structuredClone(alternatives) };
      setProject(confirmed); setEvent(structuredClone(next)); goTo('candidates'); setFeedback('分组已确认，进入方案比较。');
      // The host commits the confirmation itself with the new sidecar; a fallback keeps the
      // project flowing when only onProjectChange is wired.
      if (onConfirm) onConfirm(next); else onProjectChange?.(confirmed);
    }} /></div>{project.candidates.length > 0 && <p role="status">{project.candidates.some(candidate => !project.planConfirmed || candidate.inputKey !== groupingInput(project, alternatives)) ? '已有候选已过期；快照和工作稿保留。' : '已有候选与当前输入一致。'}</p>}
    </main>}
    {view !== 'gallery' && view !== 'editor' && <div className="sc-event-wrap"><details className="sc-event"><summary>实际确认事件{event ? ' · 已发出' : ' · 尚未触发'}</summary><pre aria-label="实际确认事件">{event ? JSON.stringify(event, null, 2) : '尚未触发确认；没有生成布局。'}</pre></details><details className="sc-event"><summary>当前 StudioProject</summary><pre data-testid="studio-project">{JSON.stringify(project, null, 2)}</pre></details></div>}
    {exportOpen && <ExportDialog project={project} onProjectChange={applyChange} onClose={() => setExportOpen(false)} />}
  </div></StudioPreviewProvider>;
}
