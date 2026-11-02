import { canonicalJson } from '../cart/transitions';
import type { DesignDoc, Json, StylePatch } from '../document/types';
import { getDefinition } from '../gallery/registry';

/** A structural expression, not a file hash; color and instance identity are immaterial. */
export function structuralSignature(doc: DesignDoc): string {
  const structureStyle = (style: StylePatch) => Object.fromEntries(Object.entries(style).filter(([key]) => !['color', 'background'].includes(key)));
  const visit = (id: string): Json => {
    const node = doc.nodes[id]!;
    const fields = getDefinition(node.componentId)!.layoutFields;
    return { component: node.componentId,
      props: Object.fromEntries(fields.filter(key => key in node.props).map(key => [key, node.props[key]!])),
      style: structureStyle(node.style),
      overrides: Object.fromEntries(Object.entries(node.overrides).map(([device, style]) => [device, structureStyle(style)] as const).filter(([, style]) => Object.keys(style).length)),
      children: node.children.map(visit) };
  };
  return canonicalJson(doc.pages.map(page => ({ kind: page.kind, root: visit(page.rootNodeId) })));
}
