import type { Device, DocNode, StylePatch } from './types';

export function resolveStyle(node: DocNode, device: Device): StylePatch {
  return { ...node.style, ...node.overrides[device] };
}
