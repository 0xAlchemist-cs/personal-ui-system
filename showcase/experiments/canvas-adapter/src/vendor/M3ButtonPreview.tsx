import type { CSSProperties } from 'react';
import { UpstreamButtonContent, upstreamMediumHeight } from './UpstreamButtonContent';

/** Frozen A0 boundary. See README.md for exact upstream extraction and omissions. */
export interface M3ButtonPreviewProps {
  label: string;
  disabled?: boolean;
  onClick?: () => void;
  style?: CSSProperties;
}
export function M3ButtonPreview({ label, disabled = false, onClick, style }: M3ButtonPreviewProps) {
  // M3Static -> boxStyle(button) -> variantStyle(filled), with the pinned purple palette.
  // Native button combines the upstream drawing and Preview's accessible hit target.
  return <button type="button" disabled={disabled} onClick={onClick}
    data-upstream="m3e-canvas" style={{
      background: '#6750A4', color: '#FFFFFF', border: 'none',
      height: upstreamMediumHeight, display: 'inline-flex', alignItems: 'center',
      overflow: 'hidden', boxSizing: 'border-box', boxShadow: 'none',
      borderRadius: upstreamMediumHeight / 2, flex: '0 0 auto',
      padding: 0, font: 'inherit', cursor: disabled ? 'default' : 'pointer',
      ...style, opacity: disabled ? 0.38 : style?.opacity,
    }}><UpstreamButtonContent label={label} style={style} /></button>;
}
