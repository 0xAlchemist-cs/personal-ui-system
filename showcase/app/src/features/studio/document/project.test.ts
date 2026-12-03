import { expect, it } from 'vitest';
import { createProject, parseProject } from './project';
import { definitions, project } from './test-fixtures';
import type { PageKind, PresetId, StudioProject } from './types';

const invalidEnumValues = [
  { label: 'singleton array', preset: ['minimal-saas'], kind: ['dashboard'] },
  { label: 'nested array', preset: [['minimal-saas']], kind: [['dashboard']] },
  { label: 'empty array', preset: [], kind: [] },
  { label: 'multiple values', preset: ['minimal-saas', 'enterprise-data'], kind: ['dashboard', 'article'] },
  { label: 'null', preset: null, kind: null },
  { label: 'boolean', preset: true, kind: true },
  { label: 'number', preset: 42, kind: 42 },
  { label: 'object', preset: { value: 'minimal-saas' }, kind: { value: 'dashboard' } },
  { label: 'missing value', preset: undefined, kind: undefined },
  { label: 'unknown string', preset: 'unknown', kind: 'unknown' },
];
it.each(invalidEnumValues)('rejects project preset $label at the exact enum path', ({ preset }) => {
  const p = { ...project(), presetId: preset };
  expect(() => parseProject(p, definitions)).toThrow(/^project\.presetId: /);
});
it.each(invalidEnumValues)('rejects planned page kind $label at the exact enum path', ({ kind }) => {
  const p = project();
  const input = { ...p, pagePlan: { ...p.pagePlan, pages: [{ ...p.pagePlan.pages[0]!, kind }] } };
  expect(() => parseProject(input, definitions)).toThrow(/^project\.pagePlan\.pages\[0\]\.kind: /);
});
it.each<PresetId>(['minimal-saas', 'developer-editorial', 'enterprise-data'])('preserves valid project preset %s', presetId => {
  const p = { ...project(), presetId };
  expect(parseProject(JSON.parse(JSON.stringify(p)), definitions)).toEqual(p);
});
it.each<PageKind>(['marketing', 'article', 'listing', 'detail', 'account', 'dashboard'])('preserves valid planned page kind %s', kind => {
  const p = project();
  p.pagePlan.pages[0]!.kind = kind;
  expect(parseProject(JSON.parse(JSON.stringify(p)), definitions)).toEqual(p);
});

it('roundtrips the complete empty versioned project', () => {
  const p = createProject('Roundtrip');
  expect(parseProject(JSON.parse(JSON.stringify(p)), [])).toEqual(p);
  expect(p).toMatchObject({ purpose: '', targetStack: null, cart: [], candidates: [], generationHistory: [], workingDoc: null });
});
it('roundtrips populated independent snapshots, candidates, source origin and generation history', () => {
  const p = project();
  p.targetStack = { framework: 'React', language: 'TypeScript', ui: 'existing' };
  p.candidates = [{ id: 'candidate', inputKey: 'input', seed: 1, signature: 'sig', explanation: ['one column'], doc: structuredClone(p.workingDoc!) }];
  p.sourceVariantId = 'older-candidate';
  p.generationHistory = [{ inputKey: 'input', signatures: ['sig'] }];
  const parsed = parseProject(JSON.parse(JSON.stringify(p)), definitions);
  expect(parsed).toEqual(p);
  parsed.cart[0]!.props.label = 'Changed';
  expect(p.cart[0]!.props.label).toBe('Save');
  expect(parsed.workingDoc!.sourceCart[0]!.props.label).toBe('Save');
  expect(parsed.candidates[0]!.doc.nodes.button!.props.label).toBe('Save');
  p.cart = []; p.pagePlan.assignments = {};
  expect(parseProject(p, definitions).workingDoc!.sourceCart).toHaveLength(1);
});

const invalid: [string, (p: StudioProject) => void, string][] = [
  ['version', p => { (p as unknown as {schemaVersion: string}).schemaVersion = '2.0'; }, 'project.schemaVersion'],
  ['component', p => { p.workingDoc!.nodes.button!.componentId = 'missing'; }, 'project.workingDoc.nodes.button.componentId'],
  ['props', p => { p.cart[0]!.props.label = 1; }, 'project.cart[0].props'],
  ['variant', p => { p.cart[0]!.variantId = 'missing'; }, 'project.cart[0].variantId'],
  ['source variant', p => { p.workingDoc!.sourceCart[0]!.variantId = 'missing'; }, 'project.workingDoc.sourceCart[0].variantId'],
  ['local source only', p => { p.workingDoc!.sourceCart = []; }, 'project.workingDoc.nodes.button.sourceCartId'],
  ['source mismatch', p => { p.workingDoc!.nodes.button!.sourceCartId = 'other'; }, 'project.workingDoc.nodes.button.sourceCartId'],
  ['cart duplicate', p => { p.cart.push(p.cart[0]!); }, 'project.cart[1].id'],
  ['source duplicate', p => { p.workingDoc!.sourceCart.push(p.workingDoc!.sourceCart[0]!); }, 'project.workingDoc.sourceCart[1].id'],
  ['page assignment', p => { p.pagePlan.assignments.wrong = []; }, 'project.pagePlan.assignments.wrong'],
  ['assignment item', p => { p.pagePlan.assignments.page = ['missing']; }, 'project.pagePlan.assignments.page[0]'],
  ['duplicate assignment', p => { p.pagePlan.assignments.page!.push('source'); }, 'project.pagePlan.assignments.page[1]'],
  ['incomplete confirmed plan', p => { p.pagePlan.assignments = {}; }, 'project.pagePlan.assignments'],
  ['cycle', p => { p.workingDoc!.nodes.left!.children.push('root'); }, 'project.workingDoc.nodes.left.children[1]'],
  ['multiple parents', p => { p.workingDoc!.nodes.right!.children.push('button'); }, 'project.workingDoc.nodes.right.children[0]'],
  ['duplicate child', p => { p.workingDoc!.nodes.left!.children.push('button'); }, 'project.workingDoc.nodes.left.children[1]'],
  ['missing child', p => { p.workingDoc!.nodes.left!.children.push('absent'); }, 'project.workingDoc.nodes.left.children[1]'],
  ['orphan', p => { p.workingDoc!.nodes.left!.children = []; }, 'project.workingDoc.nodes.button'],
  ['node identity', p => { p.workingDoc!.nodes.button!.id = 'wrong'; }, 'project.workingDoc.nodes.button.id'],
  ['root', p => { p.workingDoc!.pages[0]!.rootNodeId = 'button'; }, 'project.workingDoc.pages[0].rootNodeId'],
  ['paint', p => { p.workingDoc!.nodes.button!.style.color = { kind: 'token', name: 'wrong' }; }, 'project.workingDoc.nodes.button.style.color'],
  ['dimension', p => { p.workingDoc!.nodes.button!.style.widthMode = 'fixed'; }, 'project.workingDoc.nodes.button.base.width'],
  ['device range', p => { p.workingDoc!.nodes.button!.overrides.mobile = { padding: 97 }; }, 'project.workingDoc.nodes.button.overrides.mobile.padding'],
];
it.each(invalid)('rejects %s at its field path', (_name, change, path) => {
  const p = project(); change(p);
  expect(() => parseProject(p, definitions)).toThrow(path);
});
it('rejects runtime values and unknown project fields rather than serializing them away', () => {
  expect(() => parseProject({ ...project(), selectedNode: 'button' }, definitions)).toThrow('project.selectedNode');
  const p = project();
  (p.cart[0]!.props as Record<string, unknown>).data = [() => null];
  expect(() => parseProject(p, definitions)).toThrow('project.cart[0].props.data[0]');
});
