// Narrow visual verification for the coordinator fix loop: reads the same page state the
// reconfirm-stale screenshot captures and asserts what a human eye would check — dashed stale
// borders, disabled handoff buttons, visible staleness copy — from computed styles.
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
page.on('pageerror', error => errors.push(error.message));
const report = { base, outcome: 'failed', checks: [], errors };
try {
  await page.goto(`${base}/iframe.html?id=studio-candidates--journey-a&viewMode=story`);
  await expect(page.locator('.sc-workbench')).toBeVisible();
  await page.getByRole('button', { name: /02 购物车与分组/ }).click();
  await page.getByRole('button', { name: '确认分组并生成', exact: true }).click();
  await page.getByRole('button', { name: '生成方案', exact: true }).click();
  await expect(page.locator('.sc-candidate')).toHaveCount(3);
  await page.getByRole('button', { name: /02 购物车与分组/ }).click();
  await page.getByRole('textbox', { name: /重命名示例页面/ }).fill('改名后的官网');
  await page.getByRole('button', { name: '确认分组并生成', exact: true }).click();

  const visual = await page.evaluate(() => {
    // Candidate previews render real sections with their own <header>/<footer>; only direct
    // children belong to the comparison card chrome itself.
    const cards = [...document.querySelectorAll('.sc-candidate')];
    const status = document.querySelector('.sc-compare-status');
    const handoff = (card) => [...card.querySelectorAll(':scope > footer > button')].find(button => button.textContent.includes('使用此方案并交接')) ?? null;
    const firstButton = cards[0] ? handoff(cards[0]) : null;
    const firstStaleHint = cards[0]?.querySelector(':scope > footer > .sc-candidate-stale');
    return {
      staleCards: cards.filter(card => card.classList.contains('sc-candidate--stale')).length,
      borderStyles: cards.map(card => getComputedStyle(card).borderStyle),
      disabledButtons: cards.map(card => handoff(card)?.hasAttribute('disabled') ?? null),
      buttonCursor: firstButton ? getComputedStyle(firstButton).cursor : null,
      statusText: status?.textContent ?? '',
      staleHintText: firstStaleHint?.textContent ?? null,
      staleHintVisible: firstStaleHint ? getComputedStyle(firstStaleHint).display !== 'none' && firstStaleHint.getBoundingClientRect().height > 0 : false,
    };
  });
  expect(visual.staleCards).toBe(3);
  expect(visual.borderStyles).toEqual(['dashed', 'dashed', 'dashed']);
  expect(visual.disabledButtons).toEqual([true, true, true]);
  expect(visual.buttonCursor).toBe('not-allowed');
  expect(visual.statusText).toContain('来自已变更的分组输入');
  expect(visual.staleHintText).toBe('来自旧分组输入 · 重新生成后可选');
  expect(visual.staleHintVisible).toBe(true);
  report.checks.push('reconfirm-stale visual state: 3 dashed cards, all handoff buttons disabled with not-allowed cursor, per-card and status staleness copy visible');

  // Zoomed crops for human review: status + first stale card header/footer.
  await page.locator('.sc-compare-status').screenshot({ path: `${out}/reconfirm-stale-status.png` });
  await page.locator('.sc-candidate > header').first().screenshot({ path: `${out}/reconfirm-stale-card-head.png` });
  await page.locator('.sc-candidate > footer').first().screenshot({ path: `${out}/reconfirm-stale-card-footer.png` });
  report.checks.push('zoomed crops saved: reconfirm-stale-status.png, reconfirm-stale-card-head.png, reconfirm-stale-card-footer.png');
  report.outcome = 'passed';
} catch (error) {
  report.errors.push(String(error));
} finally {
  await browser.close();
}
await writeFile(`${out}/visual-verify.json`, `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify(report, null, 2));
process.exit(report.outcome === 'passed' && !report.errors.length ? 0 : 1);
