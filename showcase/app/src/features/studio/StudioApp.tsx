import { Button } from 'antd';
import { useCallback, useEffect, useRef, useState } from 'react';
import { MembersPage } from '../members/MembersPage';
import { StudioSelectionWorkbench } from './cart/StudioSelectionWorkbench';
import type { WorkbenchRouteView } from './cart/StudioSelectionWorkbench';
import { GalleryPage } from './gallery/GalleryPage';
import type { GallerySelection } from './gallery/ComponentDetail';
import { formatStudioHash, parseStudioHash } from './navigation/routes';
import type { ProjectRoute, StudioRoute } from './navigation/routes';
import { switchProject } from './navigation/switch-project';
import { newProject, openProject } from './storage/projects';
import type { ProjectSession } from './storage/projects';
import { ProjectLibrary } from './storage/ProjectLibrary';
import { ProjectSaveBoundary } from './storage/ProjectSaveBoundary';
import type { SaveBoundaryControls } from './storage/ProjectSaveBoundary';
import { StudioFavorites } from './StudioFavorites';
import './studio-app.css';

/**
 * M08 shell: minimal hash routing over the real studio modules. One open session at a time; the
 * boundary owns its single saver (exposed through onControls for flush-before-navigate). Route
 * changes are the only navigation source — internal workbench transitions echo back as hashes,
 * so back/forward and typed URLs behave identically. Pure page settles are derived during
 * render from the hash; async flows (open / switch / leave) hold the previous route until they
 * settle. Project switches go through switchProject (flush first, retry once on flush failure,
 * keep the old session on any failure). While a session is open it stays mounted (hidden) on
 * gallery/favorites/members so its saver keeps running instead of dropping pending edits.
 */
export function StudioApp({ parsed }: { parsed: ReturnType<typeof parseStudioHash> }) {
  const [heldRoute, setHeldRoute] = useState<StudioRoute>({ page: 'gallery' }); // last route settled by an async flow
  const [session, setSession] = useState<ProjectSession | null>(null);
  const [pendingSelection, setPendingSelection] = useState<GallerySelection | null>(null);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const target = parsed.status === 'ready' ? parsed.route : null;
  // Derived during render: pages that need no async work follow the hash immediately.
  const settledByParse: StudioRoute | null = (() => {
    if (!target) return null;
    if (target.page === 'members') return target;
    if ('projectId' in target) return session && session.project.id === target.projectId ? target : null;
    if (target.page === 'projects' && session) return null; // flush-before-leave in flight
    return target;
  })();
  const route = settledByParse ?? heldRoute;
  const routeRef = useRef(route);
  const controlsRef = useRef<SaveBoundaryControls | null>(null);
  const switchingRef = useRef(false);
  const handledRef = useRef('');
  useEffect(() => { routeRef.current = route; }, [route]);
  const navigate = useCallback((next: StudioRoute) => {
    const hash = formatStudioHash(next);
    if (window.location.hash !== hash) window.location.hash = hash;
  }, []);
  const rollbackToCurrentRoute = useCallback(() => {
    const hash = formatStudioHash(routeRef.current);
    if (window.location.hash !== hash) window.location.hash = hash;
  }, []);

  const openProjectRoute = useCallback(async (openTarget: ProjectRoute) => {
    try {
      const loaded = await openProject(openTarget.projectId);
      if (!loaded) { setError('项目不存在或已删除，已回到图库。'); navigate({ page: 'gallery' }); return; }
      setSession(loaded);
      const settled: ProjectRoute = loaded.requiresReconfirmation ? { ...openTarget, page: 'cart' } : openTarget;
      setHeldRoute(settled);
      navigate(settled); // re-confirmation pins the cart step in the URL too
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : String(failure));
      rollbackToCurrentRoute();
    } finally { setStatus(''); }
  }, [navigate, rollbackToCurrentRoute]);

  const switchProjectRoute = useCallback(async (switchTarget: ProjectRoute) => {
    if (switchingRef.current) { rollbackToCurrentRoute(); return; } // serialize navigation clicks
    switchingRef.current = true;
    try {
      const controls = controlsRef.current;
      const saver = controls ? { flush: controls.flush, dispose: () => {} } : null; // dispose stays with the keyed boundary unmount
      let result = await switchProject(switchTarget, saver);
      if (result.status === 'failed' && result.phase === 'flush' && controls) {
        await controls.retry().catch(() => {}); // flush failure: retry once before giving up
        result = await switchProject(switchTarget, saver);
      }
      if (result.status === 'ready') {
        setSession(result.session);
        setHeldRoute(result.route);
        navigate(result.route);
      } else {
        setError(`切换项目未完成：${result.message} 已保留当前项目。`);
        rollbackToCurrentRoute();
      }
    } finally {
      switchingRef.current = false;
      setStatus('');
    }
  }, [navigate, rollbackToCurrentRoute]);

  const leaveToLibrary = useCallback(async () => {
    const controls = controlsRef.current;
    if (!controls) { setSession(null); setHeldRoute({ page: 'projects' }); navigate({ page: 'projects' }); return; }
    const completed = await controls.leave(); // failure shows the boundary's own confirmation modal
    setStatus('');
    if (!completed) rollbackToCurrentRoute(); // onLeave navigates onward on success
  }, [navigate, rollbackToCurrentRoute]);

  // The hash effect only launches async flows; every pure page settle is derived above.
  useEffect(() => {
    if (!target) return;
    const key = `${formatStudioHash(target)}|${session?.project.id ?? ''}`;
    if (handledRef.current === key) return;
    if ('projectId' in target && !session) { handledRef.current = key; queueMicrotask(() => { void openProjectRoute(target); }); return; }
    if ('projectId' in target && session && session.project.id !== target.projectId) { handledRef.current = key; queueMicrotask(() => { void switchProjectRoute(target); }); return; }
    if (target.page === 'projects' && session) { handledRef.current = key; queueMicrotask(() => { void leaveToLibrary(); }); return; }
    handledRef.current = key;
  }, [target, session, openProjectRoute, switchProjectRoute, leaveToLibrary]);

  const addFromHomeGallery = async (selection: GallerySelection) => {
    setStatus('正在创建新项目…');
    try {
      const project = await newProject('我的界面选型');
      const loaded = await openProject(project.id);
      setSession(loaded ?? { project, metadata: null, requiresReconfirmation: true, confirmationIssue: null });
      setPendingSelection(selection);
      const next: ProjectRoute = { page: 'cart', projectId: project.id };
      setHeldRoute(next);
      navigate(next);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : String(failure));
    } finally { setStatus(''); }
  };

  const onBoundaryLeave = useCallback(() => {
    setSession(null);
    setHeldRoute({ page: 'projects' });
    navigate({ page: 'projects' });
  }, [navigate]);
  const onBoundaryControls = useCallback((controls: SaveBoundaryControls) => { controlsRef.current = controls; }, []);
  const onBoundaryChange = useCallback((project: ProjectSession['project']) => {
    setSession(current => (current ? { ...current, project } : current));
  }, []);
  const onRouteView = useCallback((page: WorkbenchRouteView) => {
    if (!session) return;
    navigate(page === 'gallery' ? { page: 'gallery' } : { page, projectId: session.project.id });
  }, [navigate, session]);

  const invalid = parsed.status === 'invalid';
  const members = !invalid && parsed.route.page === 'members';
  const targetPage = invalid ? null : parsed.route.page;
  const workbenchVisible = Boolean(session) && (route.page === 'gallery' || 'projectId' in route);
  const workbenchRouteView: WorkbenchRouteView | undefined = route.page === 'gallery' ? 'gallery'
    : 'projectId' in route ? route.page : undefined;
  return <div className="sa-shell">
    {!members && !invalid && <header className="sa-nav" aria-label="全局导航">
      <a className="sa-brand" href="#/gallery">UI STUDIO</a>
      <nav>
        {([['gallery', '图库'], ['projects', '我的项目'], ['favorites', '收藏'], ['members', '组件示例']] as const).map(([page, label]) =>
          <a key={page} href={page === 'members' ? '#/examples/members' : `#/${page}`} aria-current={route.page === page ? 'page' : undefined}>{label}</a>)}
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
      <Button type="primary" onClick={() => navigate(parsed.problem.recovery)}>返回图库</Button>
    </main>}
    {members && <MembersPage />}
    {!members && !invalid && !session && targetPage === 'gallery' && <GalleryPage onAdd={selection => void addFromHomeGallery(selection)} />}
    {!members && !invalid && !session && targetPage === 'projects' && <ProjectLibrary onOpen={loaded => {
      setSession(loaded);
      const next: ProjectRoute = { page: 'cart', projectId: loaded.project.id };
      setHeldRoute(next); navigate(next);
    }} />}
    {!members && !invalid && targetPage === 'favorites' && <StudioFavorites onBrowse={() => navigate({ page: 'gallery' })} />}
    {!members && !invalid && !session && targetPage !== null && 'projectId' in parsed.route && <main className="sa-page">
      <h1>正在打开项目…</h1><p role="status">若长时间未响应，请返回图库或项目库。</p>
      <Button onClick={() => navigate({ page: 'projects' })}>打开项目库</Button>
    </main>}
  </div>;
}
