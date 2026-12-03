import { expect, describe, it } from 'vitest';
import type { Device, DocNode } from './types';
import { boxStyles, docTreeStyle, flexItemStyle, orderedChildren, paintValue, planContainer } from './doc-tree-style';

const node = (componentId: string, props: DocNode['props'] = {}, style: DocNode['style'] = {}, overrides: DocNode['overrides'] = {}): DocNode =>
  ({ id: 'n', componentId, sourceCartId: null, props, children: [], style, overrides });

describe('paint resolution', () => {
  it('maps token names to the published CSS variables', () => {
    expect(paintValue({ kind: 'token', name: 'color.accent' })).toBe('var(--pui-color-accent)');
    expect(paintValue({ kind: 'token', name: 'color.focusRing' })).toBe('var(--pui-color-focus-ring)');
  });
  it('keeps hex values verbatim and drops missing paints', () => {
    expect(paintValue({ kind: 'hex', value: '#102030' })).toBe('#102030');
    expect(paintValue(undefined)).toBeUndefined();
  });
});

describe('width modes', () => {
  it('caps fixed widths to the available space and centers them', () => {
    expect(boxStyles({ widthMode: 'fixed', width: 720 })).toEqual({ width: 'min(720px, 100%)', marginInline: 'auto' });
  });
  it('fills the parent or keeps natural size', () => {
    expect(boxStyles({ widthMode: 'fill' })).toEqual({ width: '100%' });
    expect(boxStyles({ widthMode: 'auto' })).toEqual({});
    expect(boxStyles({ widthMode: 'fixed', width: 0 })).toEqual({});
  });
});

describe('docTreeStyle', () => {
  it('carries gap, padding, radius and typography', () => {
    const style = docTreeStyle(node('layout.column', {}, { gap: 16, padding: 24, radius: 8, fontFamily: 'mono', fontSize: 14, fontWeight: 600, color: { kind: 'token', name: 'color.text' }, background: { kind: 'hex', value: '#f4f4f4' } }), 'desktop');
    expect(style).toMatchObject({ gap: '16px', padding: '24px', borderRadius: '8px', fontFamily: 'var(--pui-font-mono)', fontSize: '14px', fontWeight: 600, color: 'var(--pui-color-text)', background: '#f4f4f4' });
  });
  it('applies the device override without inheriting other devices', () => {
    const article = node('layout.column', {}, { widthMode: 'fill' }, { desktop: { widthMode: 'fixed', width: 960 } });
    expect(docTreeStyle(article, 'desktop').width).toBe('min(960px, 100%)');
    expect(docTreeStyle(article, 'mobile').width).toBe('100%');
  });
  it('turns free positions into absolute offsets', () => {
    expect(docTreeStyle(node('Button', {}, { position: 'free', x: 12, y: 40 }), 'desktop')).toMatchObject({ position: 'absolute', left: '12px', top: '40px' });
  });
  it('keeps true fixed sizes for free nodes while flow nodes keep the width cap', () => {
    const free = docTreeStyle(node('Button', {}, { position: 'free', widthMode: 'fixed', width: 1200 }), 'desktop');
    expect(free.width).toBe('1200px');
    expect(free.marginInline).toBeUndefined();
    const flow = docTreeStyle(node('Button', {}, { widthMode: 'fixed', width: 1200 }), 'desktop');
    expect(flow.width).toBe('min(1200px, 100%)');
  });
  it('renders a free container’s required size even when a reset left the modes empty', () => {
    // reset-node-style on layout.free legally yields bare numbers; the canvas still needs the box.
    const style = docTreeStyle(node('layout.free', {}, { width: 720, height: 480 }), 'mobile');
    expect(style.width).toBe('720px');
    expect(style.height).toBe('480px');
  });
});

describe('planContainer device rules', () => {
  it('keeps plain rows horizontal on desktop only', () => {
    expect(planContainer(node('layout.row'), 'desktop')).toMatchObject({ display: 'flex', flexDirection: 'row' });
    expect(planContainer(node('layout.row'), 'tablet')).toMatchObject({ display: 'flex', flexDirection: 'column' });
    expect(planContainer(node('layout.row'), 'mobile')).toMatchObject({ display: 'flex', flexDirection: 'column' });
  });
  it('splits ratio rows by fr tracks on desktop and lifts the main zone first elsewhere', () => {
    expect(planContainer(node('layout.row', { mainRatio: 3, mainIndex: 0 }), 'desktop')).toMatchObject({ display: 'grid', gridTemplateColumns: '3fr 1fr', mainIndex: 0 });
    expect(planContainer(node('layout.row', { mainRatio: 2, mainIndex: 1 }), 'desktop')).toMatchObject({ gridTemplateColumns: '1fr 2fr', mainIndex: 1 });
    for (const device of ['tablet', 'mobile'] as Device[]) {
      expect(planContainer(node('layout.row', { mainRatio: 2, mainIndex: 1 }), device)).toMatchObject({ display: 'flex', flexDirection: 'column', mainIndex: 1 });
    }
  });
  it('treats half-specified ratio props as a plain row', () => {
    expect(planContainer(node('layout.row', { mainRatio: 2 }), 'desktop')).toMatchObject({ display: 'flex', flexDirection: 'row', mainIndex: null });
    expect(planContainer(node('layout.row', { mainIndex: 0 }), 'desktop')).toMatchObject({ display: 'flex', flexDirection: 'row', mainIndex: null });
  });
  it('clamps grid columns per device and repairs missing values', () => {
    expect(planContainer(node('layout.grid', { columns: 4 }), 'desktop')!.gridTemplateColumns).toBe('repeat(4, minmax(0, 1fr))');
    expect(planContainer(node('layout.grid', { columns: 4 }), 'tablet')!.gridTemplateColumns).toBe('repeat(2, minmax(0, 1fr))');
    expect(planContainer(node('layout.grid', { columns: 3 }), 'mobile')!.gridTemplateColumns).toBe('repeat(1, minmax(0, 1fr))');
    expect(planContainer(node('layout.grid'), 'desktop')!.gridTemplateColumns).toBe('repeat(1, minmax(0, 1fr))');
  });
  it('gives flex-row children grow/shrink semantics from their width mode', () => {
    expect(flexItemStyle(node('layout.column', {}, { widthMode: 'fill' }), 'desktop')).toEqual({ flex: '1 1 0%', width: '100%' });
    expect(flexItemStyle(node('layout.column', {}, { widthMode: 'fixed', width: 240 }), 'desktop')).toEqual({ flex: '0 0 auto' });
    expect(flexItemStyle(node('layout.column', {}, { widthMode: 'fill' }, { tablet: { widthMode: 'fill' } }), 'tablet')).toEqual({ flex: '1 1 0%', width: '100%' });
    expect(flexItemStyle(node('layout.column'), 'desktop')).toEqual({});
  });
  it('returns null for leaves and keeps columns and free containers distinct', () => {
    expect(planContainer(node('Hero'), 'desktop')).toBeNull();
    expect(planContainer(node('layout.column'), 'mobile')).toMatchObject({ display: 'flex', flexDirection: 'column' });
    expect(planContainer(node('layout.free'), 'desktop')).toMatchObject({ display: 'block', kind: 'free' });
  });
  it('lifts the main zone first in the DOM only for single-column ratio rows', () => {
    const mainRow = node('layout.row', { mainRatio: 3, mainIndex: 1 }, {});
    mainRow.children = ['a', 'b'];
    expect(orderedChildren(mainRow, planContainer(mainRow, 'tablet')!)).toEqual([1, 0]);
    expect(orderedChildren(mainRow, planContainer(mainRow, 'desktop')!)).toEqual([0, 1]);
    const plainRow = node('layout.row');
    plainRow.children = ['a', 'b'];
    expect(orderedChildren(plainRow, planContainer(plainRow, 'mobile')!)).toEqual([0, 1]);
  });
});
