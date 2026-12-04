import { useContext } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { DocumentPreview } from '../document/DocTree';
import type { DesignDoc } from '../document/types';
import { PreviewRuntime } from '../gallery/runtime';

function RuntimeProbe() {
  const runtime = useContext(PreviewRuntime);
  return <output data-active={String(runtime.active)} data-reduced={String(runtime.reducedMotion)} data-page={runtime.navigation?.pageId} />;
}
vi.mock('../gallery/registry', () => ({ getDefinition: () => ({ render: () => <RuntimeProbe /> }) }));
const doc: DesignDoc = {
  id: 'render-contract', revision: 0, presetId: 'minimal-saas', sourceCart: [],
  pages: [{ id: 'page', title: '画布', kind: 'detail', rootNodeId: 'root' }],
  nodes: {
    root: { id: 'root', componentId: 'layout.free', props: {}, sourceCartId: null, children: ['leaf'], style: { width: 720, height: 480, padding: 24 }, overrides: {} },
    leaf: { id: 'leaf', componentId: 'Button', props: {}, sourceCartId: null, children: [], style: { position: 'free', x: 20, y: 30, widthMode: 'fixed', width: 1200 }, overrides: {} },
  },
};

describe('editor document renderer contract', () => {
  it('passes explicit runtime flags, while omitted runtime preserves active preview', () => {
    expect(renderToStaticMarkup(<DocumentPreview doc={doc} device="desktop" runtime={{ active: false, reducedMotion: true }} />)).toContain('<output data-active="false" data-reduced="true" data-page="page"');
    expect(renderToStaticMarkup(<DocumentPreview doc={doc} device="desktop" />)).toContain('<output data-active="true"');
  });
  it('keeps bare free container dimensions, oversized children and a content coordinate context', () => {
    const html = renderToStaticMarkup(<DocumentPreview doc={doc} device="mobile" />);
    expect(html).toContain('width:720px;height:480px;padding:24px');
    expect(html).toContain('class="dt-free-content"');
    expect(html).toContain('width:1200px;position:absolute;left:20px;top:30px');
  });
  it('ignores saved free offsets in flow parents without changing the document', () => {
    const flow: DesignDoc = { ...doc, nodes: { ...doc.nodes, root: { ...doc.nodes.root!, componentId: 'layout.column' } } };
    const html = renderToStaticMarkup(<DocumentPreview doc={flow} device="desktop" />);
    expect(html).not.toContain('position:absolute');
    expect(html).not.toContain('left:20px');
    expect(flow.nodes.leaf!.style.x).toBe(20);
  });
  it('provides focusable edit nodes and no editor affordances in runtime preview', () => {
    const edit = renderToStaticMarkup(<DocumentPreview doc={doc} device="desktop" mode="edit" editor={{ selectedNodeId: 'leaf', styleOverrides: { leaf: { left: 88 } } }} />);
    expect(edit).toContain('data-selected="true"'); expect(edit).toContain('tabindex="-1"'); expect(edit).toContain('left:88px');
    const preview = renderToStaticMarkup(<DocumentPreview doc={doc} device="desktop" />);
    expect(preview).not.toContain('data-selected'); expect(preview).not.toContain('tabindex');
  });
});
