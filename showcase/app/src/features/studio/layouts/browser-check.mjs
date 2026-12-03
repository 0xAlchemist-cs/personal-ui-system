import { chromium, expect } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const base = process.env.STUDIO_URL ?? 'http://127.0.0.1:6014';
const out = fileURLToPath(new URL('../../../../../../tests/manual/ui-studio/m04-frontend/', import.meta.url));
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'zh-CN', timezoneId: 'Asia/Shanghai', reducedMotion: 'reduce', deviceScaleFactor: 1 });
const page = await context.newPage();
const errors = [];
const checks = [];
page.on('pageerror', error => errors.push(error.message));
const open = async story => { await page.goto(`${base}/iframe.html?id=studio-candidates--${story}&viewMode=story`); await expect(page.locator('.sc-workbench')).toBeVisible(); };
const project = async () => JSON.parse(await page.getByTestId('studio-project').textContent());
const confirm = () => page.getByRole('button', { name: '确认分组并生成', exact: true });
const generate = () => page.getByRole('button', { name: '生成方案', exact: true });
const regenerate = () => page.getByRole('button', { name: '换一批', exact: true });
const signatures = async () => (await project()).candidates.map(candidate => candidate.signature);
try {
  await open('journey-a');
  await page.getByRole('button', { name: /02 购物车与分组/ }).click();
  await confirm().click();
  await expect(page.getByRole('heading', { name: '比较真实的结构差异，再决定起点。' })).toBeVisible();
  await expect(page.locator('.sc-compare-status')).toContainText('尚未生成方案');
  await page.getByRole('button', { name: /03 方案比较/ }).click();
  checks.push('confirmation event opens step 03 with a truthful not-yet-generated state');

  await generate().click();
  await expect(page.locator('.sc-candidate')).toHaveCount(3);
  const firstBatch = await signatures();
  expect(new Set(firstBatch).size).toBe(3);
  await expect(page.locator('.sc-compare-status')).toContainText('三套方案保持相同页面');
  for (const notes of await page.locator('.sc-candidate-notes').all()) await expect(notes.locator('li').first()).toBeVisible();
  await expect(page.locator('.sc-candidate-stage .dt-frame[data-device="desktop"]')).toHaveCount(3);
  await page.screenshot({ path: `${out}/comparison-desktop.png`, fullPage: true });
  checks.push('fixture A renders three candidates with unique signatures, difference notes and real desktop doc previews');

  await regenerate().click();
  const secondBatch = await signatures();
  expect(new Set(secondBatch).size).toBe(3);
  expect(secondBatch.filter(signature => firstBatch.includes(signature))).toEqual([]);
  checks.push('换一批 keeps three unique candidates and avoids every previously shown signature');

  await page.locator('.sc-device-field input[value="tablet"]').check();
  await expect(page.locator('.sc-candidate-stage .dt-frame[data-device="tablet"]')).toHaveCount(3);
  await expect.poll(async () => page.locator('.dt-frame').first().evaluate(element => element.offsetWidth)).toBe(768);
  await page.locator('.sc-candidate-stage .dt-frame').first().scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${out}/comparison-tablet.png`, fullPage: false });
  await page.locator('.sc-device-field input[value="mobile"]').check();
  await expect(page.locator('.sc-candidate-stage .dt-frame[data-device="mobile"]')).toHaveCount(3);
  await expect.poll(async () => page.locator('.dt-frame').first().evaluate(element => element.offsetWidth)).toBe(375);
  await page.locator('.sc-candidate-stage .dt-frame').first().scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${out}/comparison-mobile.png`, fullPage: false });
  await page.locator('.sc-device-field input[value="mobile"]').focus();
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('.sc-device-field input[value="tablet"]')).toBeChecked();
  checks.push('device switch drives all three previews at real 768/375 widths; radios work by keyboard');

  const beforeSelect = await project();
  await page.locator('.sc-candidate').nth(1).getByRole('button', { name: '使用此方案并交接', exact: true }).click();
  const selected = await project();
  expect(selected.sourceVariantId).toBe(selected.candidates[1].id);
  expect(selected.workingDoc.id).toContain(selected.candidates[1].id);
  expect(selected.workingDoc.sourceCart).toHaveLength(beforeSelect.cart.length);
  expect(selected.candidates.map(candidate => candidate.id)).toEqual(beforeSelect.candidates.map(candidate => candidate.id));
  await expect(page.locator('.sc-handoff')).toContainText('来源：方案 B');
  checks.push('selecting plan B deep-copies a working draft, keeps candidates untouched and names the handoff source');

  await regenerate().click();
  const afterRegenerate = await project();
  expect(afterRegenerate.workingDoc).toEqual(selected.workingDoc);
  expect(afterRegenerate.sourceVariantId).toBe(selected.sourceVariantId);
  expect(afterRegenerate.candidates.map(candidate => candidate.signature)).not.toEqual(selected.candidates.map(candidate => candidate.signature));
  checks.push('regenerating after handoff replaces candidates but never touches the existing working draft');

  await page.getByRole('button', { name: /02 购物车与分组/ }).click();
  await page.locator('.sc-items li').first().getByRole('button', { name: '复制一份', exact: true }).click();
  await page.getByRole('button', { name: /03 方案比较/ }).click();
  await expect(page.locator('.sc-compare-status')).toContainText('分组已变化');
  await expect(generate()).toBeDisabled();
  await expect(regenerate()).toBeDisabled();
  await expect(page.locator('.sc-candidate').first().getByRole('button', { name: '使用此方案并交接', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: '都不喜欢，自己拼装', exact: true })).toBeDisabled();
  await page.screenshot({ path: `${out}/comparison-stale.png`, fullPage: false });
  checks.push('cart change marks candidates stale: generation, selection and manual assembly pause until re-confirmation');

  // Coordinator fix loop: rename a page, re-confirm, and require per-candidate staleness until a
  // fresh batch for the new input is generated and selected.
  await page.getByRole('button', { name: /02 购物车与分组/ }).click();
  await page.locator('.sc-items li').last().getByRole('button', { name: '移除', exact: true }).click();
  await page.getByRole('textbox', { name: /重命名示例页面/ }).fill('改名后的官网');
  await confirm().click();
  await expect(page.locator('.sc-candidate--stale')).toHaveCount(3);
  await expect(page.locator('.sc-candidate').first().getByRole('button', { name: '使用此方案并交接', exact: true })).toBeDisabled();
  await expect(page.locator('.sc-compare-status')).toContainText('来自已变更的分组输入');
  await expect(generate()).toBeEnabled();
  await page.screenshot({ path: `${out}/comparison-reconfirm-stale.png`, fullPage: true });
  const beforeRenameBatch = await project();
  await generate().click();
  await expect(page.locator('.sc-candidate--stale')).toHaveCount(0);
  const afterRenameBatch = await project();
  expect(afterRenameBatch.candidates.map(candidate => candidate.id)).not.toEqual(beforeRenameBatch.candidates.map(candidate => candidate.id));
  await page.locator('.sc-candidate').nth(1).getByRole('button', { name: '使用此方案并交接', exact: true }).click();
  const renamedHandoff = await project();
  expect(renamedHandoff.workingDoc.pages[0].title).toBe('改名后的官网');
  expect(renamedHandoff.sourceVariantId).toBe(renamedHandoff.candidates[1].id);
  checks.push('rename → re-confirm: old-input candidates stay visibly stale and unselectable, generation stays open, and the fresh batch hands off the renamed page');

  await open('journey-a');
  await page.getByRole('button', { name: /02 购物车与分组/ }).click();
  await confirm().click();
  await generate().click();
  await expect(page.locator('.sc-candidate')).toHaveCount(3);
  await page.getByRole('button', { name: '都不喜欢，自己拼装', exact: true }).click();
  const manual = await project();
  expect(manual.workingDoc).not.toBe(null);
  expect(manual.sourceVariantId).toBe(null);
  expect(manual.workingDoc.pages).toHaveLength(1);
  expect(manual.workingDoc.pages[0].rootNodeId).toBeTruthy();
  expect(manual.workingDoc.nodes[manual.workingDoc.pages[0].rootNodeId].children).toEqual([]);
  expect(manual.workingDoc.sourceCart).toHaveLength(5);
  expect(manual.candidates).toHaveLength(3);
  await expect(page.locator('.sc-handoff')).toContainText('来源：自由拼装');
  checks.push('manual assembly keeps cart/grouping and creates an empty container draft per confirmed page, candidates retained');

  await page.setViewportSize({ width: 375, height: 812 });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.locator('.sc-candidate').first().scrollIntoViewIfNeeded();
  await expect(page.locator('.sc-candidate-stage .dt-frame').first()).toBeVisible();
  await page.screenshot({ path: `${out}/comparison-page-mobile.png`, fullPage: false });
  checks.push('comparison page itself at a real 375x812 viewport keeps everything reachable without horizontal overflow');
  await page.setViewportSize({ width: 1440, height: 900 });

  await open('comparison');
  await expect(page.locator('.sc-candidate')).toHaveCount(3);
  const notes = await page.locator('.sc-candidate-notes').allTextContents();
  expect(new Set(notes).size).toBe(3);
  await expect(page.locator('.sc-candidate-stage .dt-frame')).toHaveCount(3);
  await expect(page.locator('.sc-candidate-stage [data-component="DataTable"]').first()).toBeVisible();
  checks.push('fixture B harness: three candidates with distinct difference notes render real admin previews including the table');

  await open('journey-c');
  await page.getByRole('button', { name: /02 购物车与分组/ }).click();
  await confirm().click();
  await generate().click();
  const count = await page.locator('.sc-candidate').count();
  expect(count).toBeLessThan(3);
  expect(count).toBeGreaterThan(0);
  const limited = await signatures();
  expect(new Set(limited).size).toBe(limited.length);
  await expect(page.locator('.sc-compare-status')).toContainText(/可比较|没有更多/);
  await expect(page.getByRole('button', { name: '都不喜欢，自己拼装', exact: true })).toBeEnabled();
  await page.screenshot({ path: `${out}/comparison-exhausted.png`, fullPage: false });
  checks.push(`single-Button fixture returns ${count} honest candidate(s) with a limit message and no padded duplicates`);

  expect(errors).toEqual([]);
  await writeFile(`${out}/browser-results.json`, JSON.stringify({ outcome: 'passed', base, browser: browser.version(), viewport: '1440x900', locale: 'zh-CN', timezone: 'Asia/Shanghai', deviceScaleFactor: 1, reducedMotion: 'reduce', checks, errors }, null, 2));
  console.log(JSON.stringify({ outcome: 'passed', checks }, null, 2));
} catch (error) {
  await page.screenshot({ path: `${out}/browser-failure.png`, fullPage: false });
  await writeFile(`${out}/browser-failure.json`, JSON.stringify({ outcome: 'failed', checks, errors, error: String(error) }, null, 2));
  throw error;
} finally { await browser.close(); }
