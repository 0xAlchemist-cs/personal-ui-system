import { chromium, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../../../../../', import.meta.url));
const publicDir = fileURLToPath(new URL('../../../../public/studio-covers/', import.meta.url));
const evidence = `${root}/tests/manual/ui-studio/m02`;
const base = process.env.STUDIO_URL ?? 'http://127.0.0.1:6012';
const sourceCommit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
// Cover provenance must name committed renderer source, not a synthetic revision.
execFileSync('git', ['diff', '--exit-code', 'HEAD', '--', 'showcase/app/src/features/studio'], { cwd: root });
const sourceChanges = execFileSync('git', ['status', '--porcelain', '--', 'showcase/app/src/features/studio'], { cwd: root, encoding: 'utf8' });
if (sourceChanges.trim()) throw new Error('Commit all Studio source before capturing covers.');
const catalog = await readFile(new URL('./catalog.ts', import.meta.url), 'utf8');
const ids = [...catalog.matchAll(/^  (?:primitive|section)\('([^']+)'/gm)].map(match => match[1]);
expect(ids).toHaveLength(36);
const presets = ['minimal-saas', 'developer-editorial', 'enterprise-data'];
await mkdir(publicDir, { recursive: true });
await mkdir(evidence, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 640, height: 400 }, locale: 'zh-CN', timezoneId: 'UTC', reducedMotion: 'reduce', deviceScaleFactor: 1 });
const page = await context.newPage();
const errors = [];
page.on('pageerror', error => errors.push(error.message));
const records = [];
try {
  for (const presetId of presets) {
    const images = [];
    const directory = presetId === 'minimal-saas' ? publicDir : `${evidence}/${presetId}`;
    await mkdir(directory, { recursive: true });
    for (const componentId of ids) {
      const url = `${base}/iframe.html?id=studio-gallery--cover-capture&viewMode=story&component=${componentId}&variant=default&preset=${presetId}`;
      await page.goto(url);
      await expect(page.locator('.sg-capture [data-component]')).toHaveAttribute('data-component', componentId);
      await page.evaluate(() => document.fonts.ready);
      const stage = page.locator('.sg-capture');
      await expect(stage).toHaveCSS('width', '640px');
      await expect(stage).toHaveCSS('height', '400px');
      const props = JSON.parse(await page.locator('[data-capture-props]').getAttribute('data-capture-props'));
      const screenshot = await stage.screenshot({ path: `${directory}/${componentId}.png`, animations: 'disabled' });
      images.push({ id: componentId, image: screenshot.toString('base64') });
      records.push({ componentId, variantId: 'default', presetId, sourceCommit,
        viewport: { width: 640, height: 400, deviceScaleFactor: 1 }, props,
        file: presetId === 'minimal-saas' ? `showcase/app/public/studio-covers/${componentId}.png` : `tests/manual/ui-studio/m02/${presetId}/${componentId}.png`,
        demoData: { runtime: 'initial state, no interaction, reduced motion', dates: '2026-01-01..2026-01-03; DatePicker opens January 2026', members: 'src/features/members/mock-members.ts fixed 30 synthetic rows', articles: 'SectionDemo.tsx fixed three article titles; no network' },
      });
    }
    const sheet = await context.newPage();
    // Four readable nine-up sheets retain the actual captured pixels and IDs.
    for (let start = 0; start < images.length; start += 9) {
      await sheet.setViewportSize({ width: 1008, height: 756 });
      await sheet.setContent(`<html><head><style>body{margin:0;padding:12px;background:#d8dee8;font:14px Arial}main{display:grid;grid-template-columns:repeat(3,320px);gap:12px}figure{margin:0;background:white}img{display:block;width:320px;height:200px}figcaption{padding:8px;color:#111827}</style></head><body><main>${images.slice(start, start + 9).map(item => `<figure><img src="data:image/png;base64,${item.image}"><figcaption>${item.id} / ${presetId}</figcaption></figure>`).join('')}</main></body></html>`);
      await sheet.screenshot({ path: `${evidence}/covers-${presetId}-${1 + start / 9}.png`, fullPage: true });
    }
    await sheet.close();
  }
  expect(errors).toEqual([]);
  const provenance = { sourceCommit, captureUrl: `${base}/iframe.html?id=studio-gallery--cover-capture`, browser: browser.version(), node: process.version, locale: 'zh-CN', timezone: 'UTC', reducedMotion: 'reduce', records, errors };
  await writeFile(`${publicDir}/provenance.json`, JSON.stringify(provenance, null, 2));
  console.log(JSON.stringify({ sourceCommit, publicCovers: 36, styleCaptures: records.length, errors }, null, 2));
} finally { await browser.close(); }
