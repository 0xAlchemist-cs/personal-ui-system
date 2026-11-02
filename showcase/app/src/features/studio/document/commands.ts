import type { DesignDoc, DocNode, EditCommand, Json } from './types';
import { check, containers, validateNodeStyles, validateStyle } from './validation';

export function applyEdit(doc: DesignDoc, command: EditCommand): DesignDoc {
  const path = `command.${command.type}`;
  if (command.type === 'set-preset') {
    check(['minimal-saas', 'developer-editorial', 'enterprise-data'].includes(command.presetId), `${path}.presetId`, 'unknown preset');
    return { ...doc, presetId: command.presetId, revision: doc.revision + 1 };
  }
  const current = 'nodeId' in command ? doc.nodes[command.nodeId] : undefined;
  if ('nodeId' in command) check(current, `${path}.nodeId`, 'unknown node');
  const isRoot = (id: string) => doc.pages.some(p => p.rootNodeId === id);
  const parentOf = (id: string) => Object.values(doc.nodes).find(n => n.children.includes(id));
  const descendants = (id: string): string[] => [id, ...doc.nodes[id]!.children.flatMap(descendants)];
  const nodes = { ...doc.nodes };
  let sourceCart = doc.sourceCart;
  switch (command.type) {
    case 'reset-style': {
      const node = structuredClone(current!);
      const style = command.device === 'base' ? node.style : node.overrides[command.device];
      if (style) {
        for (const key of command.keys ?? Object.keys(style) as (keyof typeof style)[]) delete style[key];
        if (command.device !== 'base' && !Object.keys(style).length) delete node.overrides[command.device];
      }
      validateNodeStyles(node, path);
      nodes[node.id] = node;
      break;
    }
    case 'reset-node-style': {
      const style = current!.componentId === 'layout.free' ? { width: current!.style.width!, height: current!.style.height! } : {};
      nodes[current!.id] = { ...current!, style, overrides: {} };
      break;
    }
    case 'set-layout': {
      check(containers.includes(current!.componentId), `${path}.nodeId`, 'expected container');
      check(['row', 'column', 'grid', 'free'].includes(command.mode), `${path}.mode`, 'unknown layout');
      if (command.mode === 'grid') check(Number.isInteger(command.columns ?? 2) && (command.columns ?? 2) >= 1 && (command.columns ?? 2) <= 4, `${path}.columns`, 'expected 1..4 columns');
      if (command.style) validateStyle(command.style, `${path}.style`);
      const node: DocNode = { ...current!, componentId: `layout.${command.mode}`, props: command.mode === 'grid' ? { columns: command.columns ?? 2 } : {}, style: { ...current!.style, ...command.style } };
      validateNodeStyles(node, path);
      nodes[node.id] = structuredClone(node);
      break;
    }
    case 'set-props': {
      const props = { ...current!.props, ...command.patch };
      nodes[current!.id] = { ...current!, props: structuredClone(props) };
      break;
    }
    case 'set-style': {
      validateStyle(command.patch, `${path}.patch`);
      const node = command.device === 'base'
        ? { ...current!, style: { ...current!.style, ...command.patch } }
        : { ...current!, overrides: { ...current!.overrides, [command.device]: { ...current!.overrides[command.device], ...command.patch } } };
      validateNodeStyles(node, path);
      nodes[node.id] = structuredClone(node);
      break;
    }
    case 'move':
    case 'insert-container':
    case 'insert': {
      const parent = doc.nodes[command.parentId];
      check(parent && containers.includes(parent.componentId), `${path}.parentId`, 'expected container');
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
        if (command.type === 'insert-container') {
          check(['row', 'column', 'grid', 'free'].includes(command.mode), `${path}.mode`, 'unknown layout');
          if (command.mode === 'grid') check(Number.isInteger(command.columns ?? 2) && (command.columns ?? 2) >= 1 && (command.columns ?? 2) <= 4, `${path}.columns`, 'expected 1..4 columns');
          validateStyle(command.style ?? {}, `${path}.style`);
          id = `${parent.id}-container`;
          for (let suffix = 2; Object.hasOwn(nodes, id); suffix++) id = `${parent.id}-container-${suffix}`;
          const node: DocNode = { id, componentId: `layout.${command.mode}`, sourceCartId: null, props: command.mode === 'grid' ? { columns: command.columns ?? 2 } : {}, children: [], style: structuredClone(command.style ?? {}), overrides: {} };
          validateNodeStyles(node, path);
          nodes[id] = node;
        } else {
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

/** A completed compound gesture is one revision; failed operations never escape. */
export function applyEdits(doc: DesignDoc, commands: readonly EditCommand[]): DesignDoc {
  if (!commands.length) return doc;
  let next = doc;
  for (const command of commands) next = applyEdit(next, command);
  return { ...next, revision: doc.revision + 1 };
}

/** Session-only history: submit one command on drag completion, never per pointer event. */
export type EditHistory = { past: DesignDoc[]; present: DesignDoc; future: DesignDoc[] };
export function createHistory(doc: DesignDoc): EditHistory {
  return { past: [], present: doc, future: [] };
}
export function execute(history: EditHistory, command: EditCommand): EditHistory {
  const present = applyEdit(history.present, command);
  return { past: [...history.past, history.present].slice(-100), present, future: [] };
}
export function executeBatch(history: EditHistory, commands: readonly EditCommand[]): EditHistory {
  if (!commands.length) return history;
  const present = applyEdits(history.present, commands);
  return { past: [...history.past, history.present].slice(-100), present, future: [] };
}
export function undo(history: EditHistory): EditHistory {
  const present = history.past.at(-1);
  if (!present) return history;
  return { past: history.past.slice(0, -1), present, future: [history.present, ...history.future] };
}
export function redo(history: EditHistory): EditHistory {
  const present = history.future[0];
  if (!present) return history;
  return { past: [...history.past, history.present].slice(-100), present, future: history.future.slice(1) };
}
