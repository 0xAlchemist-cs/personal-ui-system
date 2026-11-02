export type ProjectRoute = { page: 'cart' | 'compare' | 'edit'; projectId: string };
export type StudioRoute = ProjectRoute | { page: 'gallery' | 'projects' | 'favorites' | 'members' };
export type NavigationProblem = {
  code: 'unknown-path' | 'invalid-encoding';
  message: string;
  recovery: { page: 'gallery' };
};
export type ParsedStudioHash =
  | { status: 'ready'; route: StudioRoute }
  | { status: 'invalid'; problem: NavigationProblem };

/** URL boundary only: no project payloads, storage access or location mutation. */
export function parseStudioHash(hash: string): ParsedStudioHash {
  if (hash === '' || hash === '#' || hash === '#/gallery') return { status: 'ready', route: { page: 'gallery' } };
  if (hash === '#/projects') return { status: 'ready', route: { page: 'projects' } };
  if (hash === '#/favorites') return { status: 'ready', route: { page: 'favorites' } };
  if (hash === '#/examples/members') return { status: 'ready', route: { page: 'members' } };
  const match = /^#\/project\/([^/?#]+)\/(cart|compare|edit)$/.exec(hash);
  if (!match) return { status: 'invalid', problem: {
    code: 'unknown-path', message: '页面路径不存在，可以返回图库。', recovery: { page: 'gallery' },
  } };
  let projectId: string;
  try { projectId = decodeURIComponent(match[1]!); }
  catch { return { status: 'invalid', problem: {
    code: 'invalid-encoding', message: '项目地址编码损坏，可以返回图库后重新打开项目。', recovery: { page: 'gallery' },
  } }; }
  return { status: 'ready', route: { page: match[2] as ProjectRoute['page'], projectId } };
}

export function formatStudioHash(route: StudioRoute): string {
  if ('projectId' in route) {
    if (!route.projectId.length) throw new Error('项目 ID 不能为空。');
    let id: string;
    try { id = encodeURIComponent(route.projectId); }
    catch { throw new Error('项目 ID 无法编码为地址，请从项目库打开并备份项目。'); }
    return `#/project/${id}/${route.page}`;
  }
  return route.page === 'members' ? '#/examples/members' : `#/${route.page}`;
}
