import { createProject } from '../document/project';
import type { PageKind, StudioProject } from '../document/types';
import { getDefinition } from '../gallery/registry';

function fixture(ids: string[], kind: PageKind): StudioProject {
  const project = createProject('M04 固定材料');
  project.id = `fixture-${ids[0]}`;
  project.cart = ids.map((componentId, index) => ({ id: `item-${index}`, componentId, variantId: 'default', props: structuredClone(getDefinition(componentId)!.variants[0]!.props) }));
  project.pagePlan = { pages: [{ id: 'page-1', title: '示例页面', kind }], assignments: { 'page-1': project.cart.map(item => item.id) } };
  project.planConfirmed = true;
  return project;
}
export const fixtureA = () => fixture(['SiteHeader', 'Hero', 'FeatureGrid', 'PricingSection', 'SiteFooter'], 'marketing');
export const fixtureB = () => fixture(['SidebarNavigation', 'SearchFilters', 'StatsOverview', 'DataTable', 'PaginationBar'], 'dashboard');
export const fixtureC = () => fixture(['Button'], 'detail');
export function fixtureD(): StudioProject {
  const project = fixture(['Hero', 'ArticleList', 'DataTable', 'LoginForm', 'Button', 'SiteHeader'], 'marketing');
  project.pagePlan = {
    pages: [
      { id: 'website', title: '官网', kind: 'marketing' }, { id: 'content', title: '文章', kind: 'listing' },
      { id: 'admin', title: '管理', kind: 'dashboard' }, { id: 'account', title: '账户', kind: 'account' },
    ],
    assignments: { website: ['item-0', 'item-4', 'item-5'], content: ['item-1', 'item-5'], admin: ['item-2'], account: ['item-3'] },
  };
  return project;
}
