import { describe, expect, it } from 'vitest';
import {
  applyResize, containerInsertAxis, insertionIndex, maskedBaseFields, ownsKeyOnControl, resolveShortcut, scopeForDevice, toLocalPoint,
} from './adapter';
import type { DocNode } from '../document/types';

const node = (componentId: string, props: DocNode['props'] = {}): DocNode =>
  ({ id: `n-${componentId}`, componentId, sourceCartId: null, props, children: [], style: {}, overrides: {} });

const editable = (tagName: string) => ({ tagName, isContentEditable: false });
const insideEditable = () => ({ tagName: 'span', isContentEditable: false, closest: (selector: string) => (selector.includes('input') ? { tagName: 'INPUT' } : null) });
const plain = () => ({ tagName: 'div', isContentEditable: false, closest: () => null });

describe('shortcut gating', () => {
  it('keeps keys inside text-entry controls, including wrapped elements', () => {
    expect(ownsKeyOnControl(editable('INPUT'))).toBe(true);
    expect(ownsKeyOnControl(editable('TEXTAREA'))).toBe(true);
    expect(ownsKeyOnControl(editable('SELECT'))).toBe(true);
    expect(ownsKeyOnControl({ tagName: 'div', isContentEditable: true, closest: () => null })).toBe(true);
    expect(ownsKeyOnControl(insideEditable())).toBe(true);
    expect(ownsKeyOnControl(plain())).toBe(false);
    expect(ownsKeyOnControl(null)).toBe(false);
    expect(ownsKeyOnControl('not-an-element')).toBe(false);
  });
  it('preview mode only exits on Esc; editing shortcuts never fire there', () => {
    const ctx = { mode: 'preview' as const, canvasFocus: true };
    expect(resolveShortcut({ key: 'Escape', target: plain() }, ctx)).toBe('exit-preview');
    expect(resolveShortcut({ key: 'Delete', target: plain() }, ctx)).toBe(null);
    expect(resolveShortcut({ key: 'z', ctrlKey: true, target: plain() }, ctx)).toBe(null);
    expect(resolveShortcut({ key: 'Escape', isComposing: true, target: plain() }, ctx)).toBe(null);
  });
  it('edit mode requires canvas focus and blocks IME plus focused controls', () => {
    const ctx = { mode: 'edit' as const, canvasFocus: true };
    expect(resolveShortcut({ key: 'Delete', target: plain() }, ctx)).toBe('delete');
    expect(resolveShortcut({ key: 'Backspace', target: plain() }, ctx)).toBe('delete');
    expect(resolveShortcut({ key: 'Delete', target: editable('INPUT') }, ctx)).toBe(null);
    expect(resolveShortcut({ key: 'z', ctrlKey: true, isComposing: true, target: plain() }, ctx)).toBe(null);
    expect(resolveShortcut({ key: 'Delete', target: plain() }, { mode: 'edit', canvasFocus: false })).toBe(null);
  });
  it('maps undo/redo with modifiers and layer moves with Alt+arrows', () => {
    const ctx = { mode: 'edit' as const, canvasFocus: true };
    expect(resolveShortcut({ key: 'z', ctrlKey: true, target: plain() }, ctx)).toBe('undo');
    expect(resolveShortcut({ key: 'z', metaKey: true, target: plain() }, ctx)).toBe('undo');
    expect(resolveShortcut({ key: 'z', ctrlKey: true, shiftKey: true, target: plain() }, ctx)).toBe('redo');
    expect(resolveShortcut({ key: 'y', ctrlKey: true, target: plain() }, ctx)).toBe('redo');
    expect(resolveShortcut({ key: 'ArrowUp', altKey: true, target: plain() }, ctx)).toBe('raise');
    expect(resolveShortcut({ key: 'ArrowDown', altKey: true, target: plain() }, ctx)).toBe('lower');
    expect(resolveShortcut({ key: 'z', altKey: true, target: plain() }, ctx)).toBe(null);
    expect(resolveShortcut({ key: 'Escape', target: plain() }, ctx)).toBe('deselect');
  });
});

describe('coordinate mapping', () => {
  it('converts client coords to container CSS px while undoing zoom', () => {
    expect(toLocalPoint(250, 130, { left: 100, top: 30 }, 1)).toEqual({ x: 150, y: 100 });
    expect(toLocalPoint(250, 130, { left: 100, top: 30 }, 0.5)).toEqual({ x: 300, y: 200 });
    expect(toLocalPoint(250, 130, { left: 100, top: 30 }, 0)).toEqual({ x: 150, y: 100 });
  });
  it('resizes in 8 directions without clamping into the parent', () => {
    const start = { rect: { nodeId: 'a', x: 100, y: 100, width: 200, height: 80 }, origin: { x: 0, y: 0 } };
    expect(applyResize(start, { x: 40, y: 20 }, 'se')).toEqual({ nodeId: 'a', x: 100, y: 100, width: 240, height: 100 });
    expect(applyResize(start, { x: -40, y: 0 }, 'w')).toEqual({ nodeId: 'a', x: 60, y: 100, width: 240, height: 80 });
    expect(applyResize(start, { x: 0, y: -30 }, 'n')).toEqual({ nodeId: 'a', x: 100, y: 70, width: 200, height: 110 });
    expect(applyResize(start, { x: -500, y: 0 }, 'e')).toEqual({ nodeId: 'a', x: 100, y: 100, width: 8, height: 80 });
    // negative x stays negative: saved geometry is preserved, diagnostics flag it instead.
    expect(applyResize(start, { x: -200, y: 0 }, 'w')).toEqual({ nodeId: 'a', x: -100, y: 100, width: 400, height: 80 });
  });
});

describe('flow insertion', () => {
  const siblings = [
    { id: 'a', left: 0, top: 0, width: 100, height: 40 },
    { id: 'b', left: 0, top: 40, width: 100, height: 40 },
    { id: 'c', left: 0, top: 80, width: 100, height: 40 },
  ];
  it('indexes by sibling midpoints in either axis', () => {
    expect(insertionIndex({ x: 10, y: 10 }, siblings, 'y')).toBe(0);
    expect(insertionIndex({ x: 10, y: 50 }, siblings, 'y')).toBe(1);
    // exactly on a midpoint inserts after that sibling, not before
    expect(insertionIndex({ x: 10, y: 60 }, siblings, 'y')).toBe(2);
    expect(insertionIndex({ x: 10, y: 999 }, siblings, 'y')).toBe(3);
    expect(insertionIndex({ x: 51, y: 0 }, [
      { id: 'l', left: 0, top: 0, width: 100, height: 40 },
      { id: 'r', left: 100, top: 0, width: 100, height: 40 },
    ], 'x')).toBe(1);
  });
  it('derives the axis from the container kind and device rules', () => {
    expect(containerInsertAxis(node('layout.column'), 'desktop')).toBe('y');
    expect(containerInsertAxis(node('layout.row'), 'desktop')).toBe('x');
    expect(containerInsertAxis(node('layout.row'), 'mobile')).toBe('y');
    expect(containerInsertAxis(node('layout.grid'), 'tablet')).toBe('x');
    expect(containerInsertAxis(node('layout.grid'), 'mobile')).toBe('y');
    expect(containerInsertAxis(node('layout.free'), 'desktop')).toBe(null);
    expect(containerInsertAxis(node('Button'), 'desktop')).toBe(null);
  });
  it('routes edits to base on desktop and device overrides elsewhere', () => {
    expect(scopeForDevice('desktop')).toBe('base');
    expect(scopeForDevice('tablet')).toBe('tablet');
    expect(scopeForDevice('mobile')).toBe('mobile');
  });
  it('reports which base fields a legacy desktop override still masks', () => {
    const override = { width: 400, x: 20 };
    expect(maskedBaseFields(override, { width: 500, x: 0, y: 8 })).toEqual(['width', 'x']);
    expect(maskedBaseFields(override, { y: 8, padding: 12 })).toEqual([]);
    expect(maskedBaseFields(undefined, { width: 500 })).toEqual([]);
  });
});
