import { Button, Modal } from 'antd';
import { useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { groupingInput } from '../cart/transitions';
import type { StudioProject } from '../document/types';
import { createProjectSaver } from './autosave';
import type { SaveState } from './autosave';
import type { ProjectSession, StorageMetadata } from './projects';
import { saveProject, serializeProject } from './projects';
import './storage.css';

export type ProjectSaveBoundaryProps = {
  session: ProjectSession; onChange: (project: StudioProject) => void; onLeave: () => void;
  children: (controls: { project: StudioProject; commit: (project: StudioProject, metadata?: StorageMetadata) => void }) => ReactNode;
  write?: typeof saveProject;
  /** Host navigation seam: the same single saver, exposed for flush-before-navigate flows. */
  onControls?: (controls: SaveBoundaryControls) => void;
};

/** Imperative view of the boundary's one saver; never a second saver instance. */
export type SaveBoundaryControls = {
  flush: () => Promise<void>;
  retry: () => Promise<void>;
  getJson: () => string | null;
  /** true when the flush completed and onLeave fired; false shows the leave confirmation modal. */
  leave: () => Promise<boolean>;
};

/** Keyed owner: exactly one saver per open project. Call commit only for complete edits. */
export function ProjectSaveBoundary(props: ProjectSaveBoundaryProps) {
  return <SaveSession key={props.session.project.id} {...props} />;
}

function SaveSession({ session, onChange, onLeave, children, write, onControls }: ProjectSaveBoundaryProps) {
  const [project, setProject] = useState(session.project);
  const [metadata, setMetadata] = useState(session.metadata);
  const [needsReconfirmation] = useState(() => session.requiresReconfirmation && session.project.cart.length > 0);
  const [state, setState] = useState<SaveState | null>(null);
  const [saver] = useState(() => createProjectSaver(setState, write));
  const [leaveError, setLeaveError] = useState(false);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (saver.getState().status !== 'saved' && saver.getProject()) { event.preventDefault(); event.returnValue = ''; }
    };
    window.addEventListener('beforeunload', warn);
    return () => { window.removeEventListener('beforeunload', warn); saver.dispose(); };
  }, [saver]);
  const commit = (next: StudioProject, nextMetadata = metadata ?? undefined) => {
    if (next.id !== project.id) throw new Error('请先离开当前项目，再打开新项目。');
    setProject(next); setMetadata(nextMetadata ?? null); saver.schedule(next, nextMetadata); onChange(next);
  };
  const leave = useCallback(async (): Promise<boolean> => {
    setLeaving(true);
    try { await saver.flush(); onLeave(); return true; }
    catch { setLeaveError(true); return false; }
    finally { setLeaving(false); }
  }, [saver, onLeave]);
  useEffect(() => {
    if (!onControls) return;
    onControls({ flush: () => saver.flush(), retry: () => saver.retry(), getJson: () => saver.getJson(), leave });
  }, [saver, onChange, onLeave, onControls, leave]);
  const backup = () => {
    const url = URL.createObjectURL(new Blob([saver.getJson() ?? serializeProject(project)], { type: 'application/json' }));
    const link = document.createElement('a'); link.href = url; link.download = `project-${encodeURIComponent(project.id)}.json`; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return <div className="sl-session">
    <header className="sl-session-bar"><strong>{project.title}</strong><span role="status">{state?.status === 'saved' ? `已保存到本机 · ${new Date(state.savedAt).toLocaleTimeString()}`
      : state?.status === 'saving' ? '正在保存…' : state?.status === 'unsaved' ? '未保存' : '已从本机打开'}</span>
      <Button onClick={backup}>下载项目 JSON</Button><Button loading={state?.status === 'saving'} onClick={() => void saver.retry().catch(() => {})}>立即保存 / 重试</Button>
      <Button loading={leaving} onClick={() => void leave()}>保存并返回项目库</Button></header>
    {state?.status === 'unsaved' && state.error && <p role="alert" className="sl-error">未保存：{state.error}。内存稿仍在，请重试或下载 JSON 备份。</p>}
    {needsReconfirmation && !(project.planConfirmed && metadata && metadata.confirmedInputKey === groupingInput(project, metadata.alternatives)) && <p role="alert">{session.confirmationIssue ?? '请重新确认分组。'} 备选导航需由分组界面重新确认。</p>}
    {children({ project, commit })}
    <Modal open={leaveError} title="项目尚未保存" onCancel={() => setLeaveError(false)} footer={<>
      <Button onClick={backup}>先下载 JSON 备份</Button><Button onClick={() => setLeaveError(false)}>继续编辑</Button><Button type="primary" loading={leaving} onClick={() => void leave()}>重试保存并离开</Button>
    </>}><p>保存失败，当前项目和编辑历史已保留。请下载 JSON 备份，或重试保存后返回项目库。</p></Modal>
  </div>;
}
