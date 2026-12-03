import { describe, expect, it } from 'vitest';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { magicuiEntries } from './catalog';
import { buildComponentPrompt, legacyPromptFacts } from './prompt';
import { CATALOG } from '../gallery/catalog';
import { useReducedMotion } from './sources/magicui/use-reduced-motion';
import { cn } from './vendor/magicui/utils';
import b2b from './sources/magicui/expansion-b2b-facts.json';
import b2c from './sources/magicui/expansion-b2c-facts.json';
import b3a from './sources/magicui/expansion-b3a-facts.json';
import b3b from './sources/magicui/expansion-b3b-facts.json';
import b3c from './sources/magicui/expansion-b3c-facts.json';

const scope = [...b2b, ...b2c, ...b3a, ...b3b, ...b3c];
const checks: Record<string, string[]> = {
  'animated-grid-pattern': ['上游无', 'useReducedMotion', 'onAnimationComplete', 'repeat'],
  'smooth-cursor': ['auto', 'previousCursor', 'document.body.style.cursor'],
  pointer: ['空串', 'previousCursor', 'parentElement.style.cursor'],
  'dia-text-reveal': ['shouldPlay', '!startOnView || isInView', '[shouldPlay, once, prefersReducedMotion, sweepPos]'],
  'hero-video-dialog': ['本地适配', 'setIsVideoOpen(false)', 'triggerRef', '同源', '跨源'],
  'text-reveal': ['本库锁定组合', 'Math.max(0, Math.min(1,', 'range[1] > range[0]'],
  'sparkles-text': ['上游', 'sparklesCount === 0', 'cancelAnimationFrame', 'clearInterval'],
  'flickering-grid': ['上游没有paused', 'resize', 'drawGrid'],
  'glyph-matrix': ['上游没有paused', 'draw', 'requestAnimationFrame'],
  particles: ['上游没有paused', 'MousePosition(!paused)', 'targetAlpha'],
  globe: ['上游没有paused', 'toggle(false)', 'mapBaseBrightness', 'globe-and-renderers.patch', 'phenomenon 1.6.0', '/^cobe$/'],
  'icon-cloud': ['apps/www/components/ui/button.tsx', 'canvas.width / rect.width', 'onerror', '目标项目'],
  'floating-3d-particles': ['上游', '空转RAF', 'staticDirty', 'cancelAnimationFrame'],
};

describe('copyable Prompt repair for the exact 32 reviewed entries', () => {
  it.each(scope)('$id exports its actual helper closure rather than private paths only', row => {
    const entry = magicuiEntries.find(entry => entry.id === row.id)!;
    const prompt = buildComponentPrompt(entry);
    if (row.sampleUsage.includes("from './use-reduced-motion'")) {
      expect(prompt).toContain(readFileSync(new URL('./sources/magicui/use-reduced-motion.ts', import.meta.url), 'utf8').replace(/\r\n/g, '\n'));
      expect(prompt).toContain('server snapshot=true');
      expect(prompt).toContain('不直接等同');
    }
    if (row.files.includes('apps/www/lib/utils.ts')) {
      expect(prompt).toContain('仅提取cn');
      expect(prompt).toContain('不要复制Next');
      expect(prompt).toContain(readFileSync(new URL('./vendor/magicui/utils.ts', import.meta.url), 'utf8').replace(/\r\n/g, '\n'));
    }
    for (const word of checks[row.id.split('/')[1]!] ?? []) expect(prompt).toContain(word);
    if (row.id === 'magicui/video-text') expect(entry.dependencies.some(d => d.name.startsWith('motion '))).toBe(false);
    if (row.id === 'magicui/hero-video-dialog' || row.id === 'magicui/icon-cloud') expect(prompt).not.toMatch(/转发预览协议|进入现有预览error协议|必须.*PreviewMessage/);
  });
  it('keeps the supplied hook conservative during SSR and exports the actual minimal cn', () => {
    function Probe() { return createElement('span', null, String(useReducedMotion())); }
    expect(renderToString(createElement(Probe))).toBe('<span>true</span>');
    expect(cn('p-2', false, 'p-4')).toBe('p-4');
  });
  it('audits current 113 Prompts without overwriting the accepted historical S05 evidence', () => {
    const root = new URL('../../../../../../', import.meta.url);
    const previous: { records: { id: string; demo: string; cover: string; evidence: string[]; prompt: string }[]; legacy: { id: string; prompt: string }[] } = JSON.parse(readFileSync(new URL('tests/manual/component-library/s05/collection-audit.json', root), 'utf8'));
    const records = magicuiEntries.map(entry => ({ ...previous.records.find((row: { id: string }) => row.id === entry.id), id: entry.id, source: entry.source, dependencies: entry.dependencies, parameters: entry.parameters, supportFiles: entry.supportFiles ?? [], prompt: buildComponentPrompt(entry) }));
    const legacy = CATALOG.map(entry => ({ id: entry.id, prompt: buildComponentPrompt(legacyPromptFacts(entry)) }));
    const legacyIds = new Set(legacy.map(row => row.id));
    const publicSnapshot = '7d3997447e56de3a1e495fe8efe55bbe8a65f855';
    const reviewed = new Set(scope.map(row => row.id));
    for (const row of [...records, ...legacy]) {
      const old = [...previous.records, ...previous.legacy].find((old: { id: string }) => old.id === row.id)!;
      if (row.id === 'SiteHeader') {
        expect(row.prompt).toContain('nav1PageId');
        expect(row.prompt).toContain('配置项目页后可在运行预览切页');
        expect(row.prompt).toContain(`/blob/${publicSnapshot}/showcase/app/src/features/studio/document/DocTree.tsx`);
      } else if (row.id === 'ArticleList') {
        expect(row.prompt).toContain('article3Summary');
        expect(row.prompt).toContain(`/blob/${publicSnapshot}/showcase/app/src/features/studio/gallery/components/SectionDemo.tsx`);
      } else if (row.id === 'magicui/grid-pattern') {
        expect(row.prompt).toBe(old.prompt.replace(
          '保留 MIT；无第三方媒体素材、账号、后台或网络请求；仅预览与 Prompt，不提供画布或购物车。',
          '保留 MIT；无第三方媒体素材、账号、后台或网络请求。展厅可将同一 SVG 底纹作为浅网格标题区加入页面，编辑标题、说明及 16–80px 网格间距；页面版本使用作用域 CSS，无需载入演示样式。',
        ));
      } else if (!reviewed.has(row.id)) {
        const expected = legacyIds.has(row.id)
          ? old.prompt.replaceAll('9e09f38bd1006a5a8b66a78986db08b40545f54c', publicSnapshot)
          : old.prompt;
        expect(row.prompt, row.id).toBe(expected);
      }
    }
    for (const row of records) for (const file of row.supportFiles) expect(row.prompt).toContain(file.content);
    const coverage = scope.map(row => ({ id: row.id, helper: row.sampleUsage.includes("from './use-reduced-motion'"), cn: row.files.includes('apps/www/lib/utils.ts'), supportPaths: records.find(entry => entry.id === row.id)!.supportFiles.map(file => file.path) }));
    expect(coverage.filter(row => row.helper)).toHaveLength(22);
    expect(coverage.filter(row => row.cn)).toHaveLength(26);
    expect(records).toHaveLength(77); expect(legacy).toHaveLength(36);
    const out = new URL('showcase/app/test-results/prompt-fix/', root);
    mkdirSync(out, { recursive: true });
    writeFileSync(new URL('collection-audit.json', out), JSON.stringify({ baseline: '040678409272e7069aab65ca0a7cbdf279ad8f2b', reviewedCount: 32, helperCount: 22, cnCount: 26, coverage, records, legacy }, null, 2) + '\n');
  });
});
