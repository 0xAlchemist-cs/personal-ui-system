import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createWorkingDoc } from '../document/working-doc';
import { fixtureB } from '../layouts/fixtures';
import { generateCandidates } from '../layouts/generate';
import { StudioSelectionWorkbench } from './StudioSelectionWorkbench';

function selectedProject() {
  const project = fixtureB();
  project.candidates = generateCandidates(project, 41);
  return createWorkingDoc(project, project.candidates[1]!.id);
}

describe('editor handoff identity', () => {
  it('carries the selected B identity and a single export action into editing', () => {
    const project = selectedProject();
    const before = structuredClone(project);
    const html = renderToString(<StudioSelectionWorkbench initialProject={project} routeView="edit" />);
    expect(html).toContain('方案 B的工作稿');
    expect(html).toContain('返回方案比较');
    expect(html.match(/data-testid="workbench-export"/g)).toHaveLength(1);
    expect(html).toContain('候选原稿保留不变');
    expect(project).toEqual(before);
  });

  it('does not relabel a retained working draft as a different batch’s B', () => {
    const project = selectedProject();
    project.candidates = [];
    const html = renderToString(<StudioSelectionWorkbench initialProject={project} routeView="edit" />);
    expect(html).toContain('已保留方案的工作稿');
    expect(html).not.toContain('方案 B的工作稿');
  });

  it('identifies a free assembly without pretending a candidate was adopted', () => {
    const project = createWorkingDoc(fixtureB(), null);
    const html = renderToString(<StudioSelectionWorkbench initialProject={project} routeView="edit" />);
    expect(html).toContain('自由拼装稿');
    expect(html.match(/data-testid="workbench-export"/g)).toHaveLength(1);
  });
});
