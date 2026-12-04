import { beforeEach, describe, expect, it, vi } from 'vitest';
import { groupingInput } from '../cart/transitions';
import { createWorkingDoc } from '../document/working-doc';
import { fixtureB } from '../layouts/fixtures';
import { generateCandidates } from '../layouts/generate';
import { duplicateProject } from './projects';
import type { ProjectRecord } from './projects';

const db = vi.hoisted(() => ({ records: new Map<string, ProjectRecord>(), added: vi.fn() }));
vi.mock(import('./database'), async importOriginal => ({
  ...await importOriginal(),
  transaction: <T>(_store: 'projects' | 'preferences', _mode: IDBTransactionMode, run: (store: IDBObjectStore, result: (value: T) => void) => void) =>
    new Promise<T>(resolve => run({
      get: (id: string) => {
        const request = { result: db.records.get(id), onsuccess: () => {} };
        queueMicrotask(() => request.onsuccess());
        return request;
      },
      add: (project: ProjectRecord) => {
        if (db.records.has(project.id)) throw new Error('duplicate id');
        db.added(project);
        db.records.set(project.id, structuredClone(project));
      },
    } as unknown as IDBObjectStore, resolve)),
}));

beforeEach(() => { db.records.clear(); db.added.mockClear(); });

function editedSource() {
  const grouped = fixtureB();
  grouped.candidates = generateCandidates(grouped, 41);
  const source = createWorkingDoc(grouped, grouped.candidates[1]!.id);
  const stats = Object.values(source.workingDoc!.nodes).find(node => node.componentId === 'StatsOverview')!;
  stats.props.title = 'B 的独立编辑';
  source.workingDoc!.revision = 1;
  const record = { ...source, storageMetadata: { alternatives: {}, confirmedInputKey: groupingInput(grouped) } };
  db.records.set(source.id, structuredClone(record));
  return record;
}

describe('copy a saved project and optionally adopt a candidate', () => {
  it('creates C as the sole working draft in one add, with B and candidates unchanged', async () => {
    const source = editedSource();
    const c = source.candidates[2]!;
    const copy = await duplicateProject(source.id, '项目 · 方案 C试用', c.id);
    expect(db.added).toHaveBeenCalledTimes(1);
    expect(copy.id).not.toBe(source.id);
    expect(copy.sourceVariantId).toBe(c.id);
    expect(copy.workingDoc).toEqual({ ...c.doc, id: `${copy.id}-working-${c.id}` });
    expect(copy.candidates).toEqual(source.candidates);
    expect(db.records.get(source.id)).toEqual(source);
    expect(db.records.get(copy.id)?.storageMetadata).toEqual(source.storageMetadata);
  });

  it('rejects stale targets without creating a copy; ordinary duplication still copies B', async () => {
    const source = editedSource();
    source.candidates[2]!.inputKey = 'stale';
    db.records.set(source.id, source);
    await expect(duplicateProject(source.id, undefined, source.candidates[2]!.id)).rejects.toThrow('方案已不可采用');
    expect(db.added).not.toHaveBeenCalled();
    const copy = await duplicateProject(source.id);
    expect(copy.workingDoc).toEqual(source.workingDoc);
    expect(copy.sourceVariantId).toBe(source.sourceVariantId);
  });
});
