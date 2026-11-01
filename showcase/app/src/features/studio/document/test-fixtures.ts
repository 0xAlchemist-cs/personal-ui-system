import type { ComponentDefinition, DesignDoc, DocNode, Json, StudioProject } from './types';
import { createProject } from './project';

export const definitions: ComponentDefinition[] = ['button', 'layout.column', 'layout.row', 'layout.grid', 'layout.free'].map<ComponentDefinition>(id => ({
  id, title: id, level: 'primitive', scenes: ['webapp'], roles: ['main'],
  supportedPresets: ['minimal-saas'], defaultPageKind: 'dashboard', layoutFields: [],
  variants: [{ id: 'default', title: 'Default', props: (id === 'button' ? { label: 'Save', data: [1, 2] } : {}) as Record<string, Json> }],
  interactions: [], render: () => null,
  validateProps: (input: unknown) => {
    const props = input as Record<string, Json>;
    if (id === 'button') {
      if (typeof props.label !== 'string') throw new Error('label: expected string');
      if (!Array.isArray(props.data)) throw new Error('data: expected array');
      if (Object.keys(props).some(k => !['label', 'data'].includes(k))) throw new Error('unknown property');
    } else if (Object.keys(props).length) throw new Error('unknown container property');
    return props;
  },
}));
export const item = { id: 'source', componentId: 'button', variantId: 'default', props: { label: 'Save', data: [1, 2] } };
export function node(id: string, children: string[] = []): DocNode {
  return { id, componentId: 'layout.column', sourceCartId: null, props: {}, children, style: {}, overrides: {} };
}
export function document(): DesignDoc {
  return {
    id: 'doc', revision: 0, presetId: 'minimal-saas', sourceCart: [structuredClone(item)],
    pages: [{ id: 'page', title: 'Page', kind: 'dashboard', rootNodeId: 'root' }],
    nodes: { root: node('root', ['left', 'right']), left: node('left', ['button']), right: node('right'),
      button: { ...node('button'), componentId: 'button', sourceCartId: item.id, props: structuredClone(item.props) } },
  };
}
export function project(): StudioProject {
  return { ...createProject('Studio'), cart: [structuredClone(item)], pagePlan: { pages: [{ id: 'page', title: 'Page', kind: 'dashboard' }], assignments: { page: [item.id] } }, planConfirmed: true, workingDoc: document() };
}
