import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { groupingInput } from '../cart/transitions';
import { createWorkingDoc } from '../document/working-doc';
import { fixtureB } from './fixtures';
import { generateCandidates } from './generate';
import { CandidateComparison } from './CandidateComparison';

function adoptedB() {
  const project = fixtureB();
  project.candidates = generateCandidates(project, 41);
  return createWorkingDoc(project, project.candidates[1]!.id);
}

describe('resume an adopted draft without destructive handoff', () => {
  it('makes B resume explicit, retains reset, and leaves A/C as new handoffs', () => {
    const project = adoptedB();
    const inputKey = groupingInput(project);
    const html = renderToStaticMarkup(<CandidateComparison project={project}
      event={{ project, inputKey, alternatives: {} }} currentInputKey={inputKey}
      onChange={() => {}} onEnterEditor={() => {}} />);
    expect(html.match(/继续编辑此稿/g)).toHaveLength(1);
    expect(html.match(/从原稿重新开始/g)).toHaveLength(1);
    expect(html.match(/选这套，开始编辑/g)).toHaveLength(2);
  });

  it('lets a stale existing draft resume but keeps stale candidate reset gated', () => {
    const project = adoptedB();
    const html = renderToStaticMarkup(<CandidateComparison project={project} event={null}
      currentInputKey="changed-input" onChange={() => {}} onEnterEditor={() => {}} />);
    const buttons = html.match(/<button\b[^>]*>[\s\S]*?<\/button>/g)!;
    const hasDisabled = (button: string) => /\sdisabled(?=\s|=|>)/.test(button.replace(/"[^"]*"/g, '""'));
    expect(hasDisabled(buttons.find(button => button.includes('继续编辑此稿'))!)).toBe(false);
    expect(hasDisabled(buttons.find(button => button.includes('从原稿重新开始'))!)).toBe(true);
  });

  it('preserves standalone replacement usage when no editor entry is provided', () => {
    const project = adoptedB();
    const inputKey = groupingInput(project);
    const html = renderToStaticMarkup(<CandidateComparison project={project}
      event={{ project, inputKey, alternatives: {} }} currentInputKey={inputKey} onChange={() => {}} />);
    expect(html).not.toContain('继续编辑此稿');
    expect(html.match(/选这套，开始编辑/g)).toHaveLength(3);
  });
});
