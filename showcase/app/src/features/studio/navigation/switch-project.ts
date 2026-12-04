import type { createProjectSaver } from '../storage/autosave';
import { openProject } from '../storage/projects';
import type { ProjectSession } from '../storage/projects';
import type { ProjectRoute } from './routes';

export type ProjectSwitchResult =
  | { status: 'ready'; session: ProjectSession; route: ProjectRoute }
  | { status: 'failed'; phase: 'flush' | 'load'; message: string };

/** Call only for a different project, with completed edits already scheduled.
 * The caller keeps its current state/hash until ready; UI serializes clicks.
 * load is an explicit test boundary, not a production fallback.
 */
export async function switchProject(
  target: ProjectRoute,
  currentSaver: Pick<ReturnType<typeof createProjectSaver>, 'flush' | 'dispose'> | null,
  load: (id: string) => Promise<ProjectSession | null> = openProject,
): Promise<ProjectSwitchResult> {
  let phase: 'flush' | 'load' = 'flush';
  try {
    await currentSaver?.flush();
    phase = 'load';
    const session = await load(target.projectId);
    if (!session) return { status: 'failed', phase, message: '项目不存在，请重试或返回项目库。' };
    const route: ProjectRoute = session.requiresReconfirmation ? { ...target, page: 'cart' } : target;
    currentSaver?.dispose();
    return { status: 'ready', session, route };
  } catch (error) {
    return { status: 'failed', phase, message: error instanceof Error ? error.message : String(error) };
  }
}
