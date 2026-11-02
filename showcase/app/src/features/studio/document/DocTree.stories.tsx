import type { Meta, StoryObj } from '@storybook/react-vite';
import { useId, useState } from 'react';
import type { Device, DesignDoc, DocNode } from './types';
import { getDefinition } from '../gallery/registry';
import { DocumentPreview } from './DocTree';
import { DEVICE_WIDTHS } from './doc-tree-style';

const node = (id: string, componentId: string, options: Partial<DocNode> = {}): DocNode =>
  ({ id, componentId, sourceCartId: null, props: {}, children: [], style: {}, overrides: {}, ...options });
const leafProps = (id: string, patch: Record<string, string> = {}) => ({ ...getDefinition(id)!.variants[0]!.props, ...patch });

/** Hand-built multi-page doc exercising every container rule; leaves use registry demo props. */
function demoDoc(): DesignDoc {
  const cart = [
    { id: 'item-header', componentId: 'SiteHeader', variantId: 'default', props: leafProps('SiteHeader') },
    { id: 'item-hero', componentId: 'Hero', variantId: 'default', props: leafProps('Hero', { composition: 'media-text' }) },
    { id: 'item-news', componentId: 'NewsletterForm', variantId: 'default', props: leafProps('NewsletterForm') },
    { id: 'item-faq', componentId: 'FaqSection', variantId: 'default', props: leafProps('FaqSection') },
    { id: 'item-pricing', componentId: 'PricingSection', variantId: 'default', props: leafProps('PricingSection') },
    { id: 'item-footer', componentId: 'SiteFooter', variantId: 'default', props: leafProps('SiteFooter') },
    { id: 'item-side', componentId: 'SidebarNavigation', variantId: 'default', props: leafProps('SidebarNavigation') },
    { id: 'item-filters', componentId: 'SearchFilters', variantId: 'default', props: leafProps('SearchFilters') },
    { id: 'item-stats', componentId: 'StatsOverview', variantId: 'default', props: leafProps('StatsOverview') },
    { id: 'item-feed', componentId: 'ActivityFeed', variantId: 'default', props: leafProps('ActivityFeed') },
    { id: 'item-login', componentId: 'LoginForm', variantId: 'default', props: leafProps('LoginForm') },
    { id: 'item-table', componentId: 'DataTable', variantId: 'default', props: leafProps('DataTable') },
    { id: 'item-pager', componentId: 'PaginationBar', variantId: 'default', props: leafProps('PaginationBar') },
    { id: 'item-article', componentId: 'ArticleDetail', variantId: 'default', props: leafProps('ArticleDetail') },
    { id: 'item-author', componentId: 'AuthorProfile', variantId: 'default', props: leafProps('AuthorProfile') },
  ];
  const leaf = (id: string, componentId: string, cartId: string, patch: Record<string, string> = {}): DocNode =>
    node(id, componentId, { sourceCartId: cartId, props: leafProps(componentId, patch) });
  return {
    id: 'doc-tree-demo', revision: 0, presetId: 'minimal-saas', sourceCart: structuredClone(cart),
    pages: [
      { id: 'demo-home', title: '官网首页', kind: 'marketing', rootNodeId: 'home-root' },
      { id: 'demo-admin', title: '管理后台', kind: 'dashboard', rootNodeId: 'admin-root' },
      { id: 'demo-guide', title: '阅读页', kind: 'article', rootNodeId: 'guide-root' },
    ],
    nodes: {
      'home-root': node('home-root', 'layout.column', { children: ['home-header', 'hero-ratio-row', 'home-grid', 'home-footer'], style: { gap: 24, padding: 24, widthMode: 'fill' } }),
      'home-header': leaf('home-header', 'SiteHeader', 'item-header'),
      'hero-ratio-row': node('hero-ratio-row', 'layout.row', { children: ['home-hero', 'home-news'], props: { mainRatio: 2, mainIndex: 0 } }),
      'home-hero': leaf('home-hero', 'Hero', 'item-hero', { composition: 'media-text' }),
      'home-news': leaf('home-news', 'NewsletterForm', 'item-news'),
      'home-grid': node('home-grid', 'layout.grid', { children: ['home-faq', 'home-pricing'], props: { columns: 2 }, style: { gap: 16 } }),
      'home-faq': leaf('home-faq', 'FaqSection', 'item-faq'),
      'home-pricing': leaf('home-pricing', 'PricingSection', 'item-pricing'),
      'home-footer': leaf('home-footer', 'SiteFooter', 'item-footer'),
      'admin-root': node('admin-root', 'layout.row', { children: ['admin-side', 'admin-main'] }),
      'admin-side': node('admin-side', 'layout.column', { children: ['admin-sidebar'], style: { widthMode: 'fixed', width: 240 }, overrides: { tablet: { widthMode: 'fill' }, mobile: { widthMode: 'fill' } } }),
      'admin-sidebar': leaf('admin-sidebar', 'SidebarNavigation', 'item-side'),
      'admin-main': node('admin-main', 'layout.column', { children: ['admin-filters-row', 'admin-stats-grid', 'admin-result-group'], style: { gap: 24, padding: 24, widthMode: 'fill' } }),
      'admin-filters-row': node('admin-filters-row', 'layout.row', { children: ['admin-tools', 'admin-results'], props: { mainRatio: 3, mainIndex: 1 }, style: { gap: 24 } }),
      'admin-tools': node('admin-tools', 'layout.column', { children: ['admin-filters'] }),
      'admin-filters': leaf('admin-filters', 'SearchFilters', 'item-filters'),
      'admin-results': node('admin-results', 'layout.column', { children: ['admin-table', 'admin-pager'], style: { gap: 16 } }),
      'admin-table': leaf('admin-table', 'DataTable', 'item-table'),
      'admin-pager': leaf('admin-pager', 'PaginationBar', 'item-pager'),
      'admin-stats-grid': node('admin-stats-grid', 'layout.grid', { children: ['admin-stats', 'admin-login', 'admin-feed'], props: { columns: 3 }, style: { gap: 16 } }),
      'admin-stats': leaf('admin-stats', 'StatsOverview', 'item-stats'),
      'admin-login': leaf('admin-login', 'LoginForm', 'item-login'),
      'admin-feed': leaf('admin-feed', 'ActivityFeed', 'item-feed'),
      'guide-root': node('guide-root', 'layout.column', { children: ['guide-article', 'guide-author'], style: { widthMode: 'fill', gap: 24, padding: 24 }, overrides: { desktop: { widthMode: 'fixed', width: 720 } } }),
      'guide-article': leaf('guide-article', 'ArticleDetail', 'item-article'),
      'guide-author': leaf('guide-author', 'AuthorProfile', 'item-author'),
    },
  };
}

function DocTreeHarness() {
  const [device, setDevice] = useState<Device>('desktop');
  const [pageId, setPageId] = useState('demo-home');
  const group = useId();
  const doc = demoDoc();
  return <div className="dts-wrap" data-testid="doc-tree-harness">
    <div className="dts-controls">
      <fieldset><legend>设备</legend>{(['desktop', 'tablet', 'mobile'] as Device[]).map(id => <label key={id}><input type="radio" name={`dts-${group}`} value={id} checked={device === id} onChange={() => setDevice(id)} />{id} {DEVICE_WIDTHS[id]}</label>)}</fieldset>
      <label>页面<select aria-label="预览页面" value={pageId} onChange={e => setPageId(e.target.value)}>{doc.pages.map(page => <option key={page.id} value={page.id}>{page.title}</option>)}</select></label>
    </div>
    <DocumentPreview doc={doc} pageId={pageId} device={device} />
  </div>;
}

const meta = { id: 'studio-doc-tree', title: 'Studio/文档树预览', parameters: { layout: 'fullscreen' } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
export const Document: Story = { render: () => <DocTreeHarness /> };
