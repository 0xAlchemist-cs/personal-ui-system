import type { NavigationAlternatives } from '../cart/transitions';
import type { CartItem, DesignDoc, DocNode, Json, StudioProject } from '../document/types';
import { getDefinition } from '../gallery/registry';

export const MAX_COMBINATIONS = 256;
export type LayoutAssembly = { doc: DesignDoc; decisions: Record<string, string>; explanation: string[] };
type Dimension = { key: string; values: string[] };
export const isPrimaryNavigation = (item: CartItem) => ['SiteHeader', 'SidebarNavigation'].includes(item.componentId);

/** Stable page order, explicit value order, bounded cartesian enumeration. */
export function enumerateLayouts(project: StudioProject, alternatives: NavigationAlternatives = {}): LayoutAssembly[] {
  const dimensions: Dimension[] = [];
  const pages = project.pagePlan.pages.map(page => {
    const items = project.cart.filter(item => (project.pagePlan.assignments[page.id] ?? []).includes(item.id) && !(alternatives[page.id] ?? []).includes(item.id))
      .sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    const primary = items.filter(isPrimaryNavigation);
    const footer = items.filter(item => !isPrimaryNavigation(item) && getDefinition(item.componentId)!.roles.includes('footer'));
    const body = items.filter(item => !primary.includes(item) && !footer.includes(item));
    const hasResults = body.some(item => ['DataTable', 'ArticleList'].includes(item.componentId));
    // A selected filter can be a tools sidebar, but is never fabricated or detached from its result group.
    const aside = body.filter(item => getDefinition(item.componentId)!.roles.includes('aside') || (item.componentId === 'SearchFilters' && hasResults));
    const main = body.filter(item => !aside.includes(item));
    const add = (name: string, values: string[]) => dimensions.push({ key: `${page.id}:${name}`, values });
    if (primary.length) add('navigation', ['top', 'side']);
    if (body.some(item => item.componentId === 'Hero')) add('hero', ['stack', 'split', 'media-text']);
    if (aside.length && main.length) { add('regions', ['single', 'main-aside', 'aside-main']); add('ratio', ['2', '3']); }
    if (hasResults && main.some(item => item.componentId === 'StatsOverview')) add('order', ['overview-first', 'result-first']);
    if (body.some(item => item.componentId === 'FeatureGrid')) add('columns', ['1', '2', '3']);
    if (page.kind === 'article') add('reading', ['720', '960']);
    return { page, items, primary, footer, body, aside, main };
  });
  const combinations: Record<string, string>[] = [];
  const enumerate = (index: number, values: Record<string, string>) => {
    if (combinations.length >= MAX_COMBINATIONS) return;
    const dimension = dimensions[index];
    if (!dimension) { combinations.push(values); return; }
    for (const value of dimension.values) enumerate(index + 1, { ...values, [dimension.key]: value });
  };
  enumerate(0, {});

  return combinations.map(values => {
    const doc: DesignDoc = { id: 'generated', revision: 0, presetId: project.presetId, sourceCart: structuredClone([...project.cart].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0)), pages: [], nodes: {} };
    const decisions = { ...values };
    const explanation: string[] = [];
    let nextId = 0;
    const container = (kind: string, children: string[], props: Record<string, Json> = {}): string => {
      const id = `node-${nextId++}`;
      doc.nodes[id] = { id, componentId: `layout.${kind}`, sourceCartId: null, props, children, style: { widthMode: 'fill', gap: 24 }, overrides: {} };
      return id;
    };
    for (const { page, primary, footer, body, aside, main } of pages) {
      const value = (name: string) => values[`${page.id}:${name}`];
      const leaves = new Map<string, string>();
      for (const item of [...primary, ...body, ...footer]) {
        const id = `node-${nextId++}`;
        const node: DocNode = { id, componentId: item.componentId, sourceCartId: item.id, props: structuredClone(item.props), children: [], style: { widthMode: 'fill' }, overrides: {} };
        if (item.componentId === 'Hero') node.props.composition = value('hero')!;
        if (item.componentId === 'FeatureGrid') node.props.columns = Number(value('columns'));
        doc.nodes[id] = node; leaves.set(item.id, id);
      }
      const ids = (items: CartItem[]) => items.map(item => leaves.get(item.id)!);
      const overview = value('order') ? main.filter(item => item.componentId === 'StatsOverview') : [];
      const results = main.filter(item => !overview.includes(item));
      const resultSections = results.filter(item => ['DataTable', 'ArticleList'].includes(item.componentId));
      const prefix = resultSections.length ? results.filter(item => !['DataTable', 'ArticleList', 'SearchFilters', 'PaginationBar'].includes(item.componentId)) : [];
      // Filters then results then pagination are one adjacent group in single-column layouts.
      const resultItems = [...results.filter(item => item.componentId === 'SearchFilters'), ...results.filter(item => !prefix.includes(item) && !['SearchFilters', 'PaginationBar'].includes(item.componentId)), ...results.filter(item => item.componentId === 'PaginationBar')];
      const ordered = (resultNodes: string[]) => value('order') === 'result-first' ? [...resultNodes, ...ids(overview)] : [...ids(overview), ...resultNodes];
      let content: string;
      if (value('regions') && value('regions') !== 'single') {
        const mainColumn = container('column', ids(resultItems));
        const asideColumn = container('column', ids(aside));
        const mainIndex = value('regions') === 'main-aside' ? 0 : 1;
        const row = container('row', mainIndex === 0 ? [mainColumn, asideColumn] : [asideColumn, mainColumn], { mainRatio: Number(value('ratio')), mainIndex });
        content = container('column', [...ids(prefix), ...ordered([row])]);
      } else {
        delete decisions[`${page.id}:ratio`];
        const filters = aside.filter(item => item.componentId === 'SearchFilters');
        const otherAside = aside.filter(item => item.componentId !== 'SearchFilters');
        content = container('column', [...ids(prefix), ...ordered([...ids(filters), ...ids(resultItems)]), ...ids(otherAside)]);
      }
      if (value('navigation') === 'side') {
        const navigation = container('column', ids(primary));
        doc.nodes[navigation]!.style = { widthMode: 'fixed', width: 240, gap: 24 };
        doc.nodes[navigation]!.overrides = { tablet: { widthMode: 'fill' }, mobile: { widthMode: 'fill' } };
        content = container('row', [navigation, content]);
      } else if (primary.length) content = container('column', [...ids(primary), content]);
      const root = container('column', [content, ...ids(footer)]);
      doc.nodes[root]!.style.padding = 24;
      doc.nodes[root]!.overrides.mobile = { padding: 16 };
      if (value('reading')) doc.nodes[root]!.overrides.desktop = { widthMode: 'fixed', width: Number(value('reading')) };
      doc.pages.push({ ...page, rootNodeId: root });
      const summary = [value('navigation') && `导航${value('navigation') === 'top' ? '置顶' : '侧置'}`,
        value('hero') && `首屏${{ stack: '上下排列', split: '文字在前', 'media-text': '媒体在前' }[value('hero')!]}`,
        value('regions') && `区域${{ single: '单列', 'main-aside': '主区在左', 'aside-main': '主区在右' }[value('regions')!]}`,
        value('regions') && value('regions') !== 'single' && `主辅${value('ratio')}:1`,
        value('order') && (value('order') === 'overview-first' ? '概览优先' : '结果优先'),
        value('columns') && `功能网格${value('columns')}列`, value('reading') && `阅读宽${value('reading')}px`].filter(Boolean);
      explanation.push(`${page.title}：${summary.join('，') || '保持所选组件的单列顺序'}。`);
      if ((alternatives[page.id] ?? []).length) explanation.push(`${page.title}未启用的备选导航：${alternatives[page.id]!.map(id => getDefinition(project.cart.find(item => item.id === id)!.componentId)!.title).join('、')}；来源仍保留。`);
    }
    explanation.push('所有启用条目保留原文案与演示数据；手机主区优先，分栏降为单列。');
    return { doc, decisions, explanation };
  });
}

export function decisionDistance(a: LayoutAssembly, b: LayoutAssembly): number {
  return Object.keys(a.decisions).filter(key => key in b.decisions && a.decisions[key] !== b.decisions[key]).length;
}
