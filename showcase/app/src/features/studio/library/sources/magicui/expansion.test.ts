import { describe, it, expect } from 'vitest';
import { expansionEntries } from './expansion-metadata';
import { loaders } from '../../preview/loaders';
import { buildComponentPrompt } from '../../prompt';
import intake from '../../intake.json';
import { magicuiEntries } from '../../catalog';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Prompt samples use canonical LF regardless of the Windows checkout setting.
const demoText = (slug: string) => readFileSync(new URL(`./${slug}-demo.tsx`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

describe('S03 frozen batch integration', () => {
  it('reconciles the frozen 79 with 77 evidenced previews and two deferred Tweets', () => {
    const rows = intake.filter(row => row.id.startsWith('magicui/'));
    const verified = rows.filter(row => row.status === 'verified');
    expect(rows).toHaveLength(79);
    expect(verified).toHaveLength(77);
    expect(rows.filter(row => row.status === 'blocked').map(row => row.id).sort()).toEqual(['magicui/client-tweet-card', 'magicui/tweet-card']);
    expect(new Set(rows.map(row => row.id)).size).toBe(79);
    expect(magicuiEntries.map(entry => entry.id).sort()).toEqual(verified.map(row => row.id).sort());
    expect(Object.keys(loaders).sort()).toEqual(verified.map(row => row.id).sort());
    for (const entry of magicuiEntries) {
      const row = verified.find(row => row.id === entry.id)!;
      expect(row.evidence.length).toBeGreaterThan(0);
      for (const evidence of row.evidence) expect(existsSync(fileURLToPath(new URL(`../../../../../../../../${evidence}`, import.meta.url)))).toBe(true);
      expect(buildComponentPrompt(entry)).toContain('37ce829f18dd7d0a7219531a4249b664419933ea');
      expect(existsSync(fileURLToPath(new URL(`../../../../../../public${entry.cover}`, import.meta.url)))).toBe(true);
    }
  });
  it('B3c supplies the final four frozen non-Tweet public IDs', () => {
    for (const slug of ['retro-grid','icon-cloud','floating-3d-particles','dither-field']) {
      const entry = expansionEntries.find(entry => entry.id === `magicui/${slug}`)!;
      expect(entry).toBeDefined();
      expect(Object.hasOwn(loaders, entry.id)).toBe(true);
      expect(entry.sampleUsage).toBe(demoText(slug));
    }
  });
  it('B3b supplies four real canvas and WebGL entries', () => {
    for (const slug of ['flickering-grid','glyph-matrix','particles','globe']) {
      const entry = expansionEntries.find(entry => entry.id === `magicui/${slug}`)!;
      expect(entry).toBeDefined();
      expect(Object.hasOwn(loaders, entry.id)).toBe(true);
      expect(entry.sampleUsage).toBe(demoText(slug));
    }
  });
  it('B3a supplies four real device/media entries, not blank frame placeholders', () => {
    for (const slug of ['android','safari','iphone','video-text']) {
      const entry = expansionEntries.find(entry => entry.id === `magicui/${slug}`)!;
      expect(entry).toBeDefined();
      expect(Object.hasOwn(loaders, entry.id)).toBe(true);
      expect(entry.sampleUsage).toBe(demoText(slug));
    }
  });
  it('B2c keeps all ten remaining motion IDs with independent real demos', () => {
    for (const slug of ['hero-video-dialog','dock','animated-beam','highlighter','terminal','sparkles-text','text-animate','text-reveal','dia-text-reveal','scroll-based-velocity']) {
      const entry = expansionEntries.find(entry => entry.id === `magicui/${slug}`)!;
      expect(entry).toBeDefined();
      expect(Object.hasOwn(loaders, entry.id)).toBe(true);
      expect(entry.sampleUsage).toBe(demoText(slug));
    }
  });
  it('B2b supplies ten background, cursor and layout motion entries', () => {
    for (const slug of ['scroll-progress','dot-pattern','border-beam','light-rays','warp-background','pointer','lens','smooth-cursor','animated-list','animated-grid-pattern']) {
      const entry = expansionEntries.find(entry => entry.id === `magicui/${slug}`)!;
      expect(entry).toBeDefined();
      expect(Object.hasOwn(loaders, entry.id)).toBe(true);
      expect(entry.sampleUsage).toBe(demoText(slug));
    }
  });
  it('B2a supplies ten independent motion/text loaders with exact demo facts', () => {
    for (const slug of ['word-rotate', 'number-ticker', 'blur-fade', 'shiny-button', 'typing-animation', 'hyper-text', 'line-shadow-text', 'text-3d-flip', 'spinning-text', 'comic-text']) {
      const entry = expansionEntries.find(entry => entry.id === `magicui/${slug}`)!;
      expect(entry).toBeDefined();
      expect(Object.hasOwn(loaders, entry.id)).toBe(true);
      expect(entry.sampleUsage).toBe(demoText(slug));
      expect(buildComponentPrompt(entry)).toContain('37ce829f18dd7d0a7219531a4249b664419933ea');
    }
  });
  it('B1b supplies all remaining 16 CSS/React public IDs', () => {
    const slugs = ['animated-circular-progress-bar', 'animated-theme-toggler', 'avatar-circles', 'backlight', 'bento-grid', 'code-comparison', 'cool-mode', 'dotted-map', 'file-tree', 'glare-hover', 'interactive-hover-button', 'marquee', 'morphing-text', 'orbiting-circles', 'pixel-image', 'progressive-blur'];
    for (const slug of slugs) {
      const entry = expansionEntries.find(entry => entry.id === `magicui/${slug}`)!;
      expect(entry).toBeDefined();
      expect(Object.hasOwn(loaders, entry.id)).toBe(true);
      expect(entry.source.commit).toBe('37ce829f18dd7d0a7219531a4249b664419933ea');
      expect(entry.sampleUsage).toBe(demoText(slug));
    }
  });
  it('includes all 16 B1a IDs without replacing the initial public denominator', () => {
    const slugs: string[] = JSON.parse(readFileSync(new URL('../../../../../../../../docs/records/component-library/evidence/s03/b1a.json', import.meta.url), 'utf8')).slugs;
    const batch = expansionEntries.filter(entry => slugs.some(slug => entry.id === `magicui/${slug}`));
    expect(batch).toHaveLength(16);
    expect(intake.filter(row => row.id.startsWith('magicui/'))).toHaveLength(79);
    for (const entry of batch) {
      expect(Object.hasOwn(loaders, entry.id)).toBe(true);
      const row = intake.find(row => row.id === entry.id)!;
      expect(entry.source.commit).toBe(row.source.commit);
      expect(entry.source.files[0]).toBe(row.source.files[0]);
      expect(row.status).toBe('verified');
      for (const evidence of row.evidence) expect(existsSync(fileURLToPath(new URL(`../../../../../../../../${evidence}`, import.meta.url)))).toBe(true);
      const prompt = buildComponentPrompt(entry);
      expect(prompt).toContain(entry.sampleUsage);
      for (const parameter of entry.parameters) expect(prompt).toContain(parameter.example);
      expect(entry.cover).toBe(`/library-covers/magicui-s03/${entry.id.split('/')[1]}.png`);
    }
    expect(new Set(batch.map(entry => entry.id)).size).toBe(16);
  });
});
