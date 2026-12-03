import type { ComponentDefinition, Json } from '../document/types';
import { PAGE_CATALOG, PRESETS, gridPatternBlock, COSS_PAGE_CATALOG } from './catalog';
import type { Field } from './catalog';
import { PrimitiveDemo } from './components/PrimitiveDemo';
import { SectionDemo } from './components/SectionDemo';
import { CossPageComponent } from './CossPageComponent';
import { GridPatternBlock } from './components/GridPatternBlock';

function parseProps(id: string, fields: Field[], input: unknown): Record<string, Json> {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) throw new Error(`${id}: expected props object`);
  const record = input as Record<string, unknown>;
  for (const key of Object.keys(record)) if (!fields.some(field => field.key === key)) throw new Error(`${id}.${key}: unknown field`);
  const parsed: Record<string, Json> = {};
  for (const field of fields) {
    const value = record[field.key];
    if (value === undefined && field.optional) continue;
    if (typeof value !== field.type) throw new Error(`${id}.${field.key}: expected ${field.type}`);
    if (field.options && !field.options.includes(value as string)) throw new Error(`${id}.${field.key}: invalid option`);
    if (typeof value === 'number' && (!Number.isFinite(value) || !Number.isInteger(value) || value < field.min! || value > field.max!)) throw new Error(`${id}.${field.key}: expected integer ${field.min}–${field.max}`);
    parsed[field.key] = value as Json;
  }
  return parsed;
}

export const PUBLIC_COMPONENTS: readonly ComponentDefinition[] = PAGE_CATALOG.map(item => {
  const variants = [{ id: 'default', title: '默认', props: parseProps(item.id, item.fields, item.defaults) }];
  if (item.id === 'Hero') variants.push({ id: 'stack', title: '单列介绍', props: { ...item.defaults, composition: 'stack' } });
  if (item.id === 'Button') variants.push({ id: 'disabled', title: '禁用', props: { ...item.defaults, disabled: true } });
  return {
    id: item.id, title: item.title, level: item.level, scenes: item.scenes, roles: item.roles,
    supportedPresets: [...PRESETS], defaultPageKind: item.page, layoutFields: item.layoutFields,
    variants, interactions: item.interactions,
    validateProps: input => parseProps(item.id, item.fields, input),
    render: (props, mode) => <div className="sg-renderer" inert={mode === 'edit'} data-component={item.id}>
      {item.id === gridPatternBlock.id ? <GridPatternBlock props={props} /> : COSS_PAGE_CATALOG.includes(item) ? <CossPageComponent id={item.id} props={props} /> : item.level === 'primitive' ? <PrimitiveDemo id={item.id} props={props} /> : <SectionDemo id={item.id} props={props} />}
    </div>,
  };
});

export const LAYOUT_COMPONENTS: readonly ComponentDefinition[] = ['row', 'column', 'grid', 'free'].map((kind): ComponentDefinition => ({
  id: `layout.${kind}`, title: `${kind} 容器`, level: 'section', scenes: ['website', 'blog', 'admin', 'webapp'],
  roles: ['main'], supportedPresets: [...PRESETS], defaultPageKind: 'detail', layoutFields: kind === 'grid' ? ['columns'] : kind === 'row' ? ['mainRatio', 'mainIndex'] : [],
  variants: [{ id: 'default', title: '默认容器', props: kind === 'grid' ? { columns: 2 } : {} }], interactions: [],
  validateProps: input => {
    if (kind !== 'row') return parseProps(`layout.${kind}`, kind === 'grid' ? [{ key: 'columns', label: '列数', type: 'number', min: 1, max: 4 }] : [], input);
    if (input === null || typeof input !== 'object' || Array.isArray(input)) throw new Error('layout.row: expected props object');
    const props = input as Record<string, Json>;
    for (const key of Object.keys(props)) if (!['mainRatio', 'mainIndex'].includes(key)) throw new Error(`layout.row.${key}: unknown field`);
    if (props.mainRatio === undefined && props.mainIndex === undefined) return {};
    if (![2, 3].includes(props.mainRatio as number) || ![0, 1].includes(props.mainIndex as number)) throw new Error('layout.row: expected mainRatio 2|3 and mainIndex 0|1 together');
    return { mainRatio: props.mainRatio!, mainIndex: props.mainIndex! };
  },
  render: props => <div className={`sg-layout sg-layout--${kind}`} style={{ display: kind === 'grid' ? 'grid' : 'flex', flexDirection: kind === 'column' ? 'column' : 'row', gridTemplateColumns: kind === 'grid' ? `repeat(${props.columns}, minmax(0, 1fr))` : undefined, position: kind === 'free' ? 'relative' : undefined }} />,
}));

// Includes parseable internal containers, separate from page components.
export const COMPONENTS: readonly ComponentDefinition[] = [...PUBLIC_COMPONENTS, ...LAYOUT_COMPONENTS];
export function getDefinition(componentId: string): ComponentDefinition | undefined {
  return COMPONENTS.find(item => item.id === componentId);
}
