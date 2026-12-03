import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { CATALOG } from '../gallery/catalog';

const intakePath = new URL('./intake.json', import.meta.url);
const evidenceRoot = new URL('../../../../../../docs/records/component-library/evidence/s00/', import.meta.url);
const metadata = JSON.parse(readFileSync(new URL('public-metadata.json', evidenceRoot), 'utf8'));
const expectedIds: string[] = [
  ...metadata.ui.map((item: { name: string }) => `magicui/${item.name}`),
  ...metadata.categories.filter((c: { name: string }) => c.name !== 'Get Started')
    .flatMap((c: { subcategories: string[] }) => c.subcategories.map(name => `react-bits/${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`)),
];
const rbRegistry = JSON.parse(readFileSync(new URL('react-bits-registry-facts.json', evidenceRoot), 'utf8'));
const categoryNames = new Set(metadata.categories.flatMap((c: { subcategories: string[] }) => c.subcategories).map((name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, '')));
for (const item of rbRegistry.items.filter((i: { name: string }) => i.name.endsWith('-TS-CSS'))) {
  const name = item.name.slice(0, -7);
  if (!categoryNames.has(name.toLowerCase().replace(/[^a-z0-9]/g, ''))) expectedIds.push(`react-bits/${name.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()}`);
}
const sourcePaths = {
  magicui: JSON.parse(readFileSync(new URL('magicui-paths.json', evidenceRoot), 'utf8')),
  'react-bits': JSON.parse(readFileSync(new URL('react-bits-verified-paths.json', evidenceRoot), 'utf8')),
};
const canonicalFiles = new Map<string, string[]>(metadata.ui.map((item: { name: string; files: { path: string }[] }) => [`magicui/${item.name}`, item.files.map(file => `apps/www/registry/${file.path}`)]));
for (const path of sourcePaths['react-bits'].paths as string[]) {
  if (!path.startsWith('src/ts-default/') || !path.endsWith('.tsx')) continue;
  const stem = path.split('/').at(-1)!.slice(0, -4).toLowerCase();
  const id = expectedIds.find(id => id.startsWith('react-bits/') && id.split('/')[1]!.replace(/-/g, '') === stem);
  if (id) canonicalFiles.set(id, [path]);
}
const commits = { magicui: '37ce829f18dd7d0a7219531a4249b664419933ea', 'react-bits': '4dc7b5b7772e1217c8fb8d2a7aa074302180e5b4' };
type Item = { id: string; publicUrl: string; source: { repository: string; commit: string; files: string[]; license: string; licenseUrl: string }; status: string; reason: string; evidence: string[] };
// This audit is the S00 import boundary; no runtime/UI module consumes intake yet.
function validate(items: Item[]) {
  expect(items.map(item => item.id).sort()).toEqual([...expectedIds].sort());
  for (const item of items) {
    const source = item.id.split('/')[0] as keyof typeof commits;
    expect(item.source.commit).toBe(commits[source]);
    expect(item.source.repository).toBe(source === 'magicui' ? 'https://github.com/magicuidesign/magicui' : 'https://github.com/DavidHDev/react-bits');
    expect(item.source.files.length).toBeGreaterThan(0);
    const paths = sourcePaths[source].paths as string[];
    expect(sourcePaths[source].commit).toBe(commits[source]);
    expect(sourcePaths[source].truncated).toBe(false);
    expect(item.source.files).toEqual(canonicalFiles.get(item.id));
    for (const path of item.source.files) expect(paths).toContain(path);
    expect(item.source.license.length).toBeGreaterThan(0);
    expect(item.source.licenseUrl).toBe(`${item.source.repository}/blob/${item.source.commit}/LICENSE.md`);
    expect(['pending', 'license-review', 'integrating', 'verified', 'blocked']).toContain(item.status);
    expect(item.publicUrl).toMatch(/^https:\/\//);
    if (['blocked', 'license-review'].includes(item.status)) expect(item.reason.trim().length).toBeGreaterThan(0);
    if (item.status === 'verified') {
      expect(item.evidence.length).toBeGreaterThan(0);
      for (const path of item.evidence) expect(existsSync(fileURLToPath(new URL(`../../../../../../${path}`, import.meta.url)))).toBe(true);
    }
  }
}
function load(): Item[] { return JSON.parse(readFileSync(intakePath, 'utf8')); }
describe('S00 fixed public intake boundary', () => {
  it('has an intake for every fixed public registry/category item', () => {
    expect(existsSync(intakePath)).toBe(true);
    validate(load());
  });
  it('rejects duplicate IDs and missing public rows', () => {
    const rows = load();
    expect(() => validate([...rows, rows[0]!])).toThrow();
    expect(() => validate(rows.slice(1))).toThrow();
  });
  it('rejects drifting commits and missing license references', () => {
    const rows = load();
    const changed = structuredClone(rows); changed[0]!.source.commit = 'main';
    expect(() => validate(changed)).toThrow();
    const unlicensed = structuredClone(rows); unlicensed[0]!.source.licenseUrl = '';
    expect(() => validate(unlicensed)).toThrow();
  });
  it('rejects verified without evidence and unexplained license blockers', () => {
    const rows = load();
    const missing = structuredClone(rows); missing[0]!.status = 'verified'; missing[0]!.evidence = ['docs/records/component-library/missing-runtime-evidence.md'];
    expect(() => validate(missing)).toThrow();
    const claimed = structuredClone(rows); claimed[0]!.status = 'verified'; claimed[0]!.evidence = [];
    expect(() => validate(claimed)).toThrow();
    const blocked = structuredClone(rows); blocked[0]!.status = 'license-review'; blocked[0]!.reason = '';
    expect(() => validate(blocked)).toThrow();
  });
  it('keeps all 36 existing IDs separate and preserves the frozen catalog correspondence', () => {
    const baseline = JSON.parse(readFileSync(new URL('existing-catalog.json', evidenceRoot), 'utf8'));
    // Compare the serialized catalog against S00, allowing only the two established optional extensions.
    const current = JSON.parse(JSON.stringify(CATALOG)) as typeof CATALOG;
    const normalized = current.map(entry => {
      if (entry.id === 'SiteHeader') {
        expect(entry.fields.slice(1).map(field => [field.key, field.optional, field.pageNavigation])).toEqual([
          ['nav1Label', true, 'label'], ['nav1PageId', true, 'target'],
          ['nav2Label', true, 'label'], ['nav2PageId', true, 'target'],
        ]);
        expect(entry.interactions).toEqual([{ id: 'demo', action: '选择导航或展开菜单', expected: '配置项目页后可在运行预览切页；未配置时切换演示栏目' }]);
        return { ...entry, fields: entry.fields.slice(0, 1), interactions: baseline.find((row: { id: string }) => row.id === entry.id).interactions };
      }
      if (entry.id === 'ArticleList') {
        expect(entry.fields.slice(1).map(field => [field.key, field.optional])).toEqual([
          ['article1Title', true], ['article1Summary', true], ['article2Title', true], ['article2Summary', true], ['article3Title', true], ['article3Summary', true],
        ]);
        expect(entry.purpose).toBe('浏览三篇短文，点击标题查看摘要。');
        return { ...entry, fields: entry.fields.slice(0, 1), purpose: baseline.find((row: { id: string }) => row.id === entry.id).purpose };
      }
      return entry;
    });
    expect(normalized).toEqual(baseline);
    expect(CATALOG).toHaveLength(36);
    expect(load().some(item => CATALOG.some(old => old.id === item.id))).toBe(false);
  });
  it('parses imports without turning code-example strings into package dependencies', () => {
    const text = `import { cn } from '@/lib/utils'; import type { Metadata } from 'next'; const example = 'import X from "@app/(auth)"'; const load = () => import('motion/react');`;
    const parsed = JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL('parse-imports.cjs', evidenceRoot))], { input: JSON.stringify([{ path: 'demo.tsx', text }]), encoding: 'utf8' }));
    expect(parsed[0].imports).toEqual([
      { specifier: '@/lib/utils', typeOnly: false, bindings: ['cn'] },
      { specifier: 'next', typeOnly: true, bindings: ['Metadata'] },
      { specifier: 'motion/react', typeOnly: false, bindings: ['dynamic'] },
    ]);
  });
  it('accounts for every registry record, including the explicitly excluded sound toolkit', () => {
    const scope = JSON.parse(readFileSync(new URL('scope-reconciliation.json', evidenceRoot), 'utf8'));
    const visuals = rbRegistry.items.filter((item: { name: string }) => /-(TS-CSS|TS-TW|JS-CSS|JS-TW)$/.test(item.name));
    expect(rbRegistry.items).toHaveLength(1274);
    expect(new Set(rbRegistry.items.map((item: { name: string }) => item.name)).size).toBe(1274);
    expect(scope['react-bits'].excludedNonvisualSoundRegistryRecords).toHaveLength(402);
    expect(visuals.length + scope['react-bits'].excludedNonvisualSoundRegistryRecords.length).toBe(rbRegistry.items.length);
    expect(scope['react-bits'].excludedNonvisualSoundRegistryRecords.map((item: { registryId: string }) => item.registryId).sort()).toEqual(rbRegistry.items.filter((item: { name: string }) => !/-(TS-CSS|TS-TW|JS-CSS|JS-TW)$/.test(item.name)).map((item: { name: string }) => item.name).sort());
  });
  it('has per-item source/demo closures and concrete dependency facts', () => {
    const facts = JSON.parse(readFileSync(new URL('dependencies.json', evidenceRoot), 'utf8')) as { id: string; sourceFiles: string[]; closureFiles: string[]; demoClosureFiles: string[]; packages: string[]; demoFiles: { files: string[] }[]; unresolvedImports: unknown[]; css: object; cssVars: object }[];
    expect(facts.map(row => row.id).sort()).toEqual([...expectedIds].sort());
    for (const row of facts) {
      const source = row.id.split('/')[0];
      if (source !== 'magicui' && source !== 'react-bits') throw new Error(`Unexpected intake source: ${source}`);
      expect(row.sourceFiles).toEqual(canonicalFiles.get(row.id));
      expect(row.demoFiles.length).toBeGreaterThan(0);
      for (const file of [...row.closureFiles, ...row.demoClosureFiles, ...row.demoFiles.flatMap(demo => demo.files)]) expect(sourcePaths[source].paths).toContain(file);
      expect(row.unresolvedImports).toEqual([]);
    }
    const aurora = facts.find(row => row.id === 'magicui/aurora-text')!;
    expect(aurora.css).toHaveProperty('@keyframes aurora');
    expect(aurora.cssVars).toHaveProperty('theme.animate-aurora');
    expect(facts.find(row => row.id === 'magicui/magic-card')!.packages).not.toContain('next');
    expect(facts.find(row => row.id === 'magicui/confetti')!.packages).toContain('canvas-confetti');
  });
  it('keeps the unresolved fixed React Bits snapshot under license review', () => {
    const rows = load();
    expect(rows.filter(item => item.id.startsWith('react-bits/')).every(item => item.status === 'license-review')).toBe(true);
  });
});
