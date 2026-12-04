import { confirmationIssues, groupingInput } from '../cart/transitions';
import type { NavigationAlternatives } from '../cart/transitions';
import { createProject, parseProject } from '../document/project';
import { object, text } from '../document/validation';
import { createWorkingDoc } from '../document/working-doc';
import type { ComponentDefinition, StudioProject } from '../document/types';
import { COMPONENTS } from '../gallery/registry';
import { ordered, transaction } from './database';
import { loadPreferences, setLastOpenProject } from './preferences';

export type StorageMetadata = { alternatives: NavigationAlternatives; confirmedInputKey: string | null };
export type ProjectRecord = StudioProject & { storageMetadata?: StorageMetadata };
export type ProjectSession = { project: StudioProject; metadata: StorageMetadata | null; requiresReconfirmation: boolean; confirmationIssue: string | null };

/** External IndexedDB boundary, including old schema1.0 records. Never parse again internally. */
export function parseProjectRecord(input: unknown, definitions: readonly ComponentDefinition[] = COMPONENTS): ProjectSession {
  const isRecord = input !== null && typeof input === 'object' && !Array.isArray(input);
  const { storageMetadata, ...data } = isRecord ? input as Record<string, unknown> : {};
  const project = parseProject(isRecord ? data : input, definitions);
  let metadata: StorageMetadata | null = null;
  let confirmationIssue: string | null = null;
  if (storageMetadata !== undefined) {
    const value = storageMetadata as StorageMetadata;
    const validShape = value && typeof value === 'object' && !Array.isArray(value)
      && (value.confirmedInputKey === null || typeof value.confirmedInputKey === 'string')
      && value.alternatives && typeof value.alternatives === 'object' && !Array.isArray(value.alternatives)
      && Object.values(value.alternatives).every(ids => Array.isArray(ids) && ids.every(id => typeof id === 'string'));
    const validReferences = validShape && Object.entries(value.alternatives).every(([pageId, ids]) => {
      const assigned = project.pagePlan.assignments[pageId];
      const navigation = project.cart.filter(item => assigned?.includes(item.id) && ['SiteHeader', 'SidebarNavigation'].includes(item.componentId));
      return project.pagePlan.pages.some(page => page.id === pageId) && new Set(ids).size === ids.length
        && ids.every(id => navigation.some(item => item.id === id)) && (!ids.length || navigation.filter(item => !ids.includes(item.id)).length === 1);
    });
    if (!validReferences) confirmationIssue = '备选导航记录无效，请重新确认分组。';
    else if (value.confirmedInputKey !== groupingInput(project, value.alternatives)) confirmationIssue = '分组确认已过期，请重新确认。';
    else metadata = structuredClone(value);
  }
  const issues = confirmationIssues(project, metadata?.alternatives ?? {});
  const requiresReconfirmation = !project.planConfirmed || confirmationIssue !== null || issues.length > 0;
  if (requiresReconfirmation && !confirmationIssue) confirmationIssue = issues.join(' ') || '请确认页面分组。';
  return { project, metadata, requiresReconfirmation, confirmationIssue };
}

/** Snapshot at invocation, then serialize writes for this project, including rename/delete. */
export function saveProject(project: StudioProject, metadata?: StorageMetadata): Promise<void> {
  const snapshot = structuredClone(project);
  const sidecar = metadata === undefined ? undefined : structuredClone(metadata);
  return ordered(project.id, () => transaction('projects', 'readwrite', (store, result) => {
    const request = store.get(snapshot.id);
    request.onsuccess = () => {
      const previous = request.result as ProjectRecord | undefined;
      const storageMetadata = sidecar ?? previous?.storageMetadata;
      store.put({ ...snapshot, ...(storageMetadata === undefined ? {} : { storageMetadata }) }); result(undefined);
    };
  }));
}

export async function loadProjectSession(id: string): Promise<ProjectSession | null> {
  const record = await transaction<unknown>('projects', 'readonly', (store, result) => {
    const request = store.get(id); request.onsuccess = () => result(request.result);
  });
  return record === undefined ? null : parseProjectRecord(record);
}

export async function loadProject(id: string): Promise<StudioProject | null> {
  return (await loadProjectSession(id))?.project ?? null;
}

export async function listProjects(): Promise<{ id: string; title: string }[]> {
  const records = await transaction<unknown[]>('projects', 'readonly', (store, result) => {
    const request = store.getAll(); request.onsuccess = () => result(request.result);
  });
  // The library reads only the index fields. The editor validates the full
  // document on open, so a draft from a newer build cannot hide other drafts.
  return records.map(record => {
    object(record, 'project');
    const { id, title } = record;
    text(id, 'project.id', true);
    text(title, 'project.title');
    return { id, title };
  });
}

export async function newProject(title: string): Promise<StudioProject> {
  const project = createProject(title);
  await insertProject(project); return project;
}

// add(), not put(): creating/copying/importing must never replace an existing ID.
function insertProject(project: StudioProject, metadata?: StorageMetadata): Promise<void> {
  return ordered(project.id, () => transaction('projects', 'readwrite', (store, result) => {
    store.add({ ...project, ...(metadata ? { storageMetadata: metadata } : {}) }); result(undefined);
  }));
}

export function renameProject(id: string, title: string): Promise<void> {
  return ordered(id, async () => {
    const record = await transaction<ProjectRecord | undefined>('projects', 'readonly', (store, result) => {
      const request = store.get(id); request.onsuccess = () => result(request.result);
    });
    if (!record) throw new Error('项目不存在。');
    parseProjectRecord(record);
    await transaction('projects', 'readwrite', (store, result) => {
      store.put({ ...record, title }); result(undefined);
    });
  });
}

export async function duplicateProject(id: string, title?: string, adoptCandidateId?: string): Promise<StudioProject> {
  const session = await loadProjectSession(id);
  if (!session) throw new Error('项目不存在。');
  let project: StudioProject = { ...session.project, id: crypto.randomUUID(), title: title ?? `${session.project.title} 副本`,
    planConfirmed: session.project.planConfirmed && !session.requiresReconfirmation };
  if (adoptCandidateId !== undefined) {
    const inputKey = groupingInput(project, session.metadata?.alternatives ?? {});
    if (!project.planConfirmed || !project.candidates.some(candidate => candidate.id === adoptCandidateId && candidate.inputKey === inputKey)) {
      throw new Error('方案已不可采用，请确认分组并重新生成。');
    }
    project = createWorkingDoc(project, adoptCandidateId);
  }
  await insertProject(project, session.metadata ?? undefined); return project;
}

/** Call after the UI confirms deletion using the project title. */
export function deleteProject(id: string): Promise<void> {
  return ordered(id, async () => {
    await transaction('projects', 'readwrite', (store, result) => { store.delete(id); result(undefined); });
    if ((await loadPreferences()).lastOpenProject === id) await setLastOpenProject(null);
  });
}

export async function openProject(id: string): Promise<ProjectSession | null> {
  const session = await loadProjectSession(id);
  if (session) await setLastOpenProject(id);
  return session;
}

export function serializeProject(project: StudioProject): string { return JSON.stringify(project, null, 2); }

export type PreparedImport = { project: StudioProject; summary: { title: string; pageCount: number; cartCount: number; sourceVersion: string } };
/** Parse and preview only; no database write and no mutation of the current project. */
export function prepareProjectImport(json: string, definitions: readonly ComponentDefinition[] = COMPONENTS): PreparedImport {
  let input: unknown;
  try { input = JSON.parse(json); } catch { throw new Error('project: JSON 格式损坏，请保留原文件并检查。'); }
  const project = parseProject(input, definitions);
  return { project, summary: { title: project.title, pageCount: project.workingDoc?.pages.length ?? project.pagePlan.pages.length,
    cartCount: project.cart.length, sourceVersion: project.schemaVersion } };
}

/** Only call after confirmation; immutable source IDs inside the document are retained. */
export async function confirmProjectImport(prepared: PreparedImport): Promise<ProjectSession> {
  const project = structuredClone(prepared.project); project.id = crypto.randomUUID();
  await insertProject(project);
  const requiresReconfirmation = !project.planConfirmed || confirmationIssues(project).length > 0;
  return { project, metadata: null, requiresReconfirmation,
    confirmationIssue: requiresReconfirmation ? '请重新确认页面分组（文件不含备选导航确认元数据）。' : null };
}
