import { describe, expect, it } from 'vitest';
import { CATALOG } from '../gallery/catalog';
import { filterEffects, magicuiEntries } from './catalog';
import { buildComponentPrompt, legacyPromptFacts } from './prompt';
import intake from './intake.json';
import { loaders } from './preview/loaders';

describe('library metadata and specific prompts', () => {
  it('intersects keyword, source and effect category', () => {
    expect(filterEffects(magicuiEntries, { keyword: 'magic-card 光', source: 'magicui', category: 'cards' }).map(e => e.id)).toEqual(['magicui/magic-card']);
    expect(filterEffects(magicuiEntries, { keyword: 'magic', source: 'react-bits', category: 'cards' })).toEqual([]);
    const text = filterEffects(magicuiEntries, { keyword: '', source: 'all', category: 'text' });
    expect(text.map(e => e.id)).toContain('magicui/aurora-text');
    expect(text.every(e => e.category === 'text')).toBe(true);
    expect(text.map(e => e.id)).not.toContain('magicui/confetti');
  });
  it('does not merge equal names from different sources', () => {
    const first = magicuiEntries[0]!;
    const entries = [first, { ...first, id: 'react-bits/aurora-text' as const }];
    expect(filterEffects(entries, { keyword: first.title, source: 'all', category: 'all' })).toHaveLength(2);
    expect(new Set(entries.map(e => e.id)).size).toBe(2);
  });
  it('uses the exact frozen source, real demo, dependencies and parameter values', () => {
    expect(magicuiEntries.map(entry => entry.id).sort()).toEqual(Object.keys(loaders).sort());
    for (const entry of magicuiEntries) {
      const row = intake.find(row => row.id === entry.id)!;
      expect(entry.source.commit).toBe(row.source.commit);
      expect(entry.source.files[0]).toBe(row.source.files[0]);
      const prompt = buildComponentPrompt(entry);
      expect(prompt).toContain('37ce829f18dd7d0a7219531a4249b664419933ea');
      for (const file of entry.source.files) expect(prompt).toContain(file);
      for (const parameter of entry.parameters) expect(prompt).toContain(parameter.example);
      expect(prompt).toContain(entry.sampleUsage);
      expect(prompt).toContain(entry.source.licenseUrl);
      expect(prompt).not.toMatch(/install .*latest/);
    }
    expect(buildComponentPrompt(magicuiEntries[2]!)).toContain('manualstart');
  });
  it('covers every legacy item from its current fields, not fabricated props', () => {
    const prompts = CATALOG.map(entry => {
      const facts = legacyPromptFacts(entry);
      expect(facts.parameters.map(p => p.name)).toEqual(entry.fields.map(f => f.key));
      expect(facts.source.commit).toBe(['SiteHeader', 'ArticleList'].includes(entry.id)
        ? '863aa43eb8f3bb64fabf80440014af02c69e3c09'
        : '9e09f38bd1006a5a8b66a78986db08b40545f54c');
      expect(facts.source.repository).toContain('0xAlchemist-cs/personal-ui-system');
      const prompt = buildComponentPrompt(facts);
      for (const field of entry.fields) expect(prompt).toContain(field.optional ? '省略：使用默认行为' : JSON.stringify(entry.defaults[field.key]));
      expect(prompt).toContain(entry.id);
      return prompt;
    });
    expect(prompts).toHaveLength(36);
    expect(new Set(prompts).size).toBe(36);
    expect(legacyPromptFacts(CATALOG.find(e => e.id === 'DatePicker')!).constraints.join(' ')).toContain('defaultPickerValue');
    expect(buildComponentPrompt(legacyPromptFacts(CATALOG[0]!, { label: '新的操作', disabled: true }))).toContain('新的操作');
  });
  it('rejects incomplete provenance at the prompt boundary', () => {
    expect(() => buildComponentPrompt({ ...magicuiEntries[0]!, source: { ...magicuiEntries[0]!.source, files: [] } })).toThrow();
  });
  it('does not invent parameters for a parameterless entry', () => {
    expect(buildComponentPrompt({ ...magicuiEntries[0]!, parameters: [] })).toContain('没有公开参数。');
  });
});
