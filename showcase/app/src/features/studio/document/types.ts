import type { ReactNode } from 'react';

export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
export type Device = 'desktop' | 'tablet' | 'mobile';
export type LayoutMode = 'row' | 'column' | 'grid' | 'free';
export type PresetId = 'minimal-saas' | 'developer-editorial' | 'enterprise-data';
export type Paint = { kind: 'token'; name: string } | { kind: 'hex'; value: string };
export type StylePatch = {
  widthMode?: 'auto' | 'fill' | 'fixed'; width?: number;
  heightMode?: 'auto' | 'fixed'; height?: number;
  gap?: number; padding?: number; radius?: number;
  fontFamily?: 'ui' | 'heading' | 'mono'; fontSize?: number;
  fontWeight?: 400 | 500 | 600 | 700; color?: Paint; background?: Paint;
  position?: 'flow' | 'free'; x?: number; y?: number;
};
export type DocNode = {
  id: string; componentId: string; sourceCartId: string | null;
  props: Record<string, Json>; children: string[];
  style: StylePatch; overrides: Partial<Record<Device, StylePatch>>;
};
export type PageKind = 'marketing' | 'article' | 'listing' | 'detail' | 'account' | 'dashboard';
export type DesignPage = { id: string; title: string; kind: PageKind; rootNodeId: string };
export type DesignDoc = {
  id: string; revision: number; presetId: PresetId;
  sourceCart: CartItem[];
  pages: DesignPage[]; nodes: Record<string, DocNode>;
};
export type CartItem = {
  id: string; componentId: string; variantId: string; props: Record<string, Json>;
};
export type PagePlan = {
  pages: { id: string; title: string; kind: PageKind }[];
  assignments: Record<string, string[]>;
};
export type Candidate = {
  id: string; inputKey: string; seed: number;
  signature: string; explanation: string[]; doc: DesignDoc;
};
export type StudioProject = {
  kind: 'personal-ui-studio'; schemaVersion: '1.0'; id: string; title: string;
  purpose: string; targetStack: { framework: string; language: string; ui: string } | null;
  presetId: PresetId; cart: CartItem[]; pagePlan: PagePlan;
  planConfirmed: boolean; candidates: Candidate[];
  generationHistory: { inputKey: string; signatures: string[] }[];
  workingDoc: DesignDoc | null; sourceVariantId: string | null;
};

export type ComponentDefinition = {
  id: string; title: string; level: 'primitive' | 'section';
  scenes: ('website' | 'blog' | 'admin' | 'webapp')[];
  roles: ('header' | 'navigation' | 'main' | 'aside' | 'footer' | 'overlay')[];
  supportedPresets: PresetId[]; defaultPageKind: PageKind;
  layoutFields: string[];
  variants: { id: string; title: string; props: Record<string, Json> }[];
  interactions: { id: string; action: string; expected: string }[];
  validateProps: (input: unknown) => Record<string, Json>;
  render: (props: Record<string, Json>, mode: 'edit' | 'preview') => ReactNode;
};

export type EditCommand =
  | { type: 'set-preset'; presetId: PresetId }
  | { type: 'reset-style'; nodeId: string; device: Device | 'base'; keys?: (keyof StylePatch)[] }
  | { type: 'reset-node-style'; nodeId: string }
  | { type: 'set-layout'; nodeId: string; mode: LayoutMode; columns?: number; style?: StylePatch }
  | { type: 'insert-container'; pageId: string; parentId: string; index: number; mode: LayoutMode; columns?: number; style?: StylePatch }
  | { type: 'set-props'; nodeId: string; patch: Record<string, Json> }
  | { type: 'set-style'; nodeId: string; device: Device | 'base'; patch: StylePatch }
  | { type: 'move'; nodeId: string; parentId: string; index: number }
  | { type: 'insert'; pageId: string; parentId: string; index: number; item: CartItem }
  | { type: 'remove'; nodeId: string }
  | { type: 'duplicate'; nodeId: string };

export type ExportScope = 'final' | 'all';
