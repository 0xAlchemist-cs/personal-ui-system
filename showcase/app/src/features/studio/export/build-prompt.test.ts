import { describe, expect, it } from 'vitest';
import { applyEdits } from '../document/commands';
import { createWorkingDoc } from '../document/working-doc';
import { fixtureC } from '../layouts/fixtures';
import { generateCandidates } from '../layouts/generate';
import { buildPrompt, promptFromSnapshot } from './build-prompt';
import { interactionsFromSnapshot } from './content';
import { prepareExport } from './snapshot';
import { exportProject } from './test-fixtures';

describe('M06 frozen scope and implementation text', () => {
  it('requires actual purpose and a materialized final document', () => {
    const project = exportProject();
    expect(() => buildPrompt({ ...project, purpose: '  ' })).toThrow('project.purpose');
    expect(() => buildPrompt({ ...project, workingDoc: null })).toThrow('工作稿');
  });

  it('defaults to final and deterministically preserves all fixed sections and stack guidance', () => {
    const project = exportProject();
    const text = buildPrompt(project);
    expect(text).toBe(buildPrompt(project, 'final'));
    for (const section of ['项目目标与目标栈', '所选组件及变体', '页面与导航', '每页结构/主次', '风格与用户覆盖', '三个设备的布局差异', '真实交互/动效/状态', '数据和持久化边界', '已有组件复用', '验收条件', '参考文件清单']) expect(text).toContain(`## ${section}`);
    expect(text).toContain(project.purpose);
    expect(text).toContain('先检查目标项目，沿用既有栈');
    expect(text).toContain('不是可部署的生产网站');
    expect(text).toContain('不是 UI Brief 1.0 校验结果');
    expect(text).not.toContain('Next.js');
    project.targetStack = { framework: 'Vue', language: 'TypeScript', ui: '目标项目既有组件' };
    expect(buildPrompt(project)).toContain('框架：Vue；语言：TypeScript');
  });

  it('substitutes only the matching candidate and records every own revision', () => {
    const project = exportProject();
    project.workingDoc!.revision = 17;
    const before = structuredClone(project);
    const snapshot = prepareExport(project, 'all');
    expect(snapshot.documents).toHaveLength(3);
    snapshot.documents.forEach((entry, index) => {
      expect(entry.doc).toEqual(index === 1 ? project.workingDoc : project.candidates[index]!.doc);
      expect(entry.edited).toBe(index === 1);
    });
    expect(snapshot.documents[1]!.doc.revision).toBe(17);
    expect(project).toEqual(before);
  });

  it('keeps three originals when sourceVariantId is stale and explains separate final', () => {
    const project = exportProject();
    project.sourceVariantId = 'previous-batch';
    const snapshot = prepareExport(project, 'all');
    expect(snapshot.documents.map(entry => entry.doc)).toEqual(project.candidates.map(candidate => candidate.doc));
    expect(snapshot.notices.join()).toContain('final 单独导出');
    expect(buildPrompt(project, 'all')).toContain('当前三候选原稿');
  });

  it('rejects all for a free draft even with old candidates and for insufficient candidates', () => {
    const project = exportProject();
    project.sourceVariantId = null;
    expect(() => prepareExport(project, 'all')).toThrow('自由拼装稿');
    const small = fixtureC();
    small.purpose = '验证按钮';
    small.candidates = generateCandidates(small, 42);
    expect(() => prepareExport(small, 'all')).toThrow('需要三套');
  });

  it('rejects an empty free canvas rather than producing an empty reference', () => {
    const project = createWorkingDoc(exportProject(), null);
    expect(() => prepareExport(project)).toThrow('至少需要一个页面和一个普通组件');
  });

  it('freezes text, non-layout content, order, color and independent device overrides', () => {
    const project = exportProject();
    const hero = Object.values(project.workingDoc!.nodes).find(node => node.componentId === 'Hero')!;
    project.workingDoc = applyEdits(project.workingDoc!, [
      { type: 'set-props', nodeId: hero.id, patch: { title: '保留的编辑标题' } },
      { type: 'set-style', nodeId: hero.id, device: 'base', patch: { color: { kind: 'hex', value: '#123456' }, gap: 12 } },
      { type: 'set-style', nodeId: hero.id, device: 'mobile', patch: { widthMode: 'fixed', width: 320 } },
    ]);
    const snapshot = prepareExport(project);
    const before = promptFromSnapshot(snapshot);
    project.workingDoc.nodes[hero.id]!.props.title = '进行中的修改';
    project.workingDoc.nodes[hero.id]!.overrides.mobile!.width = 300;
    expect(promptFromSnapshot(snapshot)).toBe(before);
    expect(before).toContain('保留的编辑标题');
    expect(before).not.toContain('进行中的修改');
    expect(before).toContain('#123456');
    expect(before).toContain('320');
    expect(snapshot.requests[0]!.doc).toBe(snapshot.project.workingDoc);
    expect(Object.isFrozen(snapshot.project.workingDoc!.nodes[hero.id]!.props)).toBe(true);
    expect(() => {
      // @ts-expect-error the capture boundary is deeply readonly, and frozen at runtime too
      snapshot.project.workingDoc!.nodes[hero.id]!.props.title = 'mutate';
    }).toThrow();
  });

  it('uses real registry interaction descriptions and sourced timing, without guessed durations', () => {
    const project = exportProject();
    const text = interactionsFromSnapshot(prepareExport(project));
    expect(text).toContain('点击下一项或开始了解');
    expect(text).toContain('手动轮播第一项');
    expect(text).toContain('退出并重新挂载运行预览');
    expect(text).toContain('未声明固定时长/缓动');
    expect(text).not.toContain('300ms');
  });
});
