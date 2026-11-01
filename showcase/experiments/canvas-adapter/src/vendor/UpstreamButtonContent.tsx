// Adapted from lnkiai/m3e-canvas 49378e1; see upstream/inventory.json and LICENSE.
// ButtonContent, specialized to a label-only, normal-weight medium button.
import type { CSSProperties } from 'react';

// lib/tokens.ts BUTTON_SIZES medium entry, unchanged.
const medium = { key: 'm', h: 56, padX: 24, gap: 8, icon: 24, font: 16 } as const;
export function UpstreamButtonContent({ label, style }: { label: string; style?: CSSProperties }) {
  const hasLabel = label.trim().length > 0;
  const m = medium;
  const padX = hasLabel ? m.padX : Math.round((m.h - m.icon) / 2);
  return <span style={{
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    boxSizing: 'border-box', gap: 0, paddingLeft: padX, paddingRight: padX,
    height: '100%', fontSize: style?.fontSize ?? m.font,
    fontWeight: style?.fontWeight ?? 500, letterSpacing: 0.1, whiteSpace: 'nowrap',
    width: '100%',
  }}>{hasLabel && <span>{label}</span>}</span>;
}
export const upstreamMediumHeight = medium.h;
