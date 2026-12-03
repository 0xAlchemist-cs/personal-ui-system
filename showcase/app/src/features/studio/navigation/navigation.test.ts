import { describe, expect, it, vi } from 'vitest';
import { createHistory, executeBatch } from '../document/commands';
import { groupingInput } from '../cart/transitions';
import { definitions, project } from '../document/test-fixtures';
import { createProjectSaver } from '../storage/autosave';
import { parseProjectRecord, serializeProject } from '../storage/projects';
import { formatStudioHash, parseStudioHash } from './routes';
import type { StudioRoute } from './routes';
import { switchProject } from './switch-project';

describe('minimal Studio hash boundary', () => {
  it.each<StudioRoute>([
    { page: 'gallery' }, { page: 'projects' }, { page: 'favorites' }, { page: 'members' },
    { page: 'cart', projectId: 'legacy-project' },
    { page: 'compare', projectId: '旧 ID /?#%+ 空格' },
    { page: 'edit', projectId: 'a%2Fb' },
  ])('round trips the canonical route %j', route => {
    expect(parseStudioHash(formatStudioHash(route))).toEqual({ status: 'ready', route });
  });
  it('encodes IDs once and preserves the explicit old members path', () => {
    expect(formatStudioHash({ page: 'edit', projectId: 'a/b %' })).toBe('#/project/a%2Fb%20%25/edit');
    expect(formatStudioHash({ page: 'members' })).toBe('#/examples/members');
    expect(parseStudioHash('#/project/old-non-uuid/cart')).toEqual({ status: 'ready', route: { page: 'cart', projectId: 'old-non-uuid' } });
  });
  it.each(['', '#'])('resolves no path to gallery without location access: %j', hash => {
    expect(parseStudioHash(hash)).toEqual({ status: 'ready', route: { page: 'gallery' } });
  });
  it.each(['#/project/%/edit', '#/project/%E0%A4%A/cart'])('reports damaged ID encoding: %s', hash => {
    expect(parseStudioHash(hash)).toMatchObject({ status: 'invalid', problem: { code: 'invalid-encoding', recovery: { page: 'gallery' } } });
  });
  it.each(['#/missing', '#/project//edit', '#/project/a/other', '#/gallery?json={}', '#/project/a/edit/extra', '#/project/a?b/cart', '/gallery'])('reports unknown paths: %s', hash => {
    expect(parseStudioHash(hash)).toMatchObject({ status: 'invalid', problem: { code: 'unknown-path', recovery: { page: 'gallery' } } });
  });
  it('gives a displayable formatter error for an empty or unencodable ID', () => {
    expect(() => formatStudioHash({ page: 'cart', projectId: '' })).toThrow('不能为空');
    expect(() => formatStudioHash({ page: 'cart', projectId: '\uD800' })).toThrow('无法编码');
  });
});

it('a consumer retains the real edited history/hash on flush/load failure, then accepts the full reconfirmation session', async () => {
  const original = project();
  const history = executeBatch(createHistory(original.workingDoc!), [
    { type: 'set-props', nodeId: 'button', patch: { label: '未保存的编辑' } },
  ]);
  const edited = { ...original, workingDoc: history.present };
  const current = parseProjectRecord(edited, definitions);
  const target = { ...project(), id: '旧 ID /target', sourceVariantId: 'previous-candidate', planConfirmed: false };
  const targetBefore = structuredClone(target);
  let selected = current;
  let hash = formatStudioHash({ page: 'edit', projectId: edited.id });
  const initialHash = hash;
  const events: string[] = [];
  let writeFails = true;
  let saved: typeof original | undefined;
  const saver = createProjectSaver(undefined, async value => {
    events.push('flush');
    if (writeFails) throw new Error('存储空间不足');
    saved = structuredClone(value);
  });
  const dispose = vi.spyOn(saver, 'dispose');
  let loadFails = true;
  let missing = false;
  const load = vi.fn(async (id: string) => {
    events.push('load');
    expect(id).toBe(target.id);
    expect(saved).toEqual(edited);
    if (loadFails) throw new Error('读取失败');
    return missing ? null : parseProjectRecord(target, definitions);
  });
  const navigate = async () => {
    const result = await switchProject({ page: 'edit', projectId: target.id }, saver, load);
    if (result.status === 'ready') {
      selected = result.session;
      hash = formatStudioHash(result.route);
    }
    return result;
  };
  saver.schedule(edited);
  try {
    expect(await navigate()).toEqual({ status: 'failed', phase: 'flush', message: '存储空间不足' });
    expect(load).not.toHaveBeenCalled();
    expect(selected).toBe(current);
    expect(hash).toBe(initialHash);
    expect(history.present).toBe(edited.workingDoc);
    expect(saver.getJson()).toBe(serializeProject(edited));
    expect(dispose).not.toHaveBeenCalled();

    writeFails = false;
    await saver.retry(); // Existing saver recovery, not a second navigation persistence layer.
    expect(await navigate()).toEqual({ status: 'failed', phase: 'load', message: '读取失败' });
    loadFails = false; missing = true;
    expect(await navigate()).toMatchObject({ status: 'failed', phase: 'load', message: '项目不存在，请重试或返回项目库。' });
    expect(selected).toBe(current);
    expect(hash).toBe(initialHash);
    expect(history.present).toBe(edited.workingDoc);
    expect(dispose).not.toHaveBeenCalled();

    missing = false;
    const result = await navigate();
    expect(result.status).toBe('ready');
    if (result.status !== 'ready') throw new Error('Expected a loaded session');
    expect(selected).toBe(result.session);
    expect(selected).toMatchObject({ project: targetBefore, requiresReconfirmation: true });
    expect(selected.confirmationIssue).toBeTruthy();
    expect(hash).toBe(formatStudioHash({ page: 'cart', projectId: target.id }));
    expect(dispose).toHaveBeenCalledTimes(1);
    expect(events).toEqual(['flush', 'flush', 'load', 'load', 'load']);
    expect(target).toEqual(targetBefore);
  } finally { saver.dispose(); }
});

it('passes an already parsed confirmed session/metadata and requested route unchanged without creating a working draft', async () => {
  const target = project();
  const storageMetadata = { alternatives: {}, confirmedInputKey: groupingInput(target) };
  const session = parseProjectRecord({ ...target, storageMetadata }, definitions);
  expect(session.requiresReconfirmation).toBe(false);
  expect(session.metadata).toEqual(storageMetadata);
  const route = { page: 'compare' as const, projectId: session.project.id };
  const result = await switchProject(route, null, async () => session);
  expect(result).toEqual({ status: 'ready', session, route });
  if (result.status === 'ready') {
    expect(result.session).toBe(session);
    expect(result.route).toBe(route);
  }
});
