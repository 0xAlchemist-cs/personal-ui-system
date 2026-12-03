import { it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { CATALOG } from '../gallery/catalog';
import { magicuiEntries } from './catalog';
import { buildComponentPrompt, legacyPromptFacts } from './prompt';
import { loaders } from './preview/loaders';
import intake from './intake.json';

it('S05 reconciles all 113 usable entries against the unchanged 297-source denominator', () => {
  const root = new URL('../../../../../../', import.meta.url);
  const upstream: { paths: string[] } = JSON.parse(readFileSync(new URL('docs/records/component-library/evidence/s00/magicui-paths.json', root), 'utf8'));
  const records = magicuiEntries.map(entry => {
    const row = intake.find(row => row.id === entry.id)!;
    expect(row.status).toBe('verified');
    for (const file of entry.source.files) expect(upstream.paths).toContain(file);
    expect(existsSync(new URL(`showcase/app/public${entry.cover}`, root))).toBe(true);
    for (const file of row.evidence) expect(existsSync(new URL(file, root))).toBe(true);
    const slug = entry.id.split('/')[1];
    const demo = `showcase/app/src/features/studio/library/sources/magicui/${slug}-demo.tsx`;
    expect(existsSync(new URL(demo, root))).toBe(true);
    expect(Object.hasOwn(loaders, entry.id)).toBe(true);
    const prompt = buildComponentPrompt(entry);
    expect(prompt).toContain(entry.source.licenseUrl);
    expect(prompt).toContain(entry.sampleUsage);
    for (const parameter of entry.parameters) expect(prompt).toContain(parameter.example);
    return { id: entry.id, demo, cover: entry.cover, source: entry.source, dependencies: entry.dependencies, parameters: entry.parameters, evidence: row.evidence, prompt };
  });
  const legacy = CATALOG.map(entry => {
    const facts = legacyPromptFacts(entry);
    for (const file of facts.source.files) expect(existsSync(new URL(file, root))).toBe(true);
    expect(facts.parameters.map(p => p.name)).toEqual(entry.fields.map(field => field.key));
    return { id: entry.id, source: facts.source, dependencies: facts.dependencies, prompt: buildComponentPrompt(facts) };
  });
  expect(records).toHaveLength(77);
  expect(legacy).toHaveLength(36);
  expect(new Set([...records, ...legacy].map(row => row.prompt)).size).toBe(113);
  expect(intake).toHaveLength(297);
  expect(intake.filter(row => row.status === 'blocked').map(row => row.id).sort()).toEqual(['magicui/client-tweet-card', 'magicui/tweet-card']);
  expect(intake.filter(row => row.status === 'license-review')).toHaveLength(218);
});
