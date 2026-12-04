import { describe, expect, it } from 'vitest';
import { applyEdit, applyEdits, createHistory, execute, executeBatch, redo, undo } from './commands';
import { createProject, parseProject } from './project';
import { createWorkingDoc } from './working-doc';
import { resolveStyle } from './styles';
import type { DesignDoc, EditCommand, StylePatch } from './types';
import { COMPONENTS } from '../gallery/registry';
import { fixtureD } from '../layouts/fixtures';
import { generateCandidates } from '../layouts/generate';

function blank() {
  const project = createProject('M05');
  const button = COMPONENTS.find(value => value.id === 'Button')!;
  project.cart = [{ id: 'button-source', componentId: 'Button', variantId: 'default', props: structuredClone(button.variants[0]!.props) }];
  project.pagePlan = { pages: [{ id: 'a', title: 'A', kind: 'detail' }, { id: 'b', title: 'B', kind: 'detail' }], assignments: { a: ['button-source'], b: [] } };
  return createWorkingDoc(project, null);
}
function inserted() {
  const p = blank();
  return applyEdit(p.workingDoc!, { type: 'insert', pageId: 'a', parentId: 'root-0', index: 0, item: p.cart[0]! });
}
function roundtrip(doc: DesignDoc) {
  const p = { ...blank(), workingDoc: doc };
  expect(parseProject(JSON.parse(JSON.stringify(p)), COMPONENTS)).toEqual(p);
}

describe('M05 device removal and defaults', () => {
  it('deletes only selected fields, removes empty overrides and falls back to base', () => {
    let doc = inserted();
    doc = applyEdits(doc, [
      { type: 'set-style', nodeId: 'button-source-node', device: 'base', patch: { padding: 8, radius: 4 } },
      { type: 'set-style', nodeId: 'button-source-node', device: 'tablet', patch: { padding: 12 } },
      { type: 'set-style', nodeId: 'button-source-node', device: 'mobile', patch: { padding: 16, radius: 0 } },
    ]);
    const before = structuredClone(doc);
    const h = execute(createHistory(doc), { type: 'reset-style', nodeId: 'button-source-node', device: 'mobile', keys: ['padding'] });
    expect(h.present.nodes['button-source-node']!.overrides).toEqual({ tablet: { padding: 12 }, mobile: { radius: 0 } });
    expect(resolveStyle(h.present.nodes['button-source-node']!, 'mobile')).toEqual({ padding: 8, radius: 0 });
    expect(undo(h).present).toEqual(doc);
    const next = applyEdit(h.present, { type: 'reset-style', nodeId: 'button-source-node', device: 'mobile' });
    expect(next.nodes['button-source-node']!.overrides).toEqual({ tablet: { padding: 12 } });
    expect(resolveStyle(next.nodes['button-source-node']!, 'mobile')).toEqual({ padding: 8, radius: 4 });
    expect(doc).toEqual(before);
    roundtrip(next);
  });

  it('rejects resets that remove required dimensions without partially committing', () => {
    const doc = applyEdit(inserted(), { type: 'set-style', nodeId: 'button-source-node', device: 'mobile', patch: { widthMode: 'fixed', width: 200 } });
    expect(() => applyEdit(doc, { type: 'reset-style', nodeId: 'button-source-node', device: 'mobile', keys: ['width'] })).toThrow('fixed/free dimension');
    const free = applyEdit(doc, { type: 'set-layout', nodeId: 'root-0', mode: 'free', style: { width: 600, height: 400 } });
    expect(() => applyEdit(free, { type: 'reset-style', nodeId: 'root-0', device: 'base' })).toThrow('fixed/free dimension');
    const removed = applyEdit(doc, { type: 'reset-style', nodeId: 'button-source-node', device: 'mobile' });
    expect(removed.nodes['button-source-node']!.overrides).toEqual({});
    roundtrip(removed);
  });

  it('restores renderer defaults across all devices without changing content or free-container dimensions', () => {
    const doc = applyEdits(inserted(), [
      { type: 'set-layout', nodeId: 'root-0', mode: 'free', style: { widthMode: 'fixed', width: 960, heightMode: 'fixed', height: 600, background: { kind: 'hex', value: '#123456' } } },
      { type: 'set-style', nodeId: 'button-source-node', device: 'base', patch: { fontSize: 24, padding: 12, position: 'free', x: 90, y: 100 } },
      { type: 'set-style', nodeId: 'button-source-node', device: 'mobile', patch: { widthMode: 'fixed', width: 200 } },
    ]);
    const reset = applyEdits(doc, [{ type: 'reset-node-style', nodeId: 'button-source-node' }, { type: 'reset-node-style', nodeId: 'root-0' }]);
    expect(reset.nodes['button-source-node']).toEqual({ ...doc.nodes['button-source-node'], style: {}, overrides: {} });
    expect(reset.nodes['root-0']).toEqual({ ...doc.nodes['root-0'], style: { width: 960, height: 600 }, overrides: {} });
    expect(reset.sourceCart).toEqual(doc.sourceCart);
    roundtrip(reset);
  });
});

describe('M05 layout and preset commands', () => {
  it('switches all four modes retaining tree, geometry and device overrides, clearing obsolete mode props', () => {
    let doc = inserted();
    doc.nodes['root-0']!.componentId = 'layout.row';
    doc.nodes['root-0']!.props = { mainRatio: 2, mainIndex: 0 };
    const children = structuredClone(doc.nodes['root-0']!.children);
    for (const mode of ['grid', 'free', 'row', 'column'] as const) {
      doc = applyEdit(doc, { type: 'set-layout', nodeId: 'root-0', mode, style: { width: 960, height: 600 } });
      const node = doc.nodes['root-0']!;
      expect(node.componentId).toBe(`layout.${mode}`);
      expect(node.children).toEqual(children);
      expect(node.props).toEqual(mode === 'grid' ? { columns: 2 } : {});
      expect(node.style).toEqual({ widthMode: 'fill', gap: 24, padding: 24, width: 960, height: 600 });
      expect(node.overrides).toEqual({ mobile: { padding: 16 } });
      roundtrip(doc);
    }
    const three = applyEdit(doc, { type: 'set-layout', nodeId: 'root-0', mode: 'grid', columns: 3 });
    expect(three.nodes['root-0']!.props).toEqual({ columns: 3 });
  });

  it('inserts empty nested containers with unique ids and no cart sources', () => {
    let doc = inserted();
    const before = structuredClone(doc);
    for (const [index, mode] of (['row', 'column', 'grid', 'free'] as const).entries()) {
      doc = applyEdit(doc, { type: 'insert-container', pageId: 'a', parentId: 'root-0', index, mode, style: mode === 'free' ? { width: 640, height: 400 } : {} });
      const id = doc.nodes['root-0']!.children[index]!;
      expect(doc.nodes[id]).toEqual({ id, componentId: `layout.${mode}`, sourceCartId: null, props: mode === 'grid' ? { columns: 2 } : {}, children: [], style: mode === 'free' ? { width: 640, height: 400 } : {}, overrides: {} });
    }
    expect(new Set(doc.nodes['root-0']!.children).size).toBe(5);
    expect(doc.sourceCart).toEqual(before.sourceCart);
    roundtrip(doc);
  });

  it('rejects invalid layout edits at the command boundary', () => {
    const doc = inserted();
    const commands: EditCommand[] = [
      { type: 'set-layout', nodeId: 'button-source-node', mode: 'row' },
      { type: 'set-layout', nodeId: 'root-0', mode: 'free' },
      { type: 'set-layout', nodeId: 'root-0', mode: 'grid', columns: 0 },
      { type: 'set-layout', nodeId: 'root-0', mode: 'grid', columns: 2.5 },
      { type: 'set-layout', nodeId: 'root-0', mode: 'free', style: { width: 0, height: 400 } },
      { type: 'insert-container', pageId: 'b', parentId: 'root-0', index: 0, mode: 'row' },
      { type: 'insert-container', pageId: 'a', parentId: 'button-source-node', index: 0, mode: 'row' },
      { type: 'insert-container', pageId: 'a', parentId: 'root-0', index: 99, mode: 'row' },
      { type: 'insert-container', pageId: 'a', parentId: 'root-0', index: 0, mode: 'free' },
      { type: 'insert-container', pageId: 'a', parentId: 'root-0', index: 0, mode: 'grid', columns: 5 },
    ];
    const before = structuredClone(doc);
    for (const command of commands) expect(() => applyEdit(doc, command)).toThrow(/^command\./);
    expect(doc).toEqual(before);
  });

  it('changes each preset in history without losing business content, tree or numeric overrides', () => {
    const doc = applyEdit(inserted(), { type: 'set-style', nodeId: 'button-source-node', device: 'mobile', patch: { width: 245, fontSize: 18, color: { kind: 'hex', value: '#abcdef' } } });
    for (const presetId of ['developer-editorial', 'enterprise-data', 'minimal-saas'] as const) {
      const history = execute(createHistory(doc), { type: 'set-preset', presetId });
      expect(history.present).toEqual({ ...doc, presetId, revision: doc.revision + 1 });
      expect(undo(history).present).toEqual(doc);
      expect(redo(undo(history)).present).toEqual(history.present);
      roundtrip(history.present);
    }
  });
});

describe('M05 compound gestures and full document recovery', () => {
  it('commits a completed cross-page move and resize as one revision, preserving full node semantics', () => {
    const geometry: StylePatch = { position: 'free', x: 700, y: 80, widthMode: 'fixed', width: 240, heightMode: 'fixed', height: 80 };
    const doc = applyEdits(inserted(), [
      { type: 'set-layout', nodeId: 'root-1', mode: 'free', style: { width: 960, height: 600 } },
      { type: 'set-style', nodeId: 'button-source-node', device: 'base', patch: geometry },
      { type: 'set-props', nodeId: 'button-source-node', patch: { label: '团队成员', disabled: true } },
    ]);
    const before = structuredClone(doc);
    const history = executeBatch(createHistory(doc), [
      { type: 'move', nodeId: 'button-source-node', parentId: 'root-1', index: 0 },
      { type: 'set-style', nodeId: 'button-source-node', device: 'mobile', patch: { x: 16, y: 24, width: 200 } },
    ]);
    expect(history.past).toEqual([doc]);
    expect(history.present.revision).toBe(doc.revision + 1);
    expect(history.present.nodes['root-0']!.children).toEqual([]);
    expect(history.present.nodes['root-1']!.children).toEqual(['button-source-node']);
    expect(history.present.nodes['button-source-node']).toEqual({ ...doc.nodes['button-source-node'], overrides: { mobile: { x: 16, y: 24, width: 200 } } });
    expect(resolveStyle(history.present.nodes['button-source-node']!, 'desktop')).toEqual(geometry);
    expect(resolveStyle(history.present.nodes['button-source-node']!, 'mobile')).toEqual({ ...geometry, x: 16, y: 24, width: 200 });
    expect(undo(history).present).toEqual(doc);
    expect(redo(undo(history)).present).toEqual(history.present);
    expect(doc).toEqual(before);
    roundtrip(history.present);
  });

  it('supports layer order, subtree copy/move/delete across pages without changing source snapshots', () => {
    let doc = applyEdit(inserted(), { type: 'duplicate', nodeId: 'button-source-node' });
    doc = applyEdit(doc, { type: 'set-style', nodeId: 'button-source-node-copy', device: 'tablet', patch: { x: 44, width: 180 } });
    doc = applyEdit(doc, { type: 'move', nodeId: 'button-source-node', parentId: 'root-0', index: 1 });
    expect(doc.nodes['root-0']!.children).toEqual(['button-source-node-copy', 'button-source-node']);
    doc = applyEdit(doc, { type: 'insert-container', pageId: 'a', parentId: 'root-0', index: 0, mode: 'column' });
    const container = doc.nodes['root-0']!.children[0]!;
    doc = applyEdit(doc, { type: 'move', nodeId: 'button-source-node-copy', parentId: container, index: 0 });
    doc = applyEdit(doc, { type: 'duplicate', nodeId: container });
    const copied = `${container}-copy`;
    const originalNode = structuredClone(doc.nodes[doc.nodes[copied]!.children[0]!]!);
    doc = applyEdit(doc, { type: 'move', nodeId: copied, parentId: 'root-1', index: 0 });
    expect(doc.nodes[doc.nodes[copied]!.children[0]!]!).toEqual(originalNode);
    expect(originalNode.overrides).toEqual({ tablet: { x: 44, width: 180 } });
    roundtrip(doc);
    const removed = applyEdit(doc, { type: 'remove', nodeId: copied });
    expect(removed.nodes[copied]).toBeUndefined();
    expect(removed.nodes[originalNode.id]).toBeUndefined();
    expect(removed.sourceCart).toEqual(blank().cart);
    roundtrip(removed);
  });

  it('keeps failed atomic gestures out of history and treats empty gestures as no operation', () => {
    const history = createHistory(inserted());
    const before = structuredClone(history);
    expect(() => executeBatch(history, [
      { type: 'set-props', nodeId: 'button-source-node', patch: { label: 'should not commit' } },
      { type: 'move', nodeId: 'root-0', parentId: 'root-1', index: 0 },
    ])).toThrow('page root');
    expect(history).toEqual(before);
    expect(executeBatch(history, [])).toBe(history);
    expect(applyEdits(history.present, [])).toBe(history.present);
  });

  it('caps batch history at 100, invalidates redo, and preserves the old single-command entry point', () => {
    let history = createHistory(inserted());
    for (let i = 0; i < 105; i++) history = executeBatch(history, [
      { type: 'set-props', nodeId: 'button-source-node', patch: { label: String(i) } },
      { type: 'set-style', nodeId: 'button-source-node', device: 'base', patch: { x: i } },
    ]);
    expect(history.past).toHaveLength(100);
    expect(history.present.revision).toBe(106);
    expect(history.past[0]!.revision).toBe(6);
    const branched = execute(undo(history), { type: 'set-props', nodeId: 'button-source-node', patch: { label: 'branch' } });
    expect(branched.future).toEqual([]);
    expect(branched.present.nodes['button-source-node']!.props).toEqual({ label: 'branch', disabled: false });
  });

  it('edits a real chosen candidate without modifying any candidate or provenance, then JSON recovers all fields', () => {
    const p = fixtureD();
    p.candidates = generateCandidates(p, 7);
    const selected = createWorkingDoc(p, p.candidates[0]!.id);
    const before = structuredClone(selected);
    const nodeId = Object.values(selected.workingDoc!.nodes).find(node => node.sourceCartId !== null)!.id;
    const history = executeBatch(createHistory(selected.workingDoc!), [
      { type: 'set-style', nodeId, device: 'base', patch: { position: 'free', x: 80, y: 40, width: 320, height: 120 } },
      { type: 'set-style', nodeId, device: 'mobile', patch: { x: 8, width: 280, fontSize: 18 } },
      { type: 'set-preset', presetId: 'developer-editorial' },
      { type: 'duplicate', nodeId },
    ]);
    const edited = { ...selected, workingDoc: history.present };
    expect(selected).toEqual(before);
    expect(edited.candidates).toEqual(before.candidates);
    expect(edited.workingDoc.sourceCart).toEqual(before.workingDoc!.sourceCart);
    expect(edited.sourceVariantId).toBe(before.sourceVariantId);
    expect(parseProject(JSON.parse(JSON.stringify(edited)), COMPONENTS)).toEqual(edited);
    expect(undo(history).present).toEqual(selected.workingDoc);
  });
});
