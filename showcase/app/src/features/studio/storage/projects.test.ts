import { afterEach, describe, expect, it, vi } from 'vitest';
import { createProject } from '../document/project';
import { getDefinition } from '../gallery/registry';
import { groupingInput } from '../cart/transitions';
import { createProjectSaver } from './autosave';
import { ordered } from './database';
import { parseProjectRecord, prepareProjectImport, serializeProject } from './projects';
import { resolveFavorites } from './preferences';

function navigationProject() {
  const project = createProject('导航恢复');
  project.cart = ['SiteHeader', 'SidebarNavigation'].map((componentId, i) => ({ id: `nav-${i}`, componentId,
    variantId: 'default', props: structuredClone(getDefinition(componentId)!.variants[0]!.props) }));
  project.pagePlan = { pages: [{ id: 'page', title: '首页', kind: 'marketing' }], assignments: { page: project.cart.map(item => item.id) } };
  project.planConfirmed = true;
  return project;
}

afterEach(() => vi.useRealTimers());

describe('M07 external boundary and compatible confirmation', () => {
  it('retains ordinary confirmed legacy project usability', () => {
    const project = navigationProject(); project.cart.pop(); project.pagePlan.assignments.page!.pop();
    expect(parseProjectRecord(project)).toMatchObject({ project, metadata: null, requiresReconfirmation: false });
  });
  it('requires confirmation for legacy dual navigation and unconfirmed projects', () => {
    expect(parseProjectRecord(navigationProject()).requiresReconfirmation).toBe(true);
    expect(parseProjectRecord(createProject('empty')).requiresReconfirmation).toBe(true);
  });
  it('restores valid alternatives without extending project schema', () => {
    const project = navigationProject(); const alternatives = { page: ['nav-1'] };
    const storageMetadata = { alternatives, confirmedInputKey: groupingInput(project, alternatives) };
    expect(parseProjectRecord({ ...project, storageMetadata })).toEqual({ project, metadata: storageMetadata, requiresReconfirmation: false, confirmationIssue: null });
  });
  it.each([
    { alternatives: { page: ['missing'] }, confirmedInputKey: 'bad' },
    { alternatives: { page: ['nav-1'] }, confirmedInputKey: 'old-input' },
    { alternatives: [], confirmedInputKey: null },
    { alternatives: { page: [4] }, confirmedInputKey: null },
    { alternatives: { page: ['nav-0', 'nav-1'] }, confirmedInputKey: null },
    { alternatives: { removed: [] }, confirmedInputKey: null },
  ])('does not activate invalid/stale metadata: %j', storageMetadata => {
    expect(parseProjectRecord({ ...navigationProject(), storageMetadata })).toMatchObject({ metadata: null, requiresReconfirmation: true });
  });
  it('stale metadata requires reconfirmation even if ordinary grouping remains valid', () => {
    const project = navigationProject(); project.cart.pop(); project.pagePlan.assignments.page!.pop();
    expect(parseProjectRecord({ ...project, storageMetadata: { alternatives: {}, confirmedInputKey: 'old' } }).requiresReconfirmation).toBe(true);
  });
  it('prepares summary and full JSON without changing the source', () => {
    const project = navigationProject(); const original = structuredClone(project);
    const prepared = prepareProjectImport(serializeProject(project));
    expect(prepared).toEqual({ project, summary: { title: project.title, pageCount: 1, cartCount: 2, sourceVersion: '1.0' } });
    expect(project).toEqual(original);
  });
  it('rejects damaged JSON, unsupported versions and unknown components without mutation', () => {
    const project = navigationProject(); const original = serializeProject(project);
    expect(() => prepareProjectImport('{broken')).toThrow('JSON');
    expect(() => prepareProjectImport(original.replace('"1.0"', '"9.0"'))).toThrow('schemaVersion');
    expect(() => prepareProjectImport(original.replace('SiteHeader', 'Unknown'))).toThrow('componentId');
    expect(serializeProject(project)).toBe(original);
  });
  it('keeps missing favorites available for deletion', () => {
    expect(resolveFavorites([{ componentId: 'missing', variantId: 'default' }], [])).toEqual([{ componentId: 'missing', variantId: 'default', available: false }]);
  });
});

describe('M07 ordered autosave', () => {
  it('debounces committed project snapshots at exactly 800ms', async () => {
    vi.useFakeTimers(); const write = vi.fn().mockResolvedValue(undefined); const saver = createProjectSaver(undefined, write);
    const project = createProject('first'); saver.schedule(project); project.title = 'mutated';
    await vi.advanceTimersByTimeAsync(799); expect(write).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1); expect(write.mock.calls[0]![0].title).toBe('first');
    expect(saver.getState()).toMatchObject({ status: 'saved', savedAt: expect.any(String) });
  });
  it('resets idle time for newer commits', async () => {
    vi.useFakeTimers(); const write = vi.fn().mockResolvedValue(undefined); const saver = createProjectSaver(undefined, write);
    saver.schedule(createProject('first')); await vi.advanceTimersByTimeAsync(600);
    saver.schedule(createProject('latest')); await vi.advanceTimersByTimeAsync(799); expect(write).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1); expect(write).toHaveBeenCalledTimes(1); expect(write.mock.calls[0]![0].title).toBe('latest');
  });
  it('old completion cannot label newer pending data saved; writes remain ordered', async () => {
    let finish!: () => void;
    const write = vi.fn().mockImplementationOnce(() => new Promise<void>(resolve => { finish = resolve; })).mockResolvedValue(undefined);
    const saver = createProjectSaver(undefined, write); const project = createProject('old');
    saver.schedule(project); const old = saver.flush(); await Promise.resolve(); await Promise.resolve();
    saver.schedule({ ...project, title: 'new' }); expect(saver.getState()).toMatchObject({ status: 'unsaved' });
    finish(); await old; expect(saver.getState()).toMatchObject({ status: 'unsaved' });
    await saver.flush(); expect(write.mock.calls.map(call => call[0].title)).toEqual(['old', 'new']);
    expect(saver.getState()).toMatchObject({ status: 'saved' }); saver.dispose();
  });
  it('failed write clears previous saved time and retains JSON for retry', async () => {
    const write = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('quota')).mockResolvedValue(undefined);
    const saver = createProjectSaver(undefined, write); const project = createProject('memory');
    saver.schedule(project); await saver.flush(); saver.schedule({ ...project, title: 'retained' });
    await expect(saver.flush()).rejects.toThrow('quota');
    expect(saver.getState()).toEqual({ status: 'unsaved', reason: 'error', error: 'quota' });
    expect(JSON.parse(saver.getJson()!).title).toBe('retained');
    await saver.retry(); expect(saver.getState()).toMatchObject({ status: 'saved' }); saver.dispose();
  });
  it('orders same-ID calls and continues after a failure', async () => {
    const events: number[] = []; let finish!: () => void;
    const first = ordered('test-order', async () => { events.push(1); await new Promise<void>(resolve => { finish = resolve; }); throw new Error('failed'); });
    const observed = first.catch(() => {});
    const second = ordered('test-order', async () => { events.push(2); });
    await Promise.resolve(); await Promise.resolve(); expect(events).toEqual([1]);
    finish(); await observed; await second; expect(events).toEqual([1, 2]);
  });
});
