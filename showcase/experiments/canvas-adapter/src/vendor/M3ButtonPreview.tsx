import type { CSSProperties } from 'react';

/** Frozen boundary for A1's pinned upstream button, not a generic substitute. */
export interface M3ButtonPreviewProps {
  /** Visible button text. */
  label: string;
  /** Disabled runtime interaction; default false. */
  disabled?: boolean;
  /** Preview-mode activation only; edit-mode selection belongs to the adapter. */
  onClick?: () => void;
  /** Resolved design styles supplied by the adapter. */
  style?: CSSProperties;
}

export function M3ButtonPreview(_props: M3ButtonPreviewProps) {
  return <span role="status">M3 upstream button unavailable — A1 integration pending</span>;
}
