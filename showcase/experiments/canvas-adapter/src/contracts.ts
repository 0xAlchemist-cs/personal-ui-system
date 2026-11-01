// A0 FROZEN: report interface conflicts to the coordinator before editing.
// Trial subset of docs/superpowers/plans/2026-11-01-ui-studio/contracts.md.
export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
export type Device = 'desktop' | 'tablet' | 'mobile';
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
export type CartItem = {
  id: string; componentId: string; variantId: string; props: Record<string, Json>;
};
export type DesignDoc = {
  id: string; revision: number; presetId: PresetId;
  sourceCart: CartItem[]; pages: DesignPage[]; nodes: Record<string, DocNode>;
};
export type EditCommand =
  | { type: 'set-props'; nodeId: string; patch: Record<string, Json> }
  | { type: 'set-style'; nodeId: string; device: Device | 'base'; patch: StylePatch }
  | { type: 'move'; nodeId: string; parentId: string; index: number }
  | { type: 'insert'; pageId: string; parentId: string; index: number; item: CartItem }
  | { type: 'remove'; nodeId: string }
  | { type: 'duplicate'; nodeId: string };

/** Synchronous injectable port; UI test doubles must be visibly labelled. */
export interface TrialCore {
  parseTrialDocument(input: unknown): DesignDoc;
  serializeTrialDocument(doc: DesignDoc): string;
  applyTrialEdit(doc: DesignDoc, command: EditCommand): DesignDoc;
  resolveTrialStyle(node: DocNode, device: Device): StylePatch;
}

export {
  parseTrialDocument, serializeTrialDocument, applyTrialEdit, resolveTrialStyle,
} from './core/index';
