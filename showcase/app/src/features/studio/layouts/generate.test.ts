import { describe, expect, it } from 'vitest';
import { groupingInput, confirmPlan } from '../cart/transitions';
import { createWorkingDoc } from '../document/working-doc';
import { parseProject } from '../document/project';
import type { DesignDoc, StudioProject } from '../document/types';
import { COMPONENTS, getDefinition } from '../gallery/registry';
import { acceptCandidateBatch, candidateCountMessage, generateCandidates } from './generate';
import { fixtureA, fixtureB, fixtureC, fixtureD } from './fixtures';
import { decisionDistance, enumerateLayouts, MAX_COMBINATIONS } from './rules';
import { structuralSignature } from './signature';

const leaves = (doc: DesignDoc, root: string): string[] => {
  const node = doc.nodes[root]!;
  return node.sourceCartId === null ? node.children.flatMap(id => leaves(doc, id)) : [node.sourceCartId];
};

describe('M04 structure and completeness', () => {
  for (const [name, make] of [['A', fixtureA], ['B', fixtureB]] as const) {
    it(`${name}: produces three reproducible structures with two applicable differences per pair`, () => {
      const project = make();
      const before = structuredClone(project);
      const batch = generateCandidates(project, 41);
      expect(batch).toHaveLength(3);
      expect(new Set(batch.map(candidate => candidate.signature)).size).toBe(3);
      expect(generateCandidates(project, 41)).toEqual(batch);
      expect(project).toEqual(before);
      const assemblies = enumerateLayouts(project);
      for (const [index, candidate] of batch.entries()) {
        expect(candidate.inputKey).toBe(groupingInput(project));
        expect(candidate.explanation.length).toBeGreaterThanOrEqual(2);
        for (const page of candidate.doc.pages) expect(leaves(candidate.doc, page.rootNodeId).sort()).toEqual([...project.pagePlan.assignments[page.id]!].sort());
        expect(candidate.doc.sourceCart).toEqual(project.cart);
        const assembly = assemblies.find(item => structuralSignature(item.doc) === candidate.signature)!;
        for (const other of batch.slice(index + 1)) expect(decisionDistance(assembly, assemblies.find(item => structuralSignature(item.doc) === other.signature)!)).toBeGreaterThanOrEqual(2);
      }
      expect(parseProject({ ...project, candidates: batch }, COMPONENTS).candidates).toEqual(batch);
    });
  }

  it('C: one button honestly returns one structure, then exhaustion', () => {
    const project = fixtureC();
    const batch = generateCandidates(project, 0);
    expect(batch).toHaveLength(1);
    expect(Object.values(batch[0]!.doc.nodes).filter(node => node.sourceCartId !== null).map(node => node.componentId)).toEqual(['Button']);
    expect(candidateCountMessage(batch)).toContain('1 套');
    const accepted = acceptCandidateBatch(project, batch);
    expect(generateCandidates(accepted, 1)).toEqual([]);
    expect(candidateCountMessage([])).toContain('已有候选和工作稿保留');
    expect(acceptCandidateBatch(accepted, [])).toBe(accepted);
  });

  it('preserves every page, reused header sources, and non-layout props', () => {
    const project = fixtureD();
    for (const candidate of generateCandidates(project, 7)) {
      expect(candidate.doc.pages.map(page => ({ id: page.id, title: page.title, kind: page.kind }))).toEqual(project.pagePlan.pages);
      for (const page of candidate.doc.pages) expect(leaves(candidate.doc, page.rootNodeId).sort()).toEqual([...project.pagePlan.assignments[page.id]!].sort());
      const shared = Object.values(candidate.doc.nodes).filter(node => node.sourceCartId === 'item-5');
      expect(shared).toHaveLength(2);
      expect(shared[0]!.id).not.toBe(shared[1]!.id);
      for (const node of Object.values(candidate.doc.nodes).filter(node => node.sourceCartId !== null)) {
        const source = project.cart.find(item => item.id === node.sourceCartId)!;
        for (const key of Object.keys(source.props).filter(key => !getDefinition(node.componentId)!.layoutFields.includes(key))) expect(node.props[key]).toEqual(source.props[key]);
      }
      expect(parseProject({ ...project, candidates: [candidate] }, COMPONENTS).candidates[0]).toEqual(candidate);
    }
  });

  it('caps enumeration at 256; reading and ratio decisions use real model fields', () => {
    const project = fixtureD();
    project.pagePlan.pages.find(page => page.id === 'content')!.kind = 'article';
    project.cart.push({ id: 'author', componentId: 'AuthorProfile', variantId: 'default', props: structuredClone(getDefinition('AuthorProfile')!.variants[0]!.props) });
    project.pagePlan.assignments.content!.push('author');
    project.cart.push({ id: 'features', componentId: 'FeatureGrid', variantId: 'default', props: structuredClone(getDefinition('FeatureGrid')!.variants[0]!.props) });
    project.pagePlan.assignments.website!.push('features');
    const pool = enumerateLayouts(project);
    expect(pool.length).toBe(MAX_COMBINATIONS);
    const widths = new Set(pool.map(item => item.doc.nodes[item.doc.pages.find(page => page.id === 'content')!.rootNodeId]!.overrides.desktop!.width));
    expect(widths).toEqual(new Set([720, 960]));
    const rows = pool.flatMap(item => Object.values(item.doc.nodes)).filter(node => node.props.mainRatio !== undefined);
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      expect(row.children).toHaveLength(2);
      expect([2, 3]).toContain(row.props.mainRatio);
      expect([0, 1]).toContain(row.props.mainIndex);
    }
    for (const candidate of generateCandidates(project, 8)) expect(parseProject({ ...project, candidates: [candidate] }, COMPONENTS).candidates).toEqual([candidate]);
  });

  it('keeps filters adjacent to results/pagination and uses a real tools sidebar', () => {
    const project = fixtureB();
    project.cart.push({ id: 'between', componentId: 'Hero', variantId: 'default', props: structuredClone(getDefinition('Hero')!.variants[0]!.props) });
    project.pagePlan.assignments['page-1']!.push('between');
    for (const assembly of enumerateLayouts(project)) {
      const doc = assembly.doc;
      const table = Object.values(doc.nodes).find(node => node.componentId === 'DataTable')!;
      const pagination = Object.values(doc.nodes).find(node => node.componentId === 'PaginationBar')!;
      const filter = Object.values(doc.nodes).find(node => node.componentId === 'SearchFilters')!;
      const resultParent = Object.values(doc.nodes).find(node => node.children.includes(table.id))!;
      expect(resultParent.children.indexOf(pagination.id)).toBe(resultParent.children.indexOf(table.id) + 1);
      if (assembly.decisions['page-1:regions'] === 'single') expect(resultParent.children.indexOf(filter.id)).toBe(resultParent.children.indexOf(table.id) - 1);
      else {
        const filterParent = Object.values(doc.nodes).find(node => node.children.includes(filter.id))!;
        expect(Object.values(doc.nodes).some(node => node.componentId === 'layout.row' && node.children.includes(filterParent.id) && node.children.includes(resultParent.id))).toBe(true);
      }
    }
  });

  it('keeps a filter without results and a standalone overview instead of losing them', () => {
    for (const componentId of ['SearchFilters', 'StatsOverview']) {
      const project = fixtureC();
      project.cart[0] = { id: 'item-0', componentId, variantId: 'default', props: structuredClone(getDefinition(componentId)!.variants[0]!.props) };
      const candidate = generateCandidates(project, 2)[0]!;
      expect(leaves(candidate.doc, candidate.doc.pages[0]!.rootNodeId)).toEqual(['item-0']);
    }
  });

  it('offers two actual structures for a single variable decision without fabricating a third', () => {
    const project = fixtureC();
    project.cart[0] = { id: 'item-0', componentId: 'Hero', variantId: 'default', props: structuredClone(getDefinition('Hero')!.variants[0]!.props) };
    const batch = generateCandidates(project, 3);
    expect(batch).toHaveLength(2);
    expect(new Set(batch.map(candidate => candidate.signature)).size).toBe(2);
    const next = generateCandidates(acceptCandidateBatch(project, batch), 4);
    expect(next).toHaveLength(1);
    expect(batch.some(candidate => candidate.signature === next[0]!.signature)).toBe(false);
  });
});

describe('M04 input boundary, alternatives and history', () => {
  it('normalizes object key and collection order but preserves page and JSON array order', () => {
    const original = fixtureA();
    const changed = structuredClone(original);
    changed.cart.reverse();
    changed.cart = changed.cart.map(item => ({ ...item, props: Object.fromEntries(Object.entries(item.props).reverse()) }));
    changed.pagePlan.assignments['page-1']!.reverse();
    expect(groupingInput(changed)).toBe(groupingInput(original));
    expect(generateCandidates(changed, 9)).toEqual(generateCandidates(original, 9));
    changed.cart[0]!.props.title = '新名称';
    expect(groupingInput(changed)).not.toBe(groupingInput(original));
    const many = fixtureD();
    const reversed = structuredClone(many); reversed.pagePlan.pages.reverse();
    expect(groupingInput(reversed)).not.toBe(groupingInput(many));
    many.cart[0]!.props.example = [1, 2]; reversed.pagePlan = structuredClone(many.pagePlan); reversed.cart = structuredClone(many.cart); reversed.cart[0]!.props.example = [2, 1];
    expect(groupingInput(reversed)).not.toBe(groupingInput(many));
  });

  it('refuses empty, unconfirmed and unassigned input and invalid seeds', () => {
    const project = fixtureA();
    expect(() => generateCandidates({ ...project, planConfirmed: false }, 0)).toThrow('确认');
    expect(() => generateCandidates({ ...project, cart: [] }, 0)).toThrow('购物车为空');
    expect(() => generateCandidates({ ...project, pagePlan: { ...project.pagePlan, assignments: {} } }, 0)).toThrow('待分配');
    expect(() => generateCandidates(project, 0.5)).toThrow('安全整数');
  });

  it('consumes real M03 alternatives, never renders two primary navigations, and requests reconfirmation when metadata is missing', () => {
    const project = fixtureA();
    project.cart.push({ id: 'alternative', componentId: 'SidebarNavigation', variantId: 'default', props: structuredClone(getDefinition('SidebarNavigation')!.variants[0]!.props) });
    project.pagePlan.assignments['page-1']!.push('alternative');
    const alternatives = { 'page-1': ['alternative'] };
    const confirmed = confirmPlan(project, alternatives);
    expect(() => generateCandidates(confirmed, 1)).toThrow('重新确认');
    const batch = generateCandidates(confirmed, 1, { alternatives });
    expect(batch).toHaveLength(3);
    for (const candidate of batch) {
      expect(candidate.inputKey).toBe(groupingInput(confirmed, alternatives));
      expect(candidate.inputKey).not.toBe(groupingInput(confirmed));
      expect(Object.values(candidate.doc.nodes).filter(node => ['SiteHeader', 'SidebarNavigation'].includes(node.componentId))).toHaveLength(1);
      expect(candidate.doc.sourceCart).toHaveLength(6);
      expect(candidate.explanation.join(' ')).toContain('未启用的备选导航');
    }
    expect(() => generateCandidates(confirmed, 1, { alternatives: { 'page-1': ['item-0', 'alternative'] } })).toThrow('保留一个启用');
    expect(() => generateCandidates(confirmed, 1, { alternatives: { 'page-1': ['item-1'] } })).toThrow('归属已变化');
    expect(groupingInput(confirmed, { 'page-1': ['alternative', 'alternative'] })).toBe(groupingInput(confirmed, alternatives));
  });

  it('filters accepted history by input key, terminates, and preserves old draft and candidate origins', () => {
    let project = fixtureA();
    project = acceptCandidateBatch(project, generateCandidates(project, 10));
    project = createWorkingDoc(project, project.candidates[1]!.id);
    const draft = structuredClone(project.workingDoc);
    const origin = project.sourceVariantId;
    const shown = new Set(project.candidates.map(candidate => candidate.signature));
    for (let seed = 11; seed < 100; seed++) {
      const batch = generateCandidates(project, seed);
      if (!batch.length) break;
      for (const candidate of batch) { expect(shown.has(candidate.signature)).toBe(false); shown.add(candidate.signature); }
      project = acceptCandidateBatch(project, batch);
    }
    expect(generateCandidates(project, 100)).toEqual([]);
    expect(project.workingDoc).toEqual(draft);
    expect(project.sourceVariantId).toBe(origin);
    expect(project.generationHistory).toHaveLength(1);
    expect(new Set(project.generationHistory[0]!.signatures).size).toBe(shown.size);
    const changed = structuredClone(project); changed.presetId = 'enterprise-data';
    expect(generateCandidates(changed, 10)).toHaveLength(3);
    expect(parseProject(project, COMPONENTS).workingDoc).toEqual(draft);
  });

  it('never reuses a candidate id for a different structure when repeating a seed with new history', () => {
    const first = generateCandidates(fixtureA(), 5);
    const second = generateCandidates(acceptCandidateBatch(fixtureA(), first), 5);
    expect(second.length).toBeGreaterThan(0);
    expect(second.some(candidate => first.some(old => old.id === candidate.id))).toBe(false);
    const changed = fixtureA(); changed.cart[1]!.props.title = '新项目输入';
    expect(generateCandidates(changed, 5).some(candidate => first.some(old => old.id === candidate.id))).toBe(false);
  });
});

describe('M04 signatures and minimum working document', () => {
  it('ignores all instance IDs and colors but includes layout fields, nesting, gap and device widths', () => {
    const original = generateCandidates(fixtureA(), 0)[0]!.doc;
    const renamed = structuredClone(original);
    const rename = (id: string) => `new-${id}`;
    renamed.id = 'new-doc'; renamed.presetId = 'enterprise-data';
    renamed.pages = renamed.pages.map(page => ({ ...page, id: rename(page.id), title: 'new title', rootNodeId: rename(page.rootNodeId) }));
    renamed.nodes = Object.fromEntries(Object.values(renamed.nodes).map(node => [rename(node.id), { ...node, id: rename(node.id), sourceCartId: node.sourceCartId === null ? null : rename(node.sourceCartId), children: node.children.map(rename), style: { ...node.style, color: { kind: 'hex' as const, value: '#112233' } }, overrides: { ...node.overrides, tablet: { ...node.overrides.tablet, background: { kind: 'hex' as const, value: '#abcdef' } } } }]));
    expect(structuralSignature(renamed)).toBe(structuralSignature(original));
    for (const change of [
      (doc: DesignDoc) => { Object.values(doc.nodes).find(node => node.componentId === 'Hero')!.props.composition = 'another'; },
      (doc: DesignDoc) => { doc.nodes[doc.pages[0]!.rootNodeId]!.style.gap = 48; },
      (doc: DesignDoc) => { doc.nodes[doc.pages[0]!.rootNodeId]!.overrides.desktop = { widthMode: 'fixed', width: 720 }; },
      (doc: DesignDoc) => { doc.nodes[doc.pages[0]!.rootNodeId]!.children.reverse(); },
    ]) {
      const changed = structuredClone(original); change(changed);
      expect(structuralSignature(changed)).not.toBe(structuralSignature(original));
    }
  });

  it('clones a chosen candidate deeply; free assembly preserves all pages and cart with no inserted components', () => {
    const project: StudioProject = acceptCandidateBatch(fixtureD(), generateCandidates(fixtureD(), 1));
    const before = structuredClone(project);
    const selected = createWorkingDoc(project, project.candidates[0]!.id);
    expect(selected.sourceVariantId).toBe(project.candidates[0]!.id);
    expect(selected.workingDoc).not.toBe(project.candidates[0]!.doc);
    Object.values(selected.workingDoc!.nodes)[0]!.props.title = '用户修改';
    selected.workingDoc!.sourceCart[0]!.props.title = '来源修改';
    expect(project).toEqual(before);
    const free = createWorkingDoc(project, null);
    expect(free.sourceVariantId).toBeNull();
    expect(free.cart).toEqual(project.cart);
    expect(free.pagePlan).toEqual(project.pagePlan);
    expect(free.workingDoc!.sourceCart).toEqual(project.cart);
    expect(free.workingDoc!.pages.map(page => ({ id: page.id, title: page.title, kind: page.kind }))).toEqual(project.pagePlan.pages);
    expect(Object.values(free.workingDoc!.nodes).every(node => node.sourceCartId === null && node.children.length === 0)).toBe(true);
    expect(parseProject(free, COMPONENTS).workingDoc).toEqual(free.workingDoc);
    expect(() => createWorkingDoc(project, 'missing')).toThrow('候选不存在');
  });

  it('preserves old row and Hero props while parsing ratio metadata and the third Hero composition', () => {
    expect(getDefinition('layout.row')!.validateProps({})).toEqual({});
    expect(getDefinition('layout.row')!.validateProps({ mainRatio: 2, mainIndex: 1 })).toEqual({ mainRatio: 2, mainIndex: 1 });
    expect(() => getDefinition('layout.row')!.validateProps({ mainRatio: 2 })).toThrow('together');
    expect(() => getDefinition('layout.row')!.validateProps({ mainRatio: 4, mainIndex: 0 })).toThrow();
    const hero = getDefinition('Hero')!;
    for (const composition of ['stack', 'split', 'media-text']) expect(hero.validateProps({ ...hero.variants[0]!.props, composition }).composition).toBe(composition);
    expect(hero.variants[0]!.props.composition).toBe('split');
  });
});
