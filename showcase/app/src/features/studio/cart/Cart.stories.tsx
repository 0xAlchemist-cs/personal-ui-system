import type { Meta, StoryObj } from '@storybook/react-vite';
import { createProject } from '../document/project';
import { getDefinition } from '../gallery/registry';
import type { StudioProject } from '../document/types';
import { suggestPages } from './suggest-pages';
import { groupingInput } from './transitions';
import { StudioSelectionWorkbench } from './StudioSelectionWorkbench';

function fixture(ids: string[]): StudioProject {
  const project = createProject('多页面选型');
  project.cart = ids.map((id, i) => ({ id: `fixture-${i}`, componentId: id, variantId: 'default', props: { ...getDefinition(id)!.variants[0]!.props } }));
  project.pagePlan = suggestPages(project.cart);
  return project;
}
const meta = { id: 'studio-cart', title: 'Studio/购物车与分组', parameters: { layout: 'fullscreen' } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
export const Journey: Story = { render: () => <StudioSelectionWorkbench /> };
export const SemanticGroups: Story = { render: () => <StudioSelectionWorkbench initialProject={fixture(['Hero', 'ArticleList', 'DataTable', 'LoginForm', 'Button', 'SiteHeader'])} /> };
export const NavigationConflict: Story = { render: () => {
  const project = fixture(['Hero', 'SiteHeader', 'SidebarNavigation']);
  project.pagePlan = { pages: [{ id: 'website', title: '官网', kind: 'marketing' }], assignments: { website: project.cart.map(item => item.id) } };
  return <StudioSelectionWorkbench initialProject={project} />;
} };
export const CartPanel: Story = { render: () => <StudioSelectionWorkbench initialProject={fixture(['Switch'])} /> };
export const ExistingDraft: Story = { render: () => {
  const project = fixture(['Hero']);
  const item = project.cart[0]!;
  const doc = { id: 'previous-draft', revision: 7, presetId: project.presetId, sourceCart: structuredClone(project.cart), pages: [{ id: 'draft-page', title: '旧工作稿', kind: 'marketing' as const, rootNodeId: 'root' }], nodes: {
    root: { id: 'root', componentId: 'layout.column', sourceCartId: null, props: {}, children: ['hero'], style: {}, overrides: {} },
    hero: { id: 'hero', componentId: 'Hero', sourceCartId: item.id, props: { ...item.props, title: '保留我的编辑' }, children: [], style: {}, overrides: {} },
  } };
  project.workingDoc = doc;
  project.candidates = [{ id: 'previous-candidate', inputKey: groupingInput(project), seed: 1, signature: 'previous-layout', explanation: ['既有快照'], doc: structuredClone(doc) }];
  project.sourceVariantId = 'previous-candidate';
  project.planConfirmed = true;
  return <StudioSelectionWorkbench initialProject={project} />;
} };
