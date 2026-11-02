import type { DesignDoc, StudioProject } from './types';

/** M04's two handoff paths only; editor commands remain M05's responsibility. */
export function createWorkingDoc(project: StudioProject, candidateId: string | null): StudioProject {
  let workingDoc: DesignDoc;
  if (candidateId !== null) {
    const candidate = project.candidates.find(value => value.id === candidateId);
    if (!candidate) throw new Error('候选不存在，请选择当前可用方案。');
    workingDoc = structuredClone(candidate.doc);
    workingDoc.id = `${project.id}-working-${candidateId}`;
  } else {
    if (!project.pagePlan.pages.length) throw new Error('请先创建页面分组。');
    workingDoc = { id: `${project.id}-working-free`, revision: 0, presetId: project.presetId, sourceCart: structuredClone(project.cart), pages: [], nodes: {} };
    for (const [index, page] of project.pagePlan.pages.entries()) {
      const id = `root-${index}`;
      workingDoc.pages.push({ ...page, rootNodeId: id });
      workingDoc.nodes[id] = { id, componentId: 'layout.column', sourceCartId: null, props: {}, children: [], style: { widthMode: 'fill', gap: 24, padding: 24 }, overrides: { mobile: { padding: 16 } } };
    }
  }
  return { ...project, workingDoc, sourceVariantId: candidateId };
}
