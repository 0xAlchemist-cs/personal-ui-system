import type { DesignDoc, Device, DocNode, EditCommand, StylePatch, TrialCore } from '../contracts';

export function parseTrialDocument(_input: unknown): DesignDoc {
  throw new Error('core not implemented: parseTrialDocument');
}
export function serializeTrialDocument(_doc: DesignDoc): string {
  throw new Error('core not implemented: serializeTrialDocument');
}
export function applyTrialEdit(_doc: DesignDoc, _command: EditCommand): DesignDoc {
  throw new Error('core not implemented: applyTrialEdit');
}
export function resolveTrialStyle(_node: DocNode, _device: Device): StylePatch {
  throw new Error('core not implemented: resolveTrialStyle');
}

export const trialCore: TrialCore = {
  parseTrialDocument, serializeTrialDocument, applyTrialEdit, resolveTrialStyle,
};
