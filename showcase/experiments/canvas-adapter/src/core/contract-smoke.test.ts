import { expect, it } from 'vitest';
import {
  applyTrialEdit, parseTrialDocument, resolveTrialStyle, serializeTrialDocument,
} from '../contracts';
import type { DesignDoc, DocNode, TrialCore } from '../contracts';
import { trialCore } from './index';

const node: DocNode = {
  id: 'root', componentId: 'layout.column', sourceCartId: null,
  props: {}, children: [], style: {}, overrides: {},
};
const doc: DesignDoc = {
  id: 'smoke', revision: 0, presetId: 'minimal-saas', sourceCart: [],
  pages: [{ id: 'page', title: 'Smoke', kind: 'dashboard', rootNodeId: node.id }],
  nodes: { root: node },
};

it('exposes the frozen injectable port and public entry points', () => {
  const port: TrialCore = trialCore;
  expect(port).toEqual({
    parseTrialDocument, serializeTrialDocument, applyTrialEdit, resolveTrialStyle,
  });
});

it('rejects every unimplemented operation explicitly instead of simulating success', () => {
  expect(() => trialCore.parseTrialDocument(doc)).toThrow('core not implemented: parseTrialDocument');
  expect(() => trialCore.serializeTrialDocument(doc)).toThrow('core not implemented: serializeTrialDocument');
  expect(() => trialCore.applyTrialEdit(doc, { type: 'remove', nodeId: 'root' }))
    .toThrow('core not implemented: applyTrialEdit');
  expect(() => trialCore.resolveTrialStyle(node, 'mobile')).toThrow('core not implemented: resolveTrialStyle');
});
