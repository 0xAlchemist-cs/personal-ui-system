import { expect, it } from 'vitest';
import { createProject, parseProject } from '../document/project';
import { COMPONENTS, getDefinition } from '../gallery/registry';
import { document as draftFixture } from '../document/test-fixtures';
import { suggestPages } from './suggest-pages';
import { addItem, assignItem, changePlan, clearCart, confirmationIssues, confirmPlan, deletePage, groupingInput, navigationConflicts, removeItem } from './transitions';

function fixture(ids: string[]) {
  let project = createProject('M03');
  for (const id of ids) project = addItem(project, { componentId: id, variantId: 'default', props: getDefinition(id)!.variants[0]!.props }).project;
  return changePlan(project, suggestPages(project.cart));
}
it('suggests four semantic groups deterministically, leaving primitive and shared roles explicit', () => {
  const project = fixture(['Hero', 'ArticleList', 'DataTable', 'LoginForm', 'Button', 'SiteHeader']);
  expect(project.pagePlan.pages.map(page => page.title)).toEqual(['官网', '内容页', '管理页', '账户页']);
  expect(Object.values(project.pagePlan.assignments).flat()).toEqual(project.cart.slice(0, 4).map(item => item.id));
  expect(suggestPages(project.cart)).toEqual(project.pagePlan);
  expect(confirmationIssues(project)).toEqual(['仍有待分配组件。']);
  expect(() => confirmPlan(project)).toThrow('待分配');
});
it('deduplicates adds without invalidating confirmation, copies fresh IDs and removes every shared assignment', () => {
  let project = fixture(['Hero', 'ArticleList', 'SiteHeader']);
  const header = project.cart[2]!;
  for (const page of project.pagePlan.pages) project = assignItem(project, header.id, page.id, true);
  project = confirmPlan(project);
  expect(addItem(project, header)).toEqual({ project, selectedId: header.id, added: false });
  const copy = addItem(project, header, true);
  expect(copy.selectedId).not.toBe(header.id);
  expect(copy.project.cart).toHaveLength(4);
  expect(copy.project.planConfirmed).toBe(false);
  expect(Object.values(removeItem(project, header.id).pagePlan.assignments).flat()).not.toContain(header.id);
  expect(clearCart(project).cart).toEqual([]);
  expect(clearCart(project).pagePlan.assignments).toEqual({});
});
it('moves main content once, relocates populated page without loss and refuses deletion without a destination', () => {
  let project = fixture(['Hero', 'ArticleList']);
  const [website, content] = project.pagePlan.pages;
  expect(() => deletePage(project, website!.id, null)).toThrow('取消');
  const original = structuredClone(project);
  project = deletePage(project, website!.id, content!.id);
  expect(project.cart).toEqual(original.cart);
  expect(project.pagePlan.assignments[content!.id]).toHaveLength(2);
  project = changePlan(project, { ...project.pagePlan, pages: [...project.pagePlan.pages, { id: 'new', title: '新页', kind: 'detail' }] });
  project = assignItem(project, project.cart[0]!.id, 'new', true);
  expect(project.pagePlan.assignments[content!.id]).not.toContain(project.cart[0]!.id);
  expect(deletePage(changePlan(project, { ...project.pagePlan, pages: [...project.pagePlan.pages, { id: 'empty', title: '空页', kind: 'detail' }] }), 'empty', null).cart).toEqual(original.cart);
});
it('detects primary navigation conflicts; keep/move or explicit session alternatives resolve them', () => {
  let project = fixture(['Hero', 'SiteHeader', 'SidebarNavigation']);
  const page = project.pagePlan.pages[0]!.id;
  for (const item of project.cart) project = assignItem(project, item.id, page, true);
  expect(navigationConflicts(project)).toHaveLength(1);
  expect(() => confirmPlan(project)).toThrow('冲突');
  const alternatives = { [page]: [project.cart[2]!.id] };
  expect(confirmationIssues(project, alternatives)).toEqual([]);
  expect(confirmPlan(project, alternatives).planConfirmed).toBe(true);
  expect(groupingInput(project, alternatives)).not.toBe(groupingInput(project));
  project = assignItem(project, project.cart[2]!.id, page, false);
  expect(navigationConflicts(project)).toEqual([]);
  expect(confirmationIssues(project)).toContain('仍有待分配组件。');
});
it('invalidates changed inputs while retaining historical candidates and working draft references', () => {
  let project = confirmPlan(fixture(['Hero']));
  const draft = draftFixture();
  project = { ...project, workingDoc: draft, candidates: [{ id: 'old', inputKey: groupingInput(project), seed: 1, signature: 'old', explanation: [], doc: draft }], sourceVariantId: 'old' };
  const next = removeItem(project, project.cart[0]!.id);
  expect(next.planConfirmed).toBe(false);
  expect(next.workingDoc).toBe(draft);
  expect(next.candidates).toBe(project.candidates);
  expect(next.candidates[0]!.inputKey).not.toBe(groupingInput(next));
  expect(next.sourceVariantId).toBe('old');
  expect(confirmationIssues(createProject('empty'))).toHaveLength(2);
});
it('round-trips shared assignments and historical snapshots, rejecting same-page duplicates and shared main content', () => {
  let project = fixture(['Hero', 'ArticleList', 'SiteHeader']);
  const header = project.cart[2]!;
  for (const page of project.pagePlan.pages) project = assignItem(project, header.id, page.id, true);
  project = confirmPlan(project);
  const historical = { id: 'historical', revision: 0, presetId: project.presetId, sourceCart: structuredClone(project.cart), pages: [], nodes: {} };
  // A valid empty historical document retains removed sources without referencing global cart.
  project = { ...project, workingDoc: historical };
  expect(parseProject(JSON.parse(JSON.stringify(project)), COMPONENTS)).toEqual(project);
  const removed = removeItem(project, header.id);
  expect(parseProject(removed, COMPONENTS).workingDoc!.sourceCart).toHaveLength(3);
  const duplicate = structuredClone(project);
  duplicate.pagePlan.assignments[project.pagePlan.pages[0]!.id]!.push(header.id);
  expect(() => parseProject(duplicate, COMPONENTS)).toThrow('more than once in page');
  const main = structuredClone(project);
  main.pagePlan.assignments[project.pagePlan.pages[1]!.id]!.push(project.cart[0]!.id);
  expect(() => parseProject(main, COMPONENTS)).toThrow('non-shared');
});
