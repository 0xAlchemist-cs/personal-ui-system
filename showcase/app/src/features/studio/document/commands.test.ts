import { expect, it } from 'vitest';
import { applyEdit, createHistory, execute, undo, redo } from './commands';
import { resolveStyle } from './styles';
import { parseProject } from './project';
import { definitions, document, item, node, project } from './test-fixtures';

it('edits props and mobile styles immutably without touching snapshots or other devices', () => {
  const doc = document();
  doc.nodes.button!.style = { padding: 8 };
  doc.nodes.button!.overrides.tablet = { padding: 12 };
  const before = structuredClone(doc);
  const edited = applyEdit(applyEdit(doc, { type: 'set-props', nodeId: 'button', patch: { label: 'Edited' } }), { type: 'set-style', nodeId: 'button', device: 'mobile', patch: { padding: 16 } });
  expect(doc).toEqual(before);
  expect(edited.revision).toBe(2);
  expect(edited.sourceCart).toEqual(before.sourceCart);
  expect(resolveStyle(edited.nodes.button!, 'desktop')).toEqual({ padding: 8 });
  expect(resolveStyle(edited.nodes.button!, 'tablet')).toEqual({ padding: 12 });
  expect(resolveStyle(edited.nodes.button!, 'mobile')).toEqual({ padding: 16 });
  expect(parseProject({ ...project(), workingDoc: edited }, definitions).workingDoc).toEqual(edited);
});
it('records one completed cross-parent drag and restores exact document/order on undo and redo', () => {
  const doc = document();
  const h = execute(createHistory(doc), { type: 'move', nodeId: 'button', parentId: 'right', index: 0 });
  expect(h.past).toHaveLength(1);
  expect(h.present.nodes.left!.children).toEqual([]);
  expect(h.present.nodes.right!.children).toEqual(['button']);
  expect(undo(h).present).toEqual(doc);
  expect(redo(undo(h)).present).toEqual(h.present);
});
it('uses the post-removal index for a same-parent move', () => {
  const doc = document();
  expect(applyEdit(doc, { type: 'move', nodeId: 'left', parentId: 'root', index: 1 }).nodes.root!.children).toEqual(['right', 'left']);
});
it('duplicates an entire independent subtree with fresh IDs and removes it without orphans', () => {
  const doc = document();
  const copy = applyEdit(doc, { type: 'duplicate', nodeId: 'left' });
  expect(copy.nodes.root!.children).toEqual(['left', 'left-copy', 'right']);
  expect(copy.nodes['left-copy']!.children).toEqual(['button-copy']);
  expect(copy.nodes['button-copy']!.sourceCartId).toBe('source');
  expect(new Set(Object.values(copy.nodes).map(n => n.id)).size).toBe(Object.keys(copy.nodes).length);
  copy.nodes['button-copy']!.props.label = 'Copy';
  expect(doc.nodes.button!.props.label).toBe('Save');
  const again = applyEdit(copy, { type: 'duplicate', nodeId: 'left' });
  expect(again.nodes['left-copy-2']).toBeDefined();
  const removed = applyEdit(copy, { type: 'remove', nodeId: 'left-copy' });
  expect(removed.nodes.root!.children).toEqual(['left', 'right']);
  expect(Object.keys(removed.nodes).sort()).toEqual(Object.keys(doc.nodes).sort());
  expect(parseProject({ ...project(), workingDoc: removed }, definitions).workingDoc).toEqual(removed);
});
it('inserts from an independent snapshot; semantic object order is ignored, array order is not', () => {
  const doc = document();
  const reordered = { props: { data: [1, 2], label: 'Save' }, variantId: 'default', componentId: 'button', id: 'source' };
  const inserted = applyEdit(doc, { type: 'insert', pageId: 'page', parentId: 'right', index: 0, item: reordered });
  expect(inserted.sourceCart).toHaveLength(1);
  expect(inserted.nodes.right!.children).toEqual(['source-node']);
  reordered.props.label = 'Later';
  expect(inserted.nodes['source-node']!.props.label).toBe('Save');
  expect(() => applyEdit(doc, { type: 'insert', pageId: 'page', parentId: 'right', index: 0, item: { ...item, props: { label: 'Save', data: [2, 1] } } })).toThrow('conflicting source snapshot');
  const fresh = structuredClone(item); fresh.id = 'new';
  const next = applyEdit(inserted, { type: 'insert', pageId: 'page', parentId: 'right', index: 1, item: fresh });
  fresh.props.label = 'Later';
  expect(next.sourceCart[1]!.props.label).toBe('Save');
  expect(next.nodes['new-node']!.props.label).toBe('Save');
  expect(parseProject({ ...project(), workingDoc: next }, definitions).workingDoc).toEqual(next);
});
it('rejects page-root operations, descendant cycles, leaf targets and wrong page insertions', () => {
  const doc = document();
  for (const type of ['remove', 'duplicate'] as const) expect(() => applyEdit(doc, { type, nodeId: 'root' })).toThrow('page root');
  expect(() => applyEdit(doc, { type: 'move', nodeId: 'root', parentId: 'right', index: 0 })).toThrow('page root');
  expect(() => applyEdit(doc, { type: 'move', nodeId: 'left', parentId: 'left', index: 0 })).toThrow('descendant');
  doc.nodes.nested = node('nested'); doc.nodes.left!.children.push('nested');
  expect(() => applyEdit(doc, { type: 'move', nodeId: 'left', parentId: 'nested', index: 0 })).toThrow('descendant');
  expect(() => applyEdit(doc, { type: 'move', nodeId: 'left', parentId: 'button', index: 0 })).toThrow('container');
  expect(() => applyEdit(doc, { type: 'insert', pageId: 'wrong', parentId: 'right', index: 0, item })).toThrow('pageId');
  expect(() => applyEdit(doc, { type: 'move', nodeId: 'left', parentId: 'root', index: 99 })).toThrow('index');
});
it('retains only 100 completed commands, invalidates redo and keeps history outside saved data', () => {
  let h = createHistory(document());
  for (let i = 0; i < 105; i++) h = execute(h, { type: 'set-props', nodeId: 'button', patch: { label: String(i) } });
  expect(h.past).toHaveLength(100);
  expect(h.past[0]!.revision).toBe(5);
  const undone = undo(h);
  expect(undone.future).toHaveLength(1);
  const branched = execute(undone, { type: 'set-props', nodeId: 'button', patch: { label: 'New branch' } });
  expect(branched.future).toEqual([]);
  expect(redo(branched)).toBe(branched);
  const p = project(); p.workingDoc = branched.present;
  expect(parseProject(JSON.parse(JSON.stringify(p)), definitions)).toEqual(p);
});
