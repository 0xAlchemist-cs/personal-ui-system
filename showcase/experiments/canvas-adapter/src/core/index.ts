import type { DesignDoc, Device, DocNode, EditCommand, Json, StylePatch, TrialCore } from '../contracts';
import { validateProps, validateStyle, validateNodeStyles, parseDocument, validateCartItem, check } from './parse';

export const parseTrialDocument = parseDocument;
export function serializeTrialDocument(doc: DesignDoc): string {
  return JSON.stringify(doc, null, 2);
}
export function resolveTrialStyle(node: DocNode, device: Device): StylePatch {
  return { ...node.style, ...node.overrides[device] };
}
export function applyTrialEdit(doc: DesignDoc, command: EditCommand): DesignDoc {
  const path = `command.${command.type}`;
  const current = command.type === 'insert' ? undefined : doc.nodes[command.nodeId];
  if (command.type !== 'insert') check(current, `${path}.nodeId`, 'unknown node');
  const isRoot = (id: string) => doc.pages.some(p => p.rootNodeId === id);
  const parentOf = (id: string) => Object.values(doc.nodes).find(n => n.children.includes(id));
  const descendants = (id: string): string[] => [id, ...doc.nodes[id]!.children.flatMap(descendants)];
  const nodes = { ...doc.nodes };
  let sourceCart = doc.sourceCart;
  switch (command.type) {
    case 'set-props': {
      const props = { ...current!.props, ...command.patch };
      validateProps(current!.componentId, props, `${path}.patch`);
      nodes[current!.id] = { ...current!, props: structuredClone(props) };
      break;
    }
    case 'set-style': {
      check(['base', 'desktop', 'tablet', 'mobile'].includes(command.device), `${path}.device`, 'unknown device');
      validateStyle(command.patch, `${path}.patch`);
      const node = command.device === 'base'
        ? { ...current!, style: { ...current!.style, ...command.patch } }
        : { ...current!, overrides: { ...current!.overrides, [command.device]: { ...current!.overrides[command.device], ...command.patch } } };
      validateNodeStyles(node, path);
      nodes[node.id] = structuredClone(node);
      break;
    }
    case 'move':
    case 'insert': {
      const parent = doc.nodes[command.parentId];
      check(parent && parent.componentId.startsWith('layout.'), `${path}.parentId`, 'expected container');
      let children = [...parent.children];
      let id: string;
      if (command.type === 'move') {
        check(!isRoot(command.nodeId), `${path}.nodeId`, 'cannot move page root');
        check(!descendants(command.nodeId).includes(parent.id), `${path}.parentId`, 'cannot move into self or descendant');
        const previous = parentOf(command.nodeId)!;
        nodes[previous.id] = { ...previous, children: previous.children.filter(c => c !== command.nodeId) };
        if (previous.id === parent.id) children = nodes[parent.id]!.children;
        id = command.nodeId;
      } else {
        const page = doc.pages.find(p => p.id === command.pageId);
        check(page && descendants(page.rootNodeId).includes(parent.id), `${path}.pageId`, 'parent must belong to page');
        validateCartItem(command.item, `${path}.item`);
        const existing = sourceCart.find(i => i.id === command.item.id);
        // JSON object field order is not part of a source snapshot; array order is.
        const sameValue = (left: Json, right: Json): boolean => {
          if (left === right) return true;
          if (left === null || right === null || typeof left !== 'object' || typeof right !== 'object') return false;
          if (Array.isArray(left)) return Array.isArray(right) && left.length === right.length && left.every((value, i) => sameValue(value, right[i]!));
          if (Array.isArray(right)) return false;
          return Object.keys(left).length === Object.keys(right).length && Object.entries(left).every(([key, value]) => Object.hasOwn(right, key) && sameValue(value, right[key]!));
        };
        check(!existing || sameValue(existing, command.item), `${path}.item.id`, 'conflicting source snapshot');
        if (!existing) sourceCart = [...sourceCart, structuredClone(command.item)];
        id = `${command.item.id}-node`;
        for (let suffix = 2; Object.hasOwn(nodes, id); suffix++) id = `${command.item.id}-node-${suffix}`;
        nodes[id] = { id, componentId: command.item.componentId, sourceCartId: command.item.id, props: structuredClone(command.item.props), children: [], style: {}, overrides: {} };
      }
      check(Number.isInteger(command.index) && command.index >= 0 && command.index <= children.length, `${path}.index`, 'outside child list (after removal for same-parent move)');
      children.splice(command.index, 0, id);
      nodes[parent.id] = { ...parent, children };
      break;
    }
    case 'remove': {
      check(!isRoot(command.nodeId), `${path}.nodeId`, 'cannot remove page root');
      const parent = parentOf(command.nodeId)!;
      nodes[parent.id] = { ...parent, children: parent.children.filter(id => id !== command.nodeId) };
      for (const id of descendants(command.nodeId)) delete nodes[id];
      break;
    }
    case 'duplicate': {
      check(!isRoot(command.nodeId), `${path}.nodeId`, 'cannot duplicate page root');
      const copy = (id: string): string => {
        let nextId = `${id}-copy`;
        for (let suffix = 2; Object.hasOwn(nodes, nextId); suffix++) nextId = `${id}-copy-${suffix}`;
        const original = doc.nodes[id]!;
        nodes[nextId] = { ...structuredClone(original), id: nextId, children: [] };
        nodes[nextId]!.children = original.children.map(copy);
        return nextId;
      };
      const id = copy(command.nodeId);
      const parent = parentOf(command.nodeId)!;
      const children = [...parent.children];
      children.splice(children.indexOf(command.nodeId) + 1, 0, id);
      nodes[parent.id] = { ...parent, children };
      break;
    }
  }
  return { ...doc, revision: doc.revision + 1, nodes, sourceCart };
}
export const trialCore: TrialCore = { parseTrialDocument, serializeTrialDocument, applyTrialEdit, resolveTrialStyle };
