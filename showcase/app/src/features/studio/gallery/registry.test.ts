import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { CATALOG, PAGE_CATALOG, filterCatalog, gridPatternBlock, PRESETS } from './catalog';
import { COMPONENTS, getDefinition, LAYOUT_COMPONENTS, PUBLIC_COMPONENTS } from './registry';
import { createProject, parseProject } from '../document/project';

const expected = 'Button IconButton TextInput TextArea Select Checkbox RadioGroup Switch Slider DatePicker Tabs Tag Avatar Tooltip Skeleton Progress SiteHeader SiteFooter Hero FeatureGrid PricingSection FaqSection ArticleList ArticleDetail AuthorProfile NewsletterForm SidebarNavigation BreadcrumbBar StatsOverview SearchFilters DataTable PaginationBar EditDialog LoginForm SettingsForm ActivityFeed'.split(' ');
describe('M02 public registry and import boundary', () => {
  it('has the exact public inventory, with internal containers separate', () => {
    expect(CATALOG.map(item => item.id)).toEqual(expected);
    expect(PUBLIC_COMPONENTS.map(item => item.id)).toEqual([...expected, 'magicui/grid-pattern', 'coss/switch', 'coss/checkbox', 'coss/slider', 'coss/badge', 'coss/avatar', 'coss/separator', 'coss/input-group', 'coss/textarea', 'coss/progress', 'coss/button', 'coss/segmented-control', 'coss/sheet']);
    expect(LAYOUT_COMPONENTS.map(item => item.id)).toEqual(['layout.row', 'layout.column', 'layout.grid', 'layout.free']);
    expect(COMPONENTS).toHaveLength(53);
    expect(getDefinition('unknown')).toBeUndefined();
  });
  it('renders and parses every variant, declares fields and keeps layout fields presentational', () => {
    for (const entry of PAGE_CATALOG) {
      const definition = getDefinition(entry.id)!;
      expect(entry.purpose).not.toBe('');
      expect(definition.supportedPresets).toEqual(PRESETS);
      expect(definition.roles.length).toBeGreaterThan(0);
      expect(entry.fields.filter(field => !field.optional).map(field => field.key).sort()).toEqual(Object.keys(entry.defaults).sort());
      for (const key of definition.layoutFields) expect(['composition', 'columns']).toContain(key);
      for (const variant of definition.variants) {
        expect(definition.validateProps(variant.props)).toEqual(variant.props);
        const html = renderToStaticMarkup(definition.render(variant.props, 'preview'));
        expect(html).toContain(`data-component="${entry.id}"`);
        expect(html.length).toBeGreaterThan(150);
        const project = createProject('图库导入');
        project.cart = [{ id: 'selection', componentId: entry.id, variantId: variant.id, props: variant.props }];
        expect(parseProject(JSON.parse(JSON.stringify(project)), COMPONENTS)).toEqual(project);
      }
    }
  });
  it('rejects missing, unknown, mistyped and out-of-range design props at the boundary', () => {
    for (const definition of PUBLIC_COMPONENTS) {
      expect(() => definition.validateProps(null)).toThrow();
      expect(() => definition.validateProps({ ...definition.variants[0]!.props, runtimeState: true })).toThrow(/unknown field/);
    }
    expect(() => getDefinition('Switch')!.validateProps({ label: '通知', initialChecked: 'true' })).toThrow(/initialChecked/);
    expect(() => getDefinition('Hero')!.validateProps({ title: '标题', description: '说明', composition: 'random' })).toThrow(/composition/);
    for (const value of [-1, 101, NaN, Infinity, 2.5]) expect(() => getDefinition('Slider')!.validateProps({ label: '值', initialValue: value })).toThrow(/initialValue/);
    for (const value of [-1, 101, 2.5]) expect(() => getDefinition('coss/progress')!.validateProps({ label: '进度', value })).toThrow(/value/);
    for (const [id, field] of [['coss/button', 'variant'], ['coss/segmented-control', 'initialTab'], ['coss/sheet', 'side']] as const) {
      const definition = getDefinition(id)!;
      expect(() => definition.validateProps({ ...definition.variants[0]!.props, [field]: 'unsupported' })).toThrow(field);
    }
    for (const spacing of [15, 81, 32.5]) expect(() => getDefinition(gridPatternBlock.id)!.validateProps({ ...gridPatternBlock.defaults, spacing })).toThrow(/spacing/);
    expect(() => getDefinition('Button')!.validateProps({ label: '操作' })).toThrow(/disabled/);
    expect(() => getDefinition('layout.grid')!.validateProps({ columns: 5 })).toThrow(/columns/);
    for (const definition of LAYOUT_COMPONENTS) expect(definition.validateProps(definition.variants[0]!.props)).toEqual(definition.variants[0]!.props);
  });
  it('keeps title-only article lists and accepts optional editable copy without weakening validation', () => {
    const definition = getDefinition('ArticleList')!;
    const legacy = { title: '资料入口' };
    const current = { ...legacy, article1Title: '交接清单', article1Summary: '列出待办、负责人和截止日。' };
    expect(definition.validateProps(legacy)).toEqual(legacy);
    expect(definition.validateProps(current)).toEqual(current);
    expect(() => definition.validateProps({ ...current, article1Summary: 42 })).toThrow(/article1Summary/);
    expect(renderToStaticMarkup(definition.render(legacy, 'preview'))).toContain('让组件先回答一个问题');
    const html = renderToStaticMarkup(definition.render(current, 'preview'));
    expect(html).toContain('交接清单');
    expect(html).not.toContain('让组件先回答一个问题');
  });
  it('combines all words, category and scene using AND, including empty results', () => {
    expect(filterCatalog('  DataTable 演示  ', 'section', 'admin').map(item => item.id)).toEqual(['DataTable']);
    expect(filterCatalog('DataTable', 'primitive', 'admin')).toEqual([]);
    expect(filterCatalog('DataTable', 'section', 'blog')).toEqual([]);
    expect(filterCatalog('不存在', 'all', 'all')).toEqual([]);
    expect(filterCatalog('', 'all', 'all')).toHaveLength(36);
  });
});
