import type { PageSampleId } from './gallery/PageSample';
import { Button } from 'antd';
import { useCallback, useEffect, useRef, useState } from 'react';
import { MembersPage } from '../members/MembersPage';
import { StudioSelectionWorkbench } from './cart/StudioSelectionWorkbench';
import type { WorkbenchRouteView } from './cart/StudioSelectionWorkbench';
import { GalleryPage } from './gallery/GalleryPage';
import type { GallerySelection } from './gallery/ComponentDetail';
import { formatStudioHash, parseStudioHash } from './navigation/routes';
import type { StudioRoute } from './navigation/routes';
import { switchProject } from './navigation/switch-project';
import { confirmProjectImport, duplicateProject, newProject, openProject, prepareProjectImport } from './storage/projects';
import type { ProjectSession } from './storage/projects';
import { ProjectLibrary } from './storage/ProjectLibrary';
import { ProjectSaveBoundary } from './storage/ProjectSaveBoundary';
import type { SaveBoundaryControls } from './storage/ProjectSaveBoundary';
import { StudioFavorites } from './StudioFavorites';
import { isolatedEffectWorkspace } from './storage/database';
import './studio-app.css';

const loadLighthouse = import.meta.env.MODE === 'ui-studio'
  ? () => import('../../../../../tests/manual/ui-studio/knowledge-navigation/after/knowledge-project.json?raw').then(module => module.default)
  : undefined;

/** Hash routes share one live session; only a successful flush can replace it. */
export function StudioApp({ parsed }: { parsed: ReturnType<typeof parseStudioHash> }) {
  const [route, setRoute] = useState<StudioRoute>({ page: 'gallery' });
  const [session, setSession] = useState<ProjectSession | null>(null);
  const [pendingSelections, setPendingSelections] = useState<GallerySelection[] | null>(null);
  const [gallerySelections, setGallerySelections] = useState<GallerySelection[]>([]);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const routeRef = useRef(route);
  const sessionRef = useRef(session);
  const controlsRef = useRef<SaveBoundaryControls | null>(null);
  const switchingRef = useRef(false);
  const settle = useCallback((next: StudioRoute, nextSession: ProjectSession | null, replace = false) => {
    routeRef.current = next;
    sessionRef.current = nextSession;
    setRoute(next); setSession(nextSession); setError('');
    const hash = formatStudioHash(next);
    if (window.location.hash !== hash) {
      if (replace) {
        window.history.replaceState(null, '', hash);
        window.dispatchEvent(new HashChangeEvent('hashchange'));
      } else window.location.hash = hash;
    }
  }, []);
  const navigate = useCallback(async (next: StudioRoute, fromHash = false) => {
    if (switchingRef.current) return;
    const current = sessionRef.current;
    const changesProject = 'projectId' in next && next.projectId !== current?.project.id;
    const leavesProject = next.page === 'projects' && current;
    if (!changesProject && !leavesProject) { settle(next, current, fromHash); return; }
    switchingRef.current = true;
    setStatus('正在保存并打开页面…'); setError('');
    // Typed hashes/back-forward have already moved the URL. Keep the current route visible
    // until the same saver really flushes; failure must not push a second history entry.
    if (fromHash) {
      window.history.replaceState(null, '', formatStudioHash(routeRef.current));
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    }
    try {
      if ('projectId' in next) {
        const controls = controlsRef.current;
        const result = await switchProject(next, current && controls ? { flush: controls.flush, dispose: () => {} } : null);
        if (result.status === 'failed') throw new Error(result.message);
        setPendingSelections(null);
        settle(result.route, result.session, fromHash);
      } else {
        await controlsRef.current?.flush();
        controlsRef.current = null;
        setPendingSelections(null);
        settle(next, null, fromHash);
      }
    } catch (failure) {
      setError(`页面切换未完成：${failure instanceof Error ? failure.message : String(failure)}。当前项目已保留，可重试或下载 JSON。`);
    } finally { switchingRef.current = false; setStatus(''); }
  }, [settle]);
  const targetHash = parsed.status === 'ready' ? formatStudioHash(parsed.route) : null;
  useEffect(() => {
    if (!targetHash || targetHash === formatStudioHash(routeRef.current)) return;
    const next = parseStudioHash(targetHash);
    if (next.status === 'ready') queueMicrotask(() => { void navigate(next.route, true); });
  }, [targetHash, navigate]);

  const startFromHomeGallery = async (selections: GallerySelection[]) => {
    if (switchingRef.current) return;
    switchingRef.current = true; setStatus('正在创建新项目…'); setError('');
    try {
      const project = await newProject('我的界面选型');
      const loaded = await openProject(project.id);
      if (!loaded) throw new Error('新项目无法打开，请在项目库重试。');
      setPendingSelections(selections);
      setGallerySelections([]);
      settle({ page: 'cart', projectId: project.id }, loaded);
    } catch (failure) { setError(failure instanceof Error ? failure.message : String(failure)); }
    finally { switchingRef.current = false; setStatus(''); }
  };
  const usePageSample = async (id: PageSampleId) => {
    if (switchingRef.current) throw new Error('正在切换项目，请稍后重试。');
    switchingRef.current = true;
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}studio-samples/${id}.project.json`);
      if (!response.ok) throw new Error('暂时未能载入样板，请重试。');
      const prepared = prepareProjectImport(await response.text());
      await controlsRef.current?.flush();
      const loaded = await confirmProjectImport(prepared);
      setPendingSelections(null);
      settle({ page: loaded.requiresReconfirmation || !loaded.project.workingDoc ? 'cart' : 'edit', projectId: loaded.project.id }, loaded);
    } finally { switchingRef.current = false; }
  };
  const onBoundaryLeave = useCallback(() => {
    controlsRef.current = null; setPendingSelections(null); settle({ page: 'projects' }, null);
  }, [settle]);
  const onBoundaryControls = useCallback((controls: SaveBoundaryControls) => { controlsRef.current = controls; }, []);
  const onBoundaryChange = useCallback((project: ProjectSession['project']) => {
    const current = sessionRef.current;
    if (current) { const next = { ...current, project }; sessionRef.current = next; setSession(next); }
  }, []);
  const onRouteView = useCallback((page: WorkbenchRouteView) => {
    const current = sessionRef.current;
    if (current) void navigate(page === 'gallery' ? { page: 'gallery' } : { page, projectId: current.project.id });
  }, [navigate]);
  const tryCandidateInCopy = async (candidateId: string, label: string) => {
    const current = sessionRef.current;
    const controls = controlsRef.current;
    if (!current || !controls || switchingRef.current) throw new Error('当前项目正在切换，请稍后重试。');
    switchingRef.current = true;
    let copiedTitle: string | undefined;
    try {
      await controls.flush();
      const copy = await duplicateProject(current.project.id, `${current.project.title} · ${label}试用`, candidateId);
      copiedTitle = copy.title;
      const loaded = await openProject(copy.id);
      if (!loaded) throw new Error('未找到新副本。');
      setPendingSelections(null);
      settle({ page: 'edit', projectId: copy.id }, loaded);
    } catch (failure) {
      if (copiedTitle) throw new Error(`已创建「${copiedTitle}」，但未能打开。请返回项目库打开该副本，避免重复创建。`);
      throw failure;
    } finally { switchingRef.current = false; }
  };
  const invalid = parsed.status === 'invalid';
  const members = !invalid && route.page === 'members';
  const targetPage = invalid ? null : route.page;
  const workbenchVisible = Boolean(session) && (route.page === 'gallery' || 'projectId' in route);
  const workbenchRouteView: WorkbenchRouteView | undefined = route.page === 'gallery' ? 'gallery'
    : 'projectId' in route ? route.page : undefined;
  return <div className="sa-shell">
    {!members && !invalid && <header className="sa-nav" aria-label="全局导航">
      <a className="sa-brand" href="#/gallery" onClick={event => { event.preventDefault(); void navigate({ page: 'gallery' }); }}> <span className="sa-brand-mark" aria-hidden="true"><i/><i/><i/><i/></span>UI STUDIO</a>
      <nav>
        {([['gallery', '图库'], ['projects', '我的项目'], ['favorites', '收藏'], ['members', '组件示例']] as const).map(([page, label]) =>
          <a key={page} href={page === 'members' ? '#/examples/members' : `#/${page}`} onClick={event => { event.preventDefault(); void navigate({ page }); }} aria-current={route.page === page ? 'page' : undefined}>{label}</a>)}
        {session && <span className="sa-nav-project">当前项目 · {session.project.title}</span>}
      </nav>
    </header>}
    {!members && !invalid && isolatedEffectWorkspace && <p className="sa-status">{loadLighthouse ? '本地试用' : '效果试用'} · 使用独立项目库；如需沿用旧项目，可导入其 JSON 副本。</p>}
    {!members && !invalid && (status || error) && <p className="sa-status" role={error ? 'alert' : 'status'}>{error || status}</p>}
    {session && <div className="sa-project-area" hidden={!workbenchVisible}>
      <ProjectSaveBoundary session={session} onChange={onBoundaryChange} onLeave={onBoundaryLeave} onControls={onBoundaryControls}>
        {({ project, commit }) => <StudioSelectionWorkbench
          project={project}
          initialAlternatives={session.metadata?.alternatives}
          requiresReconfirmation={session.requiresReconfirmation}
          confirmationIssue={session.confirmationIssue}
          routeView={workbenchRouteView}
          onRouteView={onRouteView}
          onTryCandidateInCopy={tryCandidateInCopy}
          onUsePageSample={usePageSample}
          pendingSelections={pendingSelections ?? undefined}
          onConfirm={event => commit(event.project, { alternatives: event.alternatives, confirmedInputKey: event.inputKey })}
          onProjectChange={next => commit(next)}
        />}
      </ProjectSaveBoundary>
    </div>}
    {invalid && <main className="sa-page" role="alert">
      <h1>页面路径不存在</h1><p>{parsed.problem.message}</p>
      <Button type="primary" onClick={() => void navigate(parsed.problem.recovery)}>返回图库</Button>
    </main>}
    {members && <MembersPage />}
    {!members && !invalid && !session && targetPage === 'gallery' && <GalleryPage
      onUsePageSample={usePageSample}
      onAdd={selection => void startFromHomeGallery([...gallerySelections.filter(item => item.componentId !== selection.componentId || item.variantId !== selection.variantId), selection])}
      selection={{
        items: gallerySelections.map(item => ({ ...item, id: `${item.componentId}/${item.variantId}` })),
        onToggleDefault: entry => setGallerySelections(current => current.some(item => item.componentId === entry.id && item.variantId === 'default')
          ? current.filter(item => item.componentId !== entry.id || item.variantId !== 'default')
          : [...current, { componentId: entry.id, variantId: 'default', props: structuredClone(entry.defaults) }]),
        onRemove: id => setGallerySelections(current => current.filter(item => `${item.componentId}/${item.variantId}` !== id)),
        onContinue: () => void startFromHomeGallery(gallerySelections), busy: Boolean(status),
      }}
    />}
    {!members && !invalid && !session && targetPage === 'projects' && <ProjectLibrary loadExample={loadLighthouse} onOpen={loaded => {
      settle({ page: loaded.requiresReconfirmation || !loaded.project.workingDoc ? 'cart' : 'edit', projectId: loaded.project.id }, loaded);
    }} />}
    {!members && !invalid && targetPage === 'favorites' && <StudioFavorites onBrowse={() => void navigate({ page: 'gallery' })} />}
    {!members && !invalid && !session && targetPage !== null && 'projectId' in parsed.route && <main className="sa-page">
      <h1>正在打开项目…</h1><p role="status">若长时间未响应，请返回图库或项目库。</p>
      <Button onClick={() => void navigate({ page: 'projects' })}>打开项目库</Button>
    </main>}
  </div>;
}
