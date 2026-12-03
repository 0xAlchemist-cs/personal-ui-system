import type { CSSProperties } from 'react';
import type { DesignDoc, Device, DocNode, StylePatch } from '../document/types';
import { planContainer } from '../document/doc-tree-style';
import { getDefinition } from '../gallery/registry';
import type { FreeRect } from './free-layout';

/**
 * Supplier-facing adapter layer: this file only maps DOM events and geometry into editor
 * intents. Every design mutation still goes through document/commands; nothing here writes
 * the doc. Pure helpers stay DOM-free so focused tests run in the node environment.
 */

/** Shortcut keys the editor owns; null means the browser or the focused control keeps the key. */
export type EditorShortcut = 'undo' | 'redo' | 'delete' | 'exit-preview' | 'raise' | 'lower' | 'deselect';

export type ShortcutEvent = {
  key: string; ctrlKey?: boolean; metaKey?: boolean; shiftKey?: boolean; altKey?: boolean;
  isComposing?: boolean; target?: unknown;
};

/** True when the event target is a text-entry control (or inside one), including IME fields. */
export function ownsKeyOnControl(target: unknown): boolean {
  if (!target || typeof target !== 'object') return false;
  const element = target as { tagName?: unknown; isContentEditable?: unknown; closest?: (selector: string) => unknown };
  const tag = typeof element.tagName === 'string' ? element.tagName.toLowerCase() : '';
  if (tag === 'input' || tag === 'textarea' || tag === 'select' || element.isContentEditable === true) return true;
  if (typeof element.closest === 'function') return Boolean(element.closest('input, textarea, select, [contenteditable]'));
  return false;
}

/**
 * Gate every shortcut by mode, focus and composition first: preview only exits on Esc;
 * in edit mode Delete/undo/redo/layer keys apply only while canvas focus holds and the key
 * was not claimed by an input, select or IME composition.
 */
export function resolveShortcut(event: ShortcutEvent, ctx: { mode: 'edit' | 'preview'; canvasFocus: boolean }): EditorShortcut | null {
  if (event.isComposing) return null;
  if (ctx.mode === 'preview') {
    if (event.key !== 'Escape') return null;
    const target = event.target as { closest?: (selector: string) => unknown } | null;
    return target?.closest?.('[data-preview-escape-owner]') ? null : 'exit-preview';
  }
  if (event.key === 'Escape') return 'deselect';
  if (ownsKeyOnControl(event.target)) return null;
  if (!ctx.canvasFocus) return null;
  const mod = Boolean(event.ctrlKey || event.metaKey);
  if (event.altKey && !mod) {
    if (event.key === 'ArrowUp') return 'raise';
    if (event.key === 'ArrowDown') return 'lower';
    return null;
  }
  if (mod) {
    const key = event.key.toLowerCase();
    if (key === 'z') return event.shiftKey ? 'redo' : 'undo';
    if (key === 'y') return 'redo';
    return null;
  }
  if (event.key === 'Delete' || event.key === 'Backspace') return 'delete';
  return null;
}

export type Point = { x: number; y: number };

/** Client coords → one container's local CSS px, undoing the canvas zoom factor. */
export function toLocalPoint(clientX: number, clientY: number, origin: { left: number; top: number }, zoom: number): Point {
  const scale = zoom > 0 ? zoom : 1;
  return { x: Math.round((clientX - origin.left) / scale), y: Math.round((clientY - origin.top) / scale) };
}

export const RESIZE_DIRS = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'] as const;
export type ResizeDir = typeof RESIZE_DIRS[number];

/** 8-direction resize maths on saved geometry; never clamps into the parent, min 8px keeps it visible. */
export function applyResize(start: { rect: FreeRect; origin: Point }, pointer: Point, dir: ResizeDir, min = 8): FreeRect {
  const dx = pointer.x - start.origin.x;
  const dy = pointer.y - start.origin.y;
  let { x, y, width, height } = start.rect;
  if (dir.includes('e')) width = Math.max(min, start.rect.width + dx);
  if (dir.includes('s')) height = Math.max(min, start.rect.height + dy);
  if (dir.includes('w')) { const right = start.rect.x + start.rect.width; x = Math.min(start.rect.x + dx, right - min); width = right - x; }
  if (dir.includes('n')) { const bottom = start.rect.y + start.rect.height; y = Math.min(start.rect.y + dy, bottom - min); height = bottom - y; }
  return { nodeId: start.rect.nodeId, x: Math.round(x), y: Math.round(y), width: Math.round(width), height: Math.round(height) };
}

/** Dominant insertion axis for one container on one device; null when children are free. */
export function containerInsertAxis(node: DocNode, device: Device): 'x' | 'y' | null {
  const plan = planContainer(node, device);
  if (!plan || plan.kind === 'free') return null;
  if (plan.kind === 'column') return 'y';
  if (plan.kind === 'grid') return device === 'mobile' ? 'y' : 'x';
  return device === 'desktop' ? 'x' : 'y'; // plain rows stack on tablet/mobile
}

export type SiblingRect = { id: string; left: number; top: number; width: number; height: number };

/**
 * Insertion index from a pointer over sibling rects (dragged node excluded by the caller),
 * matching the move contract: same-parent index counts after removing the dragged child.
 */
export function insertionIndex(pointer: Point, siblings: readonly SiblingRect[], axis: 'x' | 'y'): number {
  for (const [index, rect] of siblings.entries()) {
    const mid = axis === 'x' ? rect.left + rect.width / 2 : rect.top + rect.height / 2;
    const at = axis === 'x' ? pointer.x : pointer.y;
    if (at < mid) return index;
  }
  return siblings.length;
}

/** Style scope written by edits: desktop edits base, tablet/mobile edit their override. */
export function scopeForDevice(device: Device): 'base' | Device {
  return device === 'desktop' ? 'base' : device;
}

/**
 * Fields a legacy desktop override still masks after a base edit on the desktop canvas: the
 * override wins in resolveStyle, so the canvas may look unmoved while other devices changed.
 * The UI must surface this instead of silently clearing or redefining anything.
 */
export function maskedBaseFields(override: StylePatch | undefined, patch: StylePatch): (keyof StylePatch)[] {
  if (!override) return [];
  return Object.keys(patch).filter(key => key in override) as (keyof StylePatch)[];
}

/** Transient drag/resize preview passed into DocumentPreview; session-only, never a command. */
export function transientOverride(rect: FreeRect): CSSProperties {
  const style: CSSProperties = { left: rect.x, top: rect.y, width: rect.width, height: rect.height };
  return style;
}

/** Labels for free-layout diagnostics, keeping the issue nodes locatable in the UI. */
export function issueLabel(issue: { type: 'clipped' | 'overlap' }): string {
  return issue.type === 'clipped' ? '越界裁切' : '重叠遮挡';
}

export function issueDetail(issue: { type: 'clipped' | 'overlap'; nodeIds: string[] }, title: (nodeId: string) => string): string {
  const names = issue.nodeIds.map(title).join('、');
  return issue.type === 'clipped' ? `${names} 超出容器，可在当前设备单独修正` : `${names} 相互重叠；调整坐标或层级`;
}

/** Shared doc-tree lookups (pure data ops, safe next to the event mapping). */
export function parentOf(doc: DesignDoc, nodeId: string): DocNode | null {
  return Object.values(doc.nodes).find(node => node.children.includes(nodeId)) ?? null;
}

export function containerTitle(doc: DesignDoc, nodeId: string): string {
  const node = doc.nodes[nodeId];
  if (!node) return nodeId;
  const names: Record<string, string> = { 'layout.row': '行容器', 'layout.column': '列容器', 'layout.grid': '网格容器', 'layout.free': '自由容器' };
  if (names[node.componentId]) return names[node.componentId]!;
  const page = doc.pages.find(item => item.rootNodeId === nodeId);
  return page ? `页面「${page.title}」根容器` : nodeId;
}

export function nodeTitle(doc: DesignDoc, nodeId: string): string {
  const node = doc.nodes[nodeId];
  if (!node) return nodeId;
  const definition = getDefinition(node.componentId);
  if (definition && !node.componentId.startsWith('layout.')) {
    const hint = [node.props.label, node.props.title, node.props.text].find(value => typeof value === 'string' && value.length);
    return hint ? `${definition.title} · ${String(hint).slice(0, 12)}` : definition.title;
  }
  return containerTitle(doc, nodeId);
}

export function nodeInSubtree(doc: DesignDoc, rootNodeId: string, nodeId: string): boolean {
  const walk = (id: string, visit: string[] = []): boolean => {
    const node = doc.nodes[id];
    if (!node || visit.includes(id)) return false;
    return id === nodeId || node.children.some(child => walk(child, [...visit, id]));
  };
  return walk(rootNodeId);
}

export function pageOfNode(doc: DesignDoc, nodeId: string): string | null {
  for (const page of doc.pages) if (nodeInSubtree(doc, page.rootNodeId, nodeId)) return page.id;
  return null;
}
