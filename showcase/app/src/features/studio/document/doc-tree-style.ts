import type { CSSProperties } from 'react';
import type { Device, DocNode, Paint, StylePatch } from './types';
import { resolveStyle } from './styles';

/** Acceptance viewport widths for the doc preview frame. */
export const DEVICE_WIDTHS: Record<Device, number> = { desktop: 1440, tablet: 768, mobile: 375 };
export const DEVICE_LABELS: Record<Device, string> = { desktop: '桌面 1440', tablet: '平板 768', mobile: '手机 375' };

/** Token names become CSS variables the same way StudioPreviewProvider publishes them. */
const cssVar = (name: string) => `var(--pui-${name.replaceAll('.', '-').replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)})`;

export function paintValue(paint: Paint | undefined): string | undefined {
  return paint ? (paint.kind === 'hex' ? paint.value : cssVar(paint.name)) : undefined;
}

const FONT_STACKS: Record<NonNullable<StylePatch['fontFamily']>, string> = {
  ui: 'var(--pui-font-body)', heading: 'var(--pui-font-heading)', mono: 'var(--pui-font-mono)',
};

/** Fixed widths cap to the available space and center; fill spans the parent; auto keeps natural size. */
export function boxStyles(resolved: StylePatch): CSSProperties {
  const box: CSSProperties = {};
  if (resolved.widthMode === 'fixed' && typeof resolved.width === 'number' && resolved.width > 0) {
    box.width = `min(${resolved.width}px, 100%)`;
    box.marginInline = 'auto';
  } else if (resolved.widthMode === 'fill') box.width = '100%';
  return box;
}

/** Gap, padding, radius, paint and typography from the resolved patch; free positions become absolute offsets. */
export function docTreeStyle(node: DocNode, device: Device): CSSProperties {
  const s = resolveStyle(node, device);
  const style: CSSProperties = { ...boxStyles(s) };
  // Free geometry renders at its true size: an oversized free node must stay oversized so
  // clipping diagnostics see real geometry, and a free container must keep its required
  // width/height even when a reset left the numbers without explicit modes.
  const freeContainer = node.componentId === 'layout.free';
  if (freeContainer && typeof s.width === 'number' && s.width > 0) {
    style.width = `${s.width}px`;
    style.marginInline = undefined;
  } else if (s.position === 'free' && s.widthMode === 'fixed' && typeof s.width === 'number' && s.width > 0) {
    style.width = `${s.width}px`;
    style.marginInline = undefined;
  }
  if ((s.heightMode === 'fixed' || freeContainer) && typeof s.height === 'number' && s.height > 0) style.height = `${s.height}px`;
  if (typeof s.gap === 'number') style.gap = `${s.gap}px`;
  if (typeof s.padding === 'number') style.padding = `${s.padding}px`;
  if (typeof s.radius === 'number') style.borderRadius = `${s.radius}px`;
  const color = paintValue(s.color); if (color) style.color = color;
  const background = paintValue(s.background); if (background) style.background = background;
  if (s.fontFamily) style.fontFamily = FONT_STACKS[s.fontFamily];
  if (typeof s.fontSize === 'number') style.fontSize = `${s.fontSize}px`;
  if (typeof s.fontWeight === 'number') style.fontWeight = s.fontWeight;
  // Component controls have their own defaults; pass explicit document typography through them.
  Object.assign(style, {
    ...(color ? { '--dt-color': color } : {}),
    ...(background ? { '--dt-background': background } : {}),
    ...(s.fontFamily ? { '--dt-font-family': FONT_STACKS[s.fontFamily] } : {}),
    ...(s.fontSize ? { '--dt-font-size': `${s.fontSize}px` } : {}),
    ...(s.fontWeight ? { '--dt-font-weight': s.fontWeight } : {}),
  });
  if (s.position === 'free') {
    style.position = 'absolute';
    if (typeof s.x === 'number') style.left = `${s.x}px`;
    if (typeof s.y === 'number') style.top = `${s.y}px`;
  }
  return style;
}

/** Children of flex rows: fill grows into the remaining space instead of starving fixed siblings. */
export function flexItemStyle(node: DocNode, device: Device): CSSProperties {
  const resolved = resolveStyle(node, device);
  if (resolved.widthMode === 'fill') return { flex: '1 1 0%', width: '100%' };
  if (resolved.widthMode === 'fixed' && typeof resolved.width === 'number' && resolved.width > 0) return { flex: '0 0 auto' };
  return {};
}

/**
 * Single-column ratio rows render the main zone first in the DOM, so reading order and keyboard
 * order match the lifted visual order instead of relying on CSS `order`.
 */
export function orderedChildren(node: DocNode, plan: ContainerPlan): number[] {
  const indices = node.children.map((_, index) => index);
  if (plan.mainIndex === null || plan.display !== 'flex') return indices;
  return [plan.mainIndex, ...indices.filter(index => index !== plan.mainIndex)];
}

export type ContainerPlan = {
  kind: 'row' | 'column' | 'grid' | 'free';
  display: 'flex' | 'grid' | 'block';
  flexDirection?: 'row' | 'column';
  gridTemplateColumns?: string;
  /** Main-zone position for ratio rows; on single-column devices the renderer lifts this child first. */
  mainIndex: number | null;
};

const ratioRowProps = (node: DocNode): { ratio: 2 | 3; index: 0 | 1 } | null => {
  const ratio = node.props.mainRatio; const index = node.props.mainIndex;
  if ((ratio === 2 || ratio === 3) && (index === 0 || index === 1)) return { ratio, index };
  return null;
};

/**
 * Device layout rules shared with the M04 generator:
 * plain rows stay horizontal on desktop and stack on tablet/mobile; ratio rows split by fr tracks on
 * desktop (gap deducted by grid) and collapse to one column with the main zone first; grids clamp to
 * two columns on tablet and one on mobile.
 */
export function planContainer(node: DocNode, device: Device): ContainerPlan | null {
  if (node.componentId === 'layout.free') return { kind: 'free', display: 'block', mainIndex: null };
  if (node.componentId === 'layout.column') return { kind: 'column', display: 'flex', flexDirection: 'column', mainIndex: null };
  if (node.componentId === 'layout.row') {
    const main = ratioRowProps(node);
    if (main) {
      if (device === 'desktop') return {
        kind: 'row', display: 'grid', mainIndex: main.index,
        gridTemplateColumns: main.index === 0 ? `${main.ratio}fr 1fr` : `1fr ${main.ratio}fr`,
      };
      return { kind: 'row', display: 'flex', flexDirection: 'column', mainIndex: main.index };
    }
    return { kind: 'row', display: 'flex', flexDirection: device === 'desktop' ? 'row' : 'column', mainIndex: null };
  }
  if (node.componentId === 'layout.grid') {
    const columns = Math.min(4, Math.max(1, Math.round(Number(node.props.columns) || 1)));
    const effective = device === 'mobile' ? 1 : device === 'tablet' ? Math.min(columns, 2) : columns;
    return { kind: 'grid', display: 'grid', gridTemplateColumns: `repeat(${effective}, minmax(0, 1fr))`, mainIndex: null };
  }
  return null;
}
