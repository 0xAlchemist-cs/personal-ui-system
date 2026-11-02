import type { StudioProject } from '../document/types';
import { saveProject, serializeProject } from './projects';
import type { StorageMetadata } from './projects';

export type SaveState =
  | { status: 'unsaved'; reason: 'pending' | 'error'; error: string | null }
  | { status: 'saving' }
  | { status: 'saved'; savedAt: string };

/** One controller per open project; schedule only completed edits, never pointermove. */
export function createProjectSaver(onState: (state: SaveState) => void = () => {},
  write: typeof saveProject = saveProject) {
  let state: SaveState = { status: 'unsaved', reason: 'pending', error: null };
  let latest: { project: StudioProject; metadata?: StorageMetadata } | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let version = 0;
  let pending = false;
  let inFlight: Promise<void> = Promise.resolve();
  const publish = (next: SaveState) => { state = next; onState(next); };
  const flush = (): Promise<void> => {
    clearTimeout(timer);
    if (!pending || !latest) return inFlight;
    pending = false;
    const snapshot = latest; const savingVersion = version;
    publish({ status: 'saving' });
    // Also orders injected writers; actual saveProject orders across all controllers.
    inFlight = inFlight.catch(() => {}).then(() => write(snapshot.project, snapshot.metadata)).then(() => {
      if (version === savingVersion) publish({ status: 'saved', savedAt: new Date().toISOString() });
    }, error => {
      if (version === savingVersion) publish({ status: 'unsaved', reason: 'error', error: error instanceof Error ? error.message : String(error) });
      throw error;
    });
    return inFlight;
  };
  return {
    schedule(project: StudioProject, metadata?: StorageMetadata) {
      latest = structuredClone({ project, metadata }); version++; pending = true;
      clearTimeout(timer); publish({ status: 'unsaved', reason: 'pending', error: null });
      timer = setTimeout(() => { void flush().catch(() => {}); }, 800);
    },
    flush,
    retry() { if (latest) pending = true; return flush(); },
    getState: () => state,
    getProject: () => latest ? structuredClone(latest.project) : null,
    getJson: () => latest ? serializeProject(latest.project) : null,
    // UI must warn/flush before closing. Disposing does not claim a successful save.
    dispose() { clearTimeout(timer); },
  };
}
