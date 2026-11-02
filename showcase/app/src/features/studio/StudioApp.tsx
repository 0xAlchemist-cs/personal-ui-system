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
import { newProject, openProject } from './storage/projects';
import type { ProjectSession } from './storage/projects';
import { ProjectLibrary } from './storage/ProjectLibrary';
import { ProjectSaveBoundary } from './storage/ProjectSaveBoundary';
import type { SaveBoundaryControls } from './storage/ProjectSaveBoundary';
import { StudioFavorites } from './StudioFavorites';
import './studio-app.css';

/** Hash routes share one live session; only a successful flush can replace it. */
export function StudioApp({ parsed }: { parsed: ReturnType<typeof parseStudioHash> }) {
  const [route, setRoute] = useState<StudioRoute>({ page: 'gallery' });
  const [session, setSession] = useState<ProjectSession | null>(null);
  const [pendingSelection, setPendingSelection] = useState<GallerySelection | null>(null);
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
        setPendingSelection(null);
        settle(result.route, result.session, fromHash);
      } else {
        await controlsRef.current?.flush();
        controlsRef.current = null;
        setPendingSelection(null);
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

  const addFromHomeGallery = async (selection: GallerySelection) => {
    if (switchingRef.current) return;
    switchingRef.current = true; setStatus('正在创建新项目…'); setError('');
    try {
      const project = await newProject('我的界面选型');
      const loaded = await openProject(project.id);
      if (!loaded) throw new Error('新项目无法打开，请在项目库重试。');
      setPendingSelection(selection);
      settle({ page: 'cart', projectId: project.id }, loaded);
    } catch (failure) { setError(failure instanceof Error ? failure.message : String(failure)); }
    finally { switchingRef.current = false; setStatus(''); }
  };
  const onBoundaryLeave = useCallback(() => {
    controlsRef.current = null; setPendingSelection(null); settle({ page: 'projects' }, null);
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
  const invalid = parsed.status === 'invalid';
  const members = !invalid && route.page === 'members';
  const targetPage = invalid ? null : route.page;
  const workbenchVisible = Boolean(session) && (route.page === 'gallery' || 'projectId' in route);
  const workbenchRouteView: WorkbenchRouteView | undefined = route.page === 'gallery' ? 'gallery'
    : 'projectId' in route ? route.page : undefined;
  return <div className="sa-shell">
    {!members && !invalid && <header className="sa-nav" aria-label="全局导航">
      <a className="sa-brand" href="#/gallery" onClick={event => { event.preventDefault(); void navigate({ page: 'gallery' }); }}>UI STUDIO</a>
      <nav>
        {([['gallery', '图库'], ['projects', '我的项目'], ['favorites', '收藏'], ['members', '组件示例']] as const).map(([page, label]) =>
          <a key={page} href={page === 'members' ? '#/examples/members' : `#/${page}`} onClick={event => { event.preventDefault(); void navigate({ page }); }} aria-current={route.page === page ? 'page' : undefined}>{label}</a>)}
        {session && <span className="sa-nav-project">当前项目 · {session.project.title}</span>}
      </nav>
    </header>}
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
          pendingSelection={pendingSelection ?? undefined}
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
    {!members && !invalid && !session && targetPage === 'gallery' && <GalleryPage onAdd={selection => void addFromHomeGallery(selection)} />}
    {!members && !invalid && !session && targetPage === 'projects' && <ProjectLibrary onOpen={loaded => {
      settle({ page: loaded.requiresReconfirmation || !loaded.project.workingDoc ? 'cart' : 'edit', projectId: loaded.project.id }, loaded);
    }} />}
    {!members && !invalid && targetPage === 'favorites' && <StudioFavorites onBrowse={() => void navigate({ page: 'gallery' })} />}
    {!members && !invalid && !session && targetPage !== null && 'projectId' in parsed.route && <main className="sa-page">
      <h1>正在打开项目…</h1><p role="status">若长时间未响应，请返回图库或项目库。</p>
      <Button onClick={() => void navigate({ page: 'projects' })}>打开项目库</Button>
    </main>}
  </div>;
}
