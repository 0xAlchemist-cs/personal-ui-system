import { expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { M3ButtonPreview } from '../vendor/M3ButtonPreview';
import type { DesignDoc, EditCommand, Json, PageKind, PresetId, TrialCore } from '../contracts';
import { trialCore, applyTrialEdit, parseTrialDocument, resolveTrialStyle, serializeTrialDocument } from './index';

function fixture(): DesignDoc {
  return {
    id: 'trial', revision: 0, presetId: 'minimal-saas',
    sourceCart: [{ id: 'source', componentId: 'Button', variantId: 'default', props: { label: 'Save', disabled: false } }],
    pages: [{ id: 'page', title: 'Trial', kind: 'dashboard', rootNodeId: 'root' }],
    nodes: {
      root: { id: 'root', componentId: 'layout.column', sourceCartId: null, props: {}, children: ['button', 'free'], style: { gap: 16 }, overrides: {} },
      button: { id: 'button', componentId: 'Button', sourceCartId: 'source', props: { label: 'Save', disabled: false }, children: [], style: { color: { kind: 'token', name: 'color.text' } }, overrides: {} },
      free: { id: 'free', componentId: 'layout.free', sourceCartId: null, props: {}, children: [], style: { widthMode: 'fixed', width: 500, heightMode: 'fixed', height: 200 }, overrides: {} },
    },
  };
}

const invalidStringOptions: Json[] = [['small'], [['small']], [], null, false, 1, {}, 'Small', 'small ', 'unknown'];

it.each(invalidStringOptions)('rejects decoded non-string or unknown enum value %# at import', value => {
  const doc = fixture();
  // Serialize/decode so these are external JSON values, outside the DesignDoc type.
  const input = JSON.parse(JSON.stringify(doc));
  input.presetId = Array.isArray(value) && value.length ? ['minimal-saas'] : value;
  expect(() => parseTrialDocument(input)).toThrow('document.presetId');
  input.presetId = doc.presetId;
  input.pages[0].kind = Array.isArray(value) && value.length ? ['dashboard'] : value;
  expect(() => parseTrialDocument(input)).toThrow('document.pages[0].kind');
});

it.each(invalidStringOptions)('rejects LoadingIndicator size %# in source snapshots, node props and set-props', size => {
  const doc = fixture();
  doc.sourceCart[0]!.componentId = 'LoadingIndicator';
  doc.sourceCart[0]!.props = { label: 'Loading', size: 'default' };
  doc.nodes.button!.componentId = 'LoadingIndicator';
  doc.nodes.button!.props = { label: 'Loading', size: 'default' };
  const input = JSON.parse(JSON.stringify(doc));
  input.sourceCart[0].props.size = size;
  expect(() => parseTrialDocument(input)).toThrow('document.sourceCart[0].props.size');
  input.sourceCart[0].props.size = 'default';
  input.nodes.button.props.size = size;
  expect(() => parseTrialDocument(input)).toThrow('document.nodes.button.props.size');

  const parsed = parseTrialDocument(doc);
  const before = serializeTrialDocument(parsed);
  expect(() => applyTrialEdit(parsed, { type: 'set-props', nodeId: 'button', patch: { size } })).toThrow('command.set-props.patch.size');
  expect(serializeTrialDocument(parsed)).toBe(before);
});

it('preserves every allowed preset, page kind and loading size through import and edits', () => {
  const doc = fixture();
  for (const presetId of ['minimal-saas', 'developer-editorial', 'enterprise-data'] satisfies PresetId[]) {
    expect(parseTrialDocument({ ...doc, presetId }).presetId).toBe(presetId);
  }
  for (const kind of ['marketing', 'article', 'listing', 'detail', 'account', 'dashboard'] satisfies PageKind[]) {
    expect(parseTrialDocument({ ...doc, pages: [{ ...doc.pages[0]!, kind }] }).pages[0]!.kind).toBe(kind);
  }
  doc.sourceCart[0]!.componentId = 'LoadingIndicator';
  doc.nodes.button!.componentId = 'LoadingIndicator';
  for (const size of ['small', 'default', 'large']) {
    doc.sourceCart[0]!.props = { label: 'Loading', size };
    doc.nodes.button!.props = { label: 'Loading', size };
    const parsed = parseTrialDocument(JSON.parse(JSON.stringify(doc)));
    expect(parsed).toEqual(doc);
    const nextSize = size === 'large' ? 'small' : 'large';
    const edited = applyTrialEdit(parsed, { type: 'set-props', nodeId: 'button', patch: { size: nextSize } });
    expect(edited.nodes.button!.props.size).toBe(nextSize);
    expect(parsed.nodes.button!.props.size).toBe(size);
    expect(edited.revision).toBe(parsed.revision + 1);
    expect(parseTrialDocument(JSON.parse(serializeTrialDocument(edited)))).toEqual(edited);
  }
});
it('exposes the frozen port with real entry points', () => {
  const port: TrialCore = trialCore;
  expect(port).toEqual({ parseTrialDocument, serializeTrialDocument, applyTrialEdit, resolveTrialStyle });
});
it('roundtrips design content, styles, pages and source snapshots without aliasing input', () => {
  const input = fixture(); const parsed = parseTrialDocument(input);
  expect(parsed).toEqual(input); expect(parsed).not.toBe(input);
  expect(parseTrialDocument(JSON.parse(serializeTrialDocument(parsed)))).toEqual(input);
  expect(parsed.nodes.button!.props).not.toBe(input.nodes.button!.props);
});
it('edits actual props and color, increments each revision and leaves input intact', () => {
  const doc = parseTrialDocument(fixture()); const before = serializeTrialDocument(doc);
  const edited = applyTrialEdit(doc, { type: 'set-props', nodeId: 'button', patch: { label: 'Publish' } });
  const styled = applyTrialEdit(edited, { type: 'set-style', nodeId: 'button', device: 'base', patch: { background: { kind: 'hex', value: '#123456' } } });
  expect(styled.nodes.button!.props.label).toBe('Publish'); expect(styled.revision).toBe(2);
  expect(resolveTrialStyle(styled.nodes.button!, 'desktop').background).toEqual({ kind: 'hex', value: '#123456' });
  expect(serializeTrialDocument(doc)).toBe(before);
  expect(parseTrialDocument(JSON.parse(serializeTrialDocument(styled)))).toEqual(styled);
});
it('isolates mobile edits from base, desktop and tablet', () => {
  const doc = fixture();
  const edited = applyTrialEdit(doc, { type: 'set-style', nodeId: 'free', device: 'mobile', patch: { width: 343, x: 0 } });
  expect(resolveTrialStyle(edited.nodes.free!, 'mobile').width).toBe(343);
  expect(resolveTrialStyle(edited.nodes.free!, 'desktop').width).toBe(500);
  expect(resolveTrialStyle(edited.nodes.free!, 'tablet').width).toBe(500);
  expect(edited.nodes.free!.style.width).toBe(500); expect(doc.nodes.free!.overrides).toEqual({});
});
it('moves between containers and reorders using the post-removal index', () => {
  const moved = applyTrialEdit(fixture(), { type: 'move', nodeId: 'button', parentId: 'free', index: 0 });
  expect(moved.nodes.root!.children).toEqual(['free']); expect(moved.nodes.free!.children).toEqual(['button']);
  const reordered = applyTrialEdit(fixture(), { type: 'move', nodeId: 'button', parentId: 'root', index: 1 });
  expect(reordered.nodes.root!.children).toEqual(['free', 'button']);
  expect(parseTrialDocument(JSON.parse(serializeTrialDocument(moved)))).toEqual(moved);
});
it('inserts a source snapshot, recursively duplicates a subtree and removes it', () => {
  const item = { id: 'new', componentId: 'M3Button', variantId: 'default', props: { label: 'M3', disabled: false } };
  const inserted = applyTrialEdit(fixture(), { type: 'insert', pageId: 'page', parentId: 'free', index: 0, item });
  const copy = applyTrialEdit(inserted, { type: 'duplicate', nodeId: 'free' });
  expect(copy.nodes['free-copy']!.children).toEqual(['new-node-copy']);
  expect(copy.nodes['new-node-copy']!.sourceCartId).toBe('new');
  expect(copy.sourceCart).toHaveLength(2);
  expect(copy.sourceCart[1]).not.toBe(item);
  const removed = applyTrialEdit(copy, { type: 'remove', nodeId: 'free-copy' });
  expect(removed.nodes['new-node-copy']).toBeUndefined(); expect(removed.nodes['new-node']).toBeDefined();
  expect(parseTrialDocument(JSON.parse(serializeTrialDocument(removed)))).toEqual(removed);
});
it.each<EditCommand>([
  { type: 'remove', nodeId: 'root' }, { type: 'remove', nodeId: 'missing' },
  { type: 'duplicate', nodeId: 'root' },
  { type: 'move', nodeId: 'button', parentId: 'button', index: 0 },
  { type: 'move', nodeId: 'free', parentId: 'free', index: 0 },
  { type: 'move', nodeId: 'root', parentId: 'free', index: 0 },
  { type: 'move', nodeId: 'button', parentId: 'free', index: -1 },
  { type: 'set-props', nodeId: 'button', patch: { activeTab: 'runtime' } },
  { type: 'set-style', nodeId: 'button', device: 'mobile', patch: { fontSize: 9 } },
  { type: 'set-style', nodeId: 'free', device: 'mobile', patch: { width: 0 } },
])('rejects ordinary invalid command %# without modifying the document', command => {
  const doc = fixture(); const before = serializeTrialDocument(doc);
  expect(() => applyTrialEdit(doc, command)).toThrow(/command\./); expect(serializeTrialDocument(doc)).toBe(before);
});
it.each([
  ['missing child', (d: DesignDoc) => { d.nodes.root!.children.push('missing'); }, 'children'],
  ['missing source', (d: DesignDoc) => { d.nodes.button!.sourceCartId = 'missing'; }, 'sourceCartId'],
  ['duplicate parent', (d: DesignDoc) => { d.nodes.free!.children.push('button'); }, 'children'],
  ['cycle', (d: DesignDoc) => { d.nodes.free!.children.push('root'); }, 'children'],
  ['unknown component', (d: DesignDoc) => { d.nodes.button!.componentId = 'Other'; }, 'props'],
  ['runtime prop', (d: DesignDoc) => { d.nodes.button!.props.open = true; }, 'props.open'],
  ['invalid color', (d: DesignDoc) => { d.nodes.button!.style.color = { kind: 'token', name: 'font.body' }; }, 'style.color'],
  ['invalid number', (d: DesignDoc) => { d.nodes.free!.style.width = NaN; }, 'style.width'],
])('rejects import %s with field paths', (_name, change, path) => {
  const doc = fixture(); change(doc); expect(() => parseTrialDocument(doc)).toThrow(path);
});
it('renders the extracted upstream M3 drawing through the frozen real React boundary', () => {
  const html = renderToStaticMarkup(createElement(M3ButtonPreview, { label: 'Upstream save', disabled: true, style: { background: '#123456' } }));
  expect(html).toContain('<button'); expect(html).toContain('Upstream save'); expect(html).toContain('disabled');
  expect(html).toContain('data-upstream="m3e-canvas"'); expect(html).toContain('padding-left:24px'); expect(html).toContain('#123456');
  expect(html).not.toContain('unavailable');
});

it('rejects moving a container into its nested descendant', () => {
  const doc = fixture();
  doc.nodes.nested = { id: 'nested', componentId: 'layout.column', sourceCartId: null, props: {}, children: [], style: {}, overrides: {} };
  doc.nodes.free!.children.push('nested');
  expect(() => applyTrialEdit(parseTrialDocument(doc), { type: 'move', nodeId: 'free', parentId: 'nested', index: 0 })).toThrow('descendant');
});
it('validates Tabs keys and excludes runtime state at the boundary', () => {
  const doc = fixture();
  const props = { items: [{ key: 'one', label: 'One', content: 'First' }], initialActiveKey: 'one' };
  doc.sourceCart[0]!.componentId = 'Tabs'; doc.sourceCart[0]!.props = props;
  doc.nodes.button!.componentId = 'Tabs'; doc.nodes.button!.props = props;
  const parsed = parseTrialDocument(doc);
  expect(parsed.nodes.button!.props).toEqual(props);
  doc.nodes.button!.props = { ...props, initialActiveKey: ['one'] };
  expect(() => parseTrialDocument(JSON.parse(JSON.stringify(doc)))).toThrow('document.nodes.button.props.initialActiveKey');
  expect(() => applyTrialEdit(parsed, {
    type: 'set-props', nodeId: 'button', patch: { initialActiveKey: ['one'] },
  })).toThrow('command.set-props.patch.initialActiveKey');
  doc.nodes.button!.props = { ...props, initialActiveKey: 'missing' };
  expect(() => parseTrialDocument(doc)).toThrow('initialActiveKey');
  expect(() => parseTrialDocument({ ...fixture(), selection: 'button' })).toThrow('document.selection');
});
it('rejects conflicting source snapshots and wrong insertion page', () => {
  const doc = fixture(); const item = doc.sourceCart[0]!;
  expect(() => applyTrialEdit(doc, { type: 'insert', pageId: 'missing', parentId: 'root', index: 0, item })).toThrow('pageId');
  expect(() => applyTrialEdit(doc, { type: 'insert', pageId: 'page', parentId: 'root', index: 0, item: { ...item, props: { ...item.props, label: 'Different' } } })).toThrow('item.id');
});

it('reuses a source snapshot when decoded object fields have a different order', () => {
  const doc = parseTrialDocument(fixture());
  const before = serializeTrialDocument(doc);
  const item = JSON.parse('{"props":{"disabled":false,"label":"Save"},"variantId":"default","componentId":"Button","id":"source"}');
  const inserted = applyTrialEdit(doc, { type: 'insert', pageId: 'page', parentId: 'root', index: 0, item });
  expect(inserted.sourceCart).toHaveLength(1);
  expect(inserted.nodes['source-node']!.sourceCartId).toBe('source');
  expect(inserted.revision).toBe(1);
  expect(serializeTrialDocument(doc)).toBe(before);
  expect(parseTrialDocument(JSON.parse(serializeTrialDocument(inserted)))).toEqual(inserted);
});

it('compares nested Tabs snapshot values independently of object field order', () => {
  const doc = fixture();
  const props = { items: [{ key: 'one', label: 'One', content: 'First' }, { key: 'two', label: 'Two', content: 'Second' }], initialActiveKey: 'one' };
  doc.sourceCart[0] = { id: 'source', componentId: 'Tabs', variantId: 'default', props };
  doc.nodes.button = { ...doc.nodes.button!, componentId: 'Tabs', props };
  const parsed = parseTrialDocument(doc);
  const item = { ...parsed.sourceCart[0]!, props: { initialActiveKey: 'one', items: props.items.map(tab => ({ content: tab.content, label: tab.label, key: tab.key })) } };
  const inserted = applyTrialEdit(parsed, { type: 'insert', pageId: 'page', parentId: 'root', index: 0, item });
  expect(inserted.sourceCart).toHaveLength(1);
  expect(inserted.nodes['source-node']!.props).toEqual(props);
  expect(parseTrialDocument(JSON.parse(serializeTrialDocument(inserted)))).toEqual(inserted);
  const before = serializeTrialDocument(parsed);
  for (const conflicting of [
    { ...item, variantId: 'other' },
    { ...item, props: { ...item.props, items: [...item.props.items].reverse() } },
    { ...item, props: { ...item.props, items: [{ ...item.props.items[0]!, content: 'Changed' }, item.props.items[1]!] } },
  ]) {
    expect(() => applyTrialEdit(parsed, { type: 'insert', pageId: 'page', parentId: 'root', index: 0, item: conflicting })).toThrow('command.insert.item.id');
    expect(serializeTrialDocument(parsed)).toBe(before);
  }
});
