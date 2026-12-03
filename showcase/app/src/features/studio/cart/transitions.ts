import type { CartItem, Json, PagePlan, StudioProject } from '../document/types';
import type { GallerySelection } from '../gallery/ComponentDetail';
import { getDefinition } from '../gallery/registry';

export function isShared(item: CartItem): boolean {
  return getDefinition(item.componentId)!.roles.some(role => ['header', 'navigation', 'footer'].includes(role));
}
export function changePlan(project: StudioProject, pagePlan: PagePlan): StudioProject {
  return { ...project, pagePlan, planConfirmed: false };
}
export function addItem(project: StudioProject, selection: GallerySelection, copy = false): { project: StudioProject; selectedId: string; added: boolean } {
  const existing = !copy && project.cart.find(item => item.componentId === selection.componentId && item.variantId === selection.variantId);
  if (existing) return { project, selectedId: existing.id, added: false };
  const item = { ...structuredClone(selection), id: crypto.randomUUID() };
  return { project: { ...project, cart: [...project.cart, item], planConfirmed: false }, selectedId: item.id, added: true };
}
export function removeItem(project: StudioProject, id: string): StudioProject {
  return { ...project, cart: project.cart.filter(item => item.id !== id), planConfirmed: false,
    pagePlan: { ...project.pagePlan, assignments: Object.fromEntries(Object.entries(project.pagePlan.assignments).map(([page, ids]) => [page, ids.filter(value => value !== id)])) } };
}
export function clearCart(project: StudioProject): StudioProject {
  return { ...project, cart: [], pagePlan: { ...project.pagePlan, assignments: {} }, planConfirmed: false };
}
export function assignItem(project: StudioProject, itemId: string, pageId: string, checked: boolean): StudioProject {
  const item = project.cart.find(value => value.id === itemId)!;
  const assignments = Object.fromEntries(project.pagePlan.pages.map(page => [page.id,
    (project.pagePlan.assignments[page.id] ?? []).filter(id => id !== itemId || (isShared(item) && page.id !== pageId))]));
  if (checked) assignments[pageId]!.push(itemId);
  return changePlan(project, { ...project.pagePlan, assignments });
}
export function deletePage(project: StudioProject, pageId: string, destination: string | null): StudioProject {
  const items = project.pagePlan.assignments[pageId] ?? [];
  if (items.length && (!destination || destination === pageId || !project.pagePlan.pages.some(page => page.id === destination))) throw new Error('请选择移入页面，或取消删除。');
  const assignments = { ...project.pagePlan.assignments };
  delete assignments[pageId];
  if (destination) assignments[destination] = [...new Set([...(assignments[destination] ?? []), ...items])];
  return changePlan(project, { pages: project.pagePlan.pages.filter(page => page.id !== pageId), assignments });
}
export type NavigationAlternatives = Record<string, string[]>;
export function navigationConflicts(project: StudioProject, alternatives: NavigationAlternatives = {}) {
  return project.pagePlan.pages.flatMap(page => {
    const items = project.cart.filter(item => (project.pagePlan.assignments[page.id] ?? []).includes(item.id) && !(alternatives[page.id] ?? []).includes(item.id) && ['SiteHeader', 'SidebarNavigation'].includes(item.componentId));
    return items.length > 1 ? [{ page, items }] : [];
  });
}
export function confirmationIssues(project: StudioProject, alternatives: NavigationAlternatives = {}): string[] {
  const assigned = new Set(Object.values(project.pagePlan.assignments).flat());
  return [!project.cart.length && '购物车为空，请先从图库选择组件。', !project.pagePlan.pages.length && '请至少新建一个页面。',
    project.cart.some(item => !assigned.has(item.id)) && '仍有待分配组件。', navigationConflicts(project, alternatives).length > 0 && '请处理同页主导航冲突。'].filter((value): value is string => Boolean(value));
}
/** Object keys are unordered; JSON arrays retain their content order. */
export function canonicalJson(value: Json): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value !== null && typeof value === 'object') return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${canonicalJson(value[key]!)}`).join(',')}}`;
  return JSON.stringify(value);
}
/** Shared by confirmation, candidate staleness and generation history. */
export function groupingInput(project: StudioProject, alternatives: NavigationAlternatives = {}): string {
  return canonicalJson({ presetId: project.presetId,
    cart: [...project.cart].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
    pagePlan: { pages: project.pagePlan.pages, assignments: Object.fromEntries(project.pagePlan.pages.map(page => [page.id, [...(project.pagePlan.assignments[page.id] ?? [])].sort()])) },
    alternatives: Object.fromEntries(Object.entries(alternatives).filter(([, ids]) => ids.length).map(([page, ids]) => [page, [...new Set(ids)].sort()])),
  });
}
export function confirmPlan(project: StudioProject, alternatives: NavigationAlternatives = {}): StudioProject {
  const issues = confirmationIssues(project, alternatives);
  if (issues.length) throw new Error(issues.join(' '));
  return { ...project, planConfirmed: true };
}
