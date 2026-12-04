import type { ComponentDefinition, StudioProject } from './types';
import { array, check, keys, object, parseDocument, text, validateCartItem, validateJson } from './validation';

export function createProject(title: string): StudioProject {
  return {
    kind: 'personal-ui-studio', schemaVersion: '1.0', id: crypto.randomUUID(), title,
    purpose: '', targetStack: null, presetId: 'minimal-saas', cart: [],
    pagePlan: { pages: [], assignments: {} }, planConfirmed: false, candidates: [],
    generationHistory: [], workingDoc: null, sourceVariantId: null,
  };
}

/** The only unknown-input boundary. Return independent data, never registry functions. */
export function parseProject(input: unknown, definitions: readonly ComponentDefinition[]): StudioProject {
  const p = 'project';
  validateJson(input, p);
  object(input, p);
  keys(input, ['kind', 'schemaVersion', 'id', 'title', 'purpose', 'targetStack', 'presetId', 'cart', 'pagePlan', 'planConfirmed', 'candidates', 'generationHistory', 'workingDoc', 'sourceVariantId'], p);
  check(input.kind === 'personal-ui-studio', `${p}.kind`, 'expected personal-ui-studio');
  check(input.schemaVersion === '1.0', `${p}.schemaVersion`, 'unsupported version; expected 1.0');
  text(input.id, `${p}.id`, true); text(input.title, `${p}.title`); text(input.purpose, `${p}.purpose`);
  if (input.targetStack !== null) {
    object(input.targetStack, `${p}.targetStack`);
    keys(input.targetStack, ['framework', 'language', 'ui'], `${p}.targetStack`);
    for (const field of ['framework', 'language', 'ui']) text(input.targetStack[field], `${p}.targetStack.${field}`, true);
  }
  check(typeof input.presetId === 'string' && ['minimal-saas', 'developer-editorial', 'enterprise-data'].includes(input.presetId), `${p}.presetId`, 'unknown preset');
  check(typeof input.planConfirmed === 'boolean', `${p}.planConfirmed`, 'expected boolean');
  if (input.sourceVariantId !== null) text(input.sourceVariantId, `${p}.sourceVariantId`, true);
  array(input.cart, `${p}.cart`);
  const cartIds = new Set<string>();
  const sharedCartIds = new Set<string>();
  input.cart.forEach((item, i) => {
    const path = `${p}.cart[${i}]`;
    validateCartItem(item, path, definitions);
    check(!cartIds.has(item.id), `${path}.id`, 'duplicate cart id'); cartIds.add(item.id);
    if (definitions.find(def => def.id === item.componentId)!.roles.some(role => ['header', 'navigation', 'footer'].includes(role))) sharedCartIds.add(item.id);
  });
  object(input.pagePlan, `${p}.pagePlan`); keys(input.pagePlan, ['pages', 'assignments'], `${p}.pagePlan`);
  array(input.pagePlan.pages, `${p}.pagePlan.pages`);
  const pageIds = new Set<string>();
  input.pagePlan.pages.forEach((page, i) => {
    const path = `${p}.pagePlan.pages[${i}]`;
    object(page, path); keys(page, ['id', 'title', 'kind'], path);
    text(page.id, `${path}.id`, true); text(page.title, `${path}.title`);
    check(typeof page.kind === 'string' && ['marketing', 'article', 'listing', 'detail', 'account', 'dashboard'].includes(page.kind), `${path}.kind`, 'unknown page kind');
    check(!pageIds.has(page.id), `${path}.id`, 'duplicate page id'); pageIds.add(page.id);
  });
  object(input.pagePlan.assignments, `${p}.pagePlan.assignments`);
  const assigned = new Set<string>();
  for (const [page, ids] of Object.entries(input.pagePlan.assignments)) {
    const path = `${p}.pagePlan.assignments.${page}`;
    check(pageIds.has(page), path, 'unknown page'); array(ids, path);
    const localIds = new Set<string>();
    ids.forEach((id, i) => {
      text(id, `${path}[${i}]`, true);
      check(cartIds.has(id), `${path}[${i}]`, 'unknown cart item');
      check(!localIds.has(id), `${path}[${i}]`, 'item assigned more than once in page'); localIds.add(id);
      check(!assigned.has(id) || sharedCartIds.has(id), `${path}[${i}]`, 'non-shared item assigned more than once'); assigned.add(id);
    });
  }
  if (input.planConfirmed) check(assigned.size === cartIds.size, `${p}.pagePlan.assignments`, 'confirmed plan must assign every cart item');
  array(input.candidates, `${p}.candidates`);
  const candidateIds = new Set<string>();
  input.candidates.forEach((candidate, i) => {
    const path = `${p}.candidates[${i}]`;
    object(candidate, path); keys(candidate, ['id', 'inputKey', 'seed', 'signature', 'explanation', 'doc'], path);
    for (const field of ['id', 'inputKey', 'signature']) text(candidate[field], `${path}.${field}`, true);
    check(!candidateIds.has(candidate.id as string), `${path}.id`, 'duplicate candidate id'); candidateIds.add(candidate.id as string);
    check(Number.isSafeInteger(candidate.seed), `${path}.seed`, 'expected integer seed');
    array(candidate.explanation, `${path}.explanation`); candidate.explanation.forEach((v, j) => text(v, `${path}.explanation[${j}]`));
    parseDocument(candidate.doc, definitions, `${path}.doc`);
  });
  if (input.workingDoc !== null) parseDocument(input.workingDoc, definitions, `${p}.workingDoc`);
  array(input.generationHistory, `${p}.generationHistory`);
  const historyKeys = new Set<string>();
  input.generationHistory.forEach((entry, i) => {
    const path = `${p}.generationHistory[${i}]`;
    object(entry, path); keys(entry, ['inputKey', 'signatures'], path);
    text(entry.inputKey, `${path}.inputKey`, true);
    check(!historyKeys.has(entry.inputKey), `${path}.inputKey`, 'duplicate input key'); historyKeys.add(entry.inputKey);
    array(entry.signatures, `${path}.signatures`); entry.signatures.forEach((v, j) => text(v, `${path}.signatures[${j}]`, true));
  });
  return structuredClone(input) as unknown as StudioProject;
}
