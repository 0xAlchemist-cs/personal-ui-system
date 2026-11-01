import type { CartItem, DesignDoc, DocNode, StylePatch } from '../contracts';
import manifest from '../../fixture-manifest.json';

export function check(value: unknown, path: string, message: string): asserts value {
  if (!value) throw new Error(`${path}: ${message}`);
}
function object(value: unknown, path: string): asserts value is Record<string, unknown> {
  check(value !== null && typeof value === 'object' && !Array.isArray(value), path, 'expected object');
}
function keys(value: Record<string, unknown>, allowed: string[], path: string) {
  for (const key of Object.keys(value)) check(allowed.includes(key), `${path}.${key}`, 'unknown field');
}
function text(value: unknown, path: string, nonempty = false): asserts value is string {
  check(typeof value === 'string' && (!nonempty || value.length > 0), path, 'expected string' + (nonempty ? ' (nonempty)' : ''));
}
function array(value: unknown, path: string): asserts value is unknown[] {
  check(Array.isArray(value), path, 'expected array');
}
const colors = ['canvas', 'surface', 'elevated', 'text', 'muted', 'border', 'controlBorder', 'accent', 'accentHover', 'onAccent', 'accentSubtle', 'focus', 'success', 'successBackground', 'warning', 'warningBackground', 'error', 'errorBackground'].map(k => `color.${k}`);

export function validateProps(component: string, value: unknown, path: string): asserts value is CartItem['props'] {
  const definition = manifest.components.find(c => c.id === component);
  check(definition, path, `unknown component ${component}`);
  object(value, path);
  keys(value, Object.keys(definition.props), path);
  for (const [field, type] of Object.entries(definition.props)) {
    const v = value[field];
    const p = `${path}.${field}`;
    if (type === 'string') text(v, p);
    else if (type === 'boolean') check(typeof v === 'boolean', p, 'expected boolean');
    else if (field === 'columns') check(Number.isInteger(v) && Number(v) >= 1 && Number(v) <= 4, p, 'expected integer 1..4');
    else if (field === 'size') check(typeof v === 'string' && ['small', 'default', 'large'].includes(v), p, 'unknown size');
    else if (field === 'items') {
      array(v, p);
      check(v.length > 0, p, 'expected at least one tab');
      const seen = new Set<string>();
      v.forEach((tab, i) => {
        const t = `${p}[${i}]`;
        object(tab, t); keys(tab, ['key', 'label', 'content'], t);
        text(tab.key, `${t}.key`, true); text(tab.label, `${t}.label`); text(tab.content, `${t}.content`);
        check(!seen.has(tab.key), `${t}.key`, 'duplicate key'); seen.add(tab.key);
      });
      check(typeof value.initialActiveKey === 'string' && seen.has(value.initialActiveKey), `${path}.initialActiveKey`, 'must reference an item key');
    }
  }
}
export function validateStyle(value: unknown, path: string): asserts value is StylePatch {
  object(value, path);
  const enums: Record<string, readonly unknown[]> = { widthMode: ['auto', 'fill', 'fixed'], heightMode: ['auto', 'fixed'], fontFamily: ['ui', 'heading', 'mono'], fontWeight: [400, 500, 600, 700], position: ['flow', 'free'] };
  const ranges: Record<string, [number, number]> = { width: [Number.MIN_VALUE, Infinity], height: [Number.MIN_VALUE, Infinity], gap: [0, 96], padding: [0, 96], radius: [0, 48], fontSize: [12, 96], x: [-Infinity, Infinity], y: [-Infinity, Infinity] };
  keys(value, [...Object.keys(enums), ...Object.keys(ranges), 'color', 'background'], path);
  for (const [key, v] of Object.entries(value)) {
    const p = `${path}.${key}`;
    if (enums[key]) check(enums[key].includes(v), p, 'invalid option');
    else if (ranges[key]) {
      const [min, max] = ranges[key];
      check(typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max, p, `expected finite number in ${min}..${max}`);
    } else {
      object(v, p);
      if (v.kind === 'hex') { keys(v, ['kind', 'value'], p); check(typeof v.value === 'string' && /^#[\da-f]{6}$/i.test(v.value), p, 'expected #RRGGBB'); }
      else { keys(v, ['kind', 'name'], p); check(v.kind === 'token' && typeof v.name === 'string' && colors.includes(v.name), p, 'expected known semantic color token'); }
    }
  }
}
export function validateNodeStyles(node: DocNode, path: string) {
  for (const device of ['base', 'desktop', 'tablet', 'mobile'] as const) {
    const style = device === 'base' ? node.style : { ...node.style, ...node.overrides[device] };
    for (const axis of ['width', 'height'] as const) {
      if (style[`${axis}Mode`] === 'fixed' || node.componentId === 'layout.free') {
        check(typeof style[axis] === 'number' && style[axis]! > 0, `${path}.${device}.${axis}`, 'fixed/free dimension must be positive');
      }
    }
  }
}
export function validateCartItem(value: unknown, path: string): asserts value is CartItem {
  object(value, path); keys(value, ['id', 'componentId', 'variantId', 'props'], path);
  text(value.id, `${path}.id`, true); text(value.componentId, `${path}.componentId`, true); text(value.variantId, `${path}.variantId`, true);
  check(!value.componentId.startsWith('layout.'), `${path}.componentId`, 'internal containers are not cart entries');
  validateProps(value.componentId, value.props, `${path}.props`);
}
export function parseDocument(input: unknown): DesignDoc {
  const p = 'document';
  object(input, p); keys(input, ['id', 'revision', 'presetId', 'sourceCart', 'pages', 'nodes'], p);
  text(input.id, `${p}.id`, true);
  check(Number.isInteger(input.revision) && Number(input.revision) >= 0, `${p}.revision`, 'expected nonnegative integer');
  check(typeof input.presetId === 'string' && ['minimal-saas', 'developer-editorial', 'enterprise-data'].includes(input.presetId), `${p}.presetId`, 'unknown preset');
  array(input.sourceCart, `${p}.sourceCart`);
  const sources = new Map<string, CartItem>();
  input.sourceCart.forEach((item, i) => {
    const path = `${p}.sourceCart[${i}]`; validateCartItem(item, path);
    check(!sources.has(item.id), `${path}.id`, 'duplicate source id'); sources.set(item.id, item);
  });
  object(input.nodes, `${p}.nodes`);
  for (const [id, node] of Object.entries(input.nodes)) {
    const path = `${p}.nodes.${id}`;
    object(node, path); keys(node, ['id', 'componentId', 'sourceCartId', 'props', 'children', 'style', 'overrides'], path);
    check(id.length > 0 && node.id === id, `${path}.id`, 'must match node key');
    text(node.componentId, `${path}.componentId`, true);
    validateProps(node.componentId, node.props, `${path}.props`);
    array(node.children, `${path}.children`); node.children.forEach((child, i) => text(child, `${path}.children[${i}]`, true));
    const layout = node.componentId.startsWith('layout.');
    if (layout) check(node.sourceCartId === null, `${path}.sourceCartId`, 'container source must be null');
    else {
      text(node.sourceCartId, `${path}.sourceCartId`, true);
      check(sources.get(node.sourceCartId)?.componentId === node.componentId, `${path}.sourceCartId`, 'missing or mismatched source');
      check(node.children.length === 0, `${path}.children`, 'leaf cannot contain children');
    }
    validateStyle(node.style, `${path}.style`); object(node.overrides, `${path}.overrides`);
    keys(node.overrides, ['desktop', 'tablet', 'mobile'], `${path}.overrides`);
    for (const [device, style] of Object.entries(node.overrides)) validateStyle(style, `${path}.overrides.${device}`);
    validateNodeStyles(node as unknown as DocNode, path);
  }
  array(input.pages, `${p}.pages`);
  const pageIds = new Set<string>();
  input.pages.forEach((page, i) => {
    const path = `${p}.pages[${i}]`;
    object(page, path); keys(page, ['id', 'title', 'kind', 'rootNodeId'], path);
    text(page.id, `${path}.id`, true); text(page.title, `${path}.title`); text(page.rootNodeId, `${path}.rootNodeId`, true);
    check(!pageIds.has(page.id), `${path}.id`, 'duplicate page id'); pageIds.add(page.id);
    check(typeof page.kind === 'string' && ['marketing', 'article', 'listing', 'detail', 'account', 'dashboard'].includes(page.kind), `${path}.kind`, 'unknown kind');
  });
  // Shape validation is finished; traverse once to check graph references and ownership.
  const doc = input as unknown as DesignDoc;
  const visited = new Set<string>();
  const visit = (id: string, path: string) => {
    const node = doc.nodes[id];
    check(node, path, `unknown node ${id}`);
    check(!visited.has(id), path, `cycle or multiple parents for ${id}`); visited.add(id);
    node.children.forEach((child, i) => visit(child, `${p}.nodes.${id}.children[${i}]`));
  };
  doc.pages.forEach((page, i) => {
    const path = `${p}.pages[${i}].rootNodeId`;
    check(doc.nodes[page.rootNodeId]?.componentId.startsWith('layout.'), path, 'expected root container');
    visit(page.rootNodeId, path);
  });
  for (const id of Object.keys(doc.nodes)) check(visited.has(id), `${p}.nodes.${id}`, 'orphan node');
  return structuredClone(doc);
}
