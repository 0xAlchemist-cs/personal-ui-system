// Use the existing quality tool's locked Ajv; this does not install an app dependency.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
const require = createRequire(resolve(process.argv[2], 'package.json'));
const Ajv = require('ajv/dist/2020.js').default;
const schema = JSON.parse(readFileSync(new URL('../../../../showcase/app/src/features/studio/document/studio-project.schema.json', import.meta.url), 'utf8'));
const validate = new Ajv({ strict: true }).compile(schema);
const project = {
  kind: 'personal-ui-studio', schemaVersion: '1.0', id: 'project', title: 'Roundtrip', purpose: '',
  targetStack: null, presetId: 'minimal-saas', cart: [], pagePlan: { pages: [], assignments: {} },
  planConfirmed: false, candidates: [], generationHistory: [], workingDoc: null, sourceVariantId: null,
};
assert.equal(validate(project), true, JSON.stringify(validate.errors));
assert.equal(validate({ ...project, schemaVersion: '2.0' }), false);
assert.equal(validate({ ...project, selectedNode: 'runtime' }), false);
assert.equal(validate({ ...project, targetStack: { framework: 'React', language: 'TypeScript', ui: '' } }), false);
console.log('Draft 2020-12 schema compiled in strict mode; empty 1.0 project accepted and 3 invalid shapes rejected.');
