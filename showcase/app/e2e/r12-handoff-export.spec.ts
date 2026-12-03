import { test, expect } from '@playwright/test';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { unzipSync, strFromU8 } from 'fflate';
import { CATALOG } from '../src/features/studio/gallery/catalog';
import type { StudioProject } from '../src/features/studio/document/types';

type Manifest = {
  scope: 'final' | 'all'; exportId: string; projectId: string; projectSchemaVersion: string; files: string[];
  documents: { variantId: string; edited: boolean; docId: string; revision: number; pageIds: string[] }[];
  images: { path: string; exportId: string; docId: string; revision: number; variantId: string; pageId: string; device: string; width: number; height: number; frame: string }[];
};
const out = path.resolve(import.meta.dirname, process.env.R12_EVIDENCE || '../../../tests/manual/ui-studio/r12-handoff-export', process.env.R12_RUN || 'run-01');
const editedTitle = 'R12 跨交接导出：团队成员已编辑';

test('exhibit multi-select to edited final and all exports use the same working version without mutating candidates', async ({ page, context, baseURL }) => {
  await mkdir(out, { recursive: true });
  page.on('pageerror', error => { throw error; });
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(baseURL!).origin });
  await page.goto(baseURL!);
  for (const id of ['SidebarNavigation','SearchFilters','StatsOverview','DataTable','PaginationBar']) {
    await page.getByRole('searchbox').fill(id);
    await page.getByRole('button', { name: `选择${CATALOG.find(entry => entry.id === id)!.title}默认款`, exact: true }).click();
  }
  await page.getByRole('button', { name: '下一步：排版', exact: true }).click();
  await page.getByRole('button', { name: '建议分组', exact: true }).click();
  for (const checkbox of await page.locator('.sc-matrix input[type="checkbox"]').all()) await checkbox.check();
  await page.getByRole('button', { name: '确认分组并生成', exact: true }).click();
  await page.getByRole('button', { name: '生成方案', exact: true }).click();
  await expect(page.locator('.sc-candidate')).toHaveCount(3);
  const original = JSON.parse((await page.getByTestId('studio-project').textContent())!) as StudioProject;
  expect(new Set(original.candidates.map(candidate => candidate.signature)).size).toBe(3);
  await writeFile(path.join(out, 'before-handoff.json'), JSON.stringify(original, null, 2));
  await page.getByRole('button', { name: '选这套，开始编辑', exact: true }).nth(1).click();
  await expect(page).toHaveURL(/\/edit$/);
  await page.locator('.se-tree-select').filter({ hasText: 'StatsOverview' }).click();
  const title = page.locator('.se-right').getByLabel('标题', { exact: true });
  await title.fill(editedTitle); await title.press('Tab');
  await expect(page.locator('[data-canvas="true"]')).toContainText(editedTitle);
  await page.screenshot({ path: path.join(out, 'edited-working-doc.png') });
  const jsonDownload = page.waitForEvent('download');
  await page.getByTestId('se-download-json').click();
  const downloaded = await jsonDownload;
  await downloaded.saveAs(path.join(out, 'edited-project.json'));
  const edited = JSON.parse(await readFile((await downloaded.path())!, 'utf8')) as StudioProject;
  expect(edited.sourceVariantId).toBe(original.candidates[1]!.id);
  expect(edited.candidates).toEqual(original.candidates);
  expect(edited.workingDoc!.revision).toBeGreaterThan(original.candidates[1]!.doc.revision);
  expect(Object.values(edited.workingDoc!.nodes).find(node => node.componentId === 'StatsOverview')!.props.title).toBe(editedTitle);
  const summaries = [];
  for (const scope of ['final', 'all'] as const) {
    await page.getByTestId('workbench-export').click();
    const dialog = page.getByRole('dialog', { name: '导出实施参考' });
    if (scope === 'final') await expect(dialog.getByRole('radio', { name: '最终工作稿', exact: true })).toBeChecked();
    else await dialog.getByRole('radio', { name: '全部三套（工作稿仅替换其来源候选）', exact: true }).check();
    await dialog.getByLabel('项目实际用途', { exact: true }).fill('验证展厅多选后采用方案B，编辑团队标题并分别导出最终稿与全部候选');
    await dialog.getByRole('button', { name: '准备导出版本', exact: true }).click();
    const frozenPrompt = dialog.locator('textarea[readonly]');
    await expect(frozenPrompt).toBeVisible();
    const frozenText = await frozenPrompt.inputValue();
    await dialog.getByRole('button', { name: '复制提示词', exact: true }).click();
    await expect(dialog.getByRole('status')).toContainText('提示词已复制');
    const clipboard = await page.evaluate(() => navigator.clipboard.readText());
    await writeFile(path.join(out, `${scope}-native-clipboard.json`), JSON.stringify({ text: clipboard, crlfCount: (clipboard.match(/\r\n/g) ?? []).length }, null, 2));
    // Windows' native clipboard converts LF to CRLF; compare every character after
    // that one platform normalization, retaining the exact raw text above.
    expect(clipboard.replace(/\r\n/g, '\n')).toBe(frozenText); expect(clipboard).toContain(editedTitle);
    await writeFile(path.join(out, `${scope}-native-clipboard.md`), clipboard);
    const pendingDownload = page.waitForEvent('download');
    await dialog.getByRole('button', { name: '下载完整参考包', exact: true }).click();
    const download = await pendingDownload;
    await download.saveAs(path.join(out, `${scope}.zip`));
    await expect(dialog.getByRole('status')).toContainText('完整参考包已生成');
    await page.screenshot({ path: path.join(out, `${scope}-export-complete.png`) });
    const files = unzipSync(await readFile((await download.path())!));
    const manifest = JSON.parse(strFromU8(files['manifest.json']!)) as Manifest;
    const exportedProject = JSON.parse(strFromU8(files['project.json']!)) as StudioProject;
    const components = JSON.parse(strFromU8(files['components.json']!)) as { exportId: string; instances: { docId: string; revision: number; componentId: string; props: Record<string, unknown> }[] };
    expect(manifest.scope).toBe(scope); expect(manifest.projectId).toBe(edited.id);
    expect(manifest.projectSchemaVersion).toBe('1.0');
    expect(Object.keys(files).sort()).toEqual([...manifest.files].sort());
    expect(exportedProject.workingDoc).toEqual(edited.workingDoc);
    expect(exportedProject.candidates).toEqual(original.candidates);
    expect(strFromU8(files['prompt.md']!)).toBe(frozenText);
    expect(components.exportId).toBe(manifest.exportId);
    const expectedDocs = scope === 'final' ? [{ variantId: edited.sourceVariantId!, edited: true, doc: edited.workingDoc! }]
      : original.candidates.map(candidate => ({ variantId: candidate.id, edited: candidate.id === edited.sourceVariantId, doc: candidate.id === edited.sourceVariantId ? edited.workingDoc! : candidate.doc }));
    expect(manifest.documents).toEqual(expectedDocs.map(({ variantId, edited: isEdited, doc }) => ({ variantId, edited: isEdited, docId: doc.id, revision: doc.revision, presetId: doc.presetId, pageIds: doc.pages.map(item => item.id) })));
    expect(new Set(components.instances.map(item => item.docId))).toEqual(new Set(expectedDocs.map(item => item.doc.id)));
    for (const { doc, edited: isEdited } of expectedDocs) {
      const row = components.instances.find(item => item.docId === doc.id && item.componentId === 'StatsOverview')!;
      expect(row.revision).toBe(doc.revision);
      expect(row.props).toEqual(Object.values(doc.nodes).find(node => node.componentId === 'StatsOverview')!.props);
      if (isEdited) expect(row.props.title).toBe(editedTitle);
      else expect(row.props.title).not.toBe(editedTitle);
    }
    expect(manifest.images).toHaveLength(scope === 'final' ? 1 : 3);
    for (const image of manifest.images) {
      const doc = expectedDocs.find(item => item.doc.id === image.docId)!;
      expect(image.exportId).toBe(manifest.exportId); expect(image.revision).toBe(doc.doc.revision);
      expect(image.variantId).toBe(doc.variantId); expect(image.pageId).toBe(doc.doc.pages[0]!.id);
      expect(image.device).toBe('desktop'); expect(image.width).toBe(1440); expect(image.height).toBeGreaterThan(0);
      expect(image.frame).toContain('真实运行预览初始静态帧');
      const png = files[image.path]!;
      const dimensions = await page.evaluate(async bytes => {
        const bitmap = await createImageBitmap(new Blob([new Uint8Array(bytes)], { type: 'image/png' }));
        const size = [bitmap.width, bitmap.height]; bitmap.close(); return size;
      }, [...png]);
      expect(dimensions).toEqual([image.width, image.height]);
    }
    for (const [name, bytes] of Object.entries(files)) {
      const target = path.join(out, scope, name); await mkdir(path.dirname(target), { recursive: true }); await writeFile(target, bytes);
    }
    summaries.push({ scope, suggestedFilename: download.suggestedFilename(), exportId: manifest.exportId, documents: manifest.documents, images: manifest.images, nativeClipboardEqualsZipPromptAfterWindowsNewlineNormalization: true, clipboardCrlfCount: (clipboard.match(/\r\n/g) ?? []).length, projectCandidatesEqualOriginal: true, projectWorkingDocEqualEdited: true });
    await dialog.locator('.ant-modal-close').click();
  }
  expect(summaries[0]!.exportId).not.toBe(summaries[1]!.exportId);
  await page.getByRole('button', { name: '03 方案比较', exact: true }).click();
  const after = JSON.parse((await page.getByTestId('studio-project').textContent())!) as StudioProject;
  expect(after.candidates).toEqual(original.candidates); expect(after.workingDoc).toEqual(edited.workingDoc);
  await writeFile(path.join(out, 'after-exports.json'), JSON.stringify(after, null, 2));
  await writeFile(path.join(out, 'audit.json'), JSON.stringify({ editedTitle, productSha: '03e2479c3c45c02661fbb29567f9b821a05525fd', url: baseURL, selectedCandidate: edited.sourceVariantId, originalCandidateSignatures: original.candidates.map(item => item.signature), summaries, originalCandidatesUnchangedAfterBothExports: true }, null, 2));
});
