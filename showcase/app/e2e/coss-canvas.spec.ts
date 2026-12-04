import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { strFromU8, unzipSync } from 'fflate';

test('uses coss source components in the canvas and carries provenance into the real export', async ({ page, baseURL }, info) => {
  await page.goto(process.env.COSS_WORKSPACE_URL || baseURL || '/');
  await page.getByRole('button', { name: 'coss ui 组件', exact: true }).click();
  await page.getByRole('button', { name: '选用 coss 开关', exact: true }).click();
  await page.getByRole('button', { name: '选用 coss 徽标', exact: true }).click();
  await page.getByRole('button', { name: '查看已选（2）', exact: true }).click();
  const selected = page.getByRole('dialog');
  await expect(selected.getByRole('listitem')).toHaveCount(2);
  await page.screenshot({ path: info.outputPath('coss-selected.png') });
  await selected.getByRole('button', { name: '进入排版工作台', exact: true }).click();
  await expect(page).toHaveURL(/\/cart$/);
  await page.getByLabel('新页面名称', { exact: true }).fill('偏好设置');
  await page.getByRole('button', { name: '新建页面', exact: true }).click();
  for (const checkbox of await page.locator('.sc-matrix input[type=checkbox]').all()) await checkbox.check();
  await page.getByRole('button', { name: '确认分组并生成', exact: true }).click();
  await page.getByRole('button', { name: '生成方案', exact: true }).click();
  await page.getByRole('button', { name: '选这套，开始编辑', exact: true }).first().click();
  await expect(page).toHaveURL(/\/edit$/);
  await page.locator('.se-tree-select').filter({ hasText: 'coss/badge' }).click();
  const label = page.locator('.se-right').getByLabel('徽标文字', { exact: true });
  await label.fill('已完成验收'); await label.press('Tab');
  await expect(page.locator('[data-canvas="true"] [data-component="coss/badge"]')).toHaveText('已完成验收');
  await page.getByTestId('se-preview').click();
  const toggle = page.getByRole('switch', { name: '邮件通知', exact: true });
  await expect(toggle).toBeChecked(); await toggle.press('Space'); await expect(toggle).not.toBeChecked();
  await page.screenshot({ path: info.outputPath('coss-runtime.png') });
  await page.getByTestId('se-exit-preview').click();
  await page.getByTestId('workbench-export').click();
  const dialog = page.getByRole('dialog', { name: '导出实施参考' });
  await dialog.getByLabel('项目实际用途', { exact: true }).fill('配置通知和项目状态');
  await dialog.getByRole('button', { name: '准备导出版本', exact: true }).click();
  const pending = page.waitForEvent('download');
  await dialog.getByRole('button', { name: '下载完整参考包', exact: true }).click();
  const archive = unzipSync(await readFile((await (await pending).path())!));
  const manifest = JSON.parse(strFromU8(archive['manifest.json']!));
  const components = JSON.parse(strFromU8(archive['components.json']!));
  expect(manifest.sources).toContainEqual(expect.objectContaining({ id: 'coss-ui', license: 'MIT', files: ['apps/ui/registry/default/ui/badge.tsx', 'apps/ui/registry/default/ui/switch.tsx'] }));
  expect(components.instances).toContainEqual(expect.objectContaining({ componentId: 'coss/badge', props: { label: '已完成验收' } }));
  expect(components.instances).toContainEqual(expect.objectContaining({ componentId: 'coss/switch', props: { label: '邮件通知', initialChecked: true } }));
  expect(strFromU8(archive['prompt.md']!)).toContain('本稿含 coss ui 组件');
});

test('adds editable coss form fields and progress without exporting transient input', async ({ page, baseURL }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(process.env.COSS_WORKSPACE_URL || baseURL || '/');
  await page.getByRole('button', { name: 'coss ui 组件', exact: true }).click();
  const progressDemo = page.getByRole('article').filter({ has: page.getByRole('heading', { name: '进度条', exact: true }) });
  await expect(progressDemo.getByRole('progressbar', { name: '任务进度' })).toHaveAttribute('aria-valuenow', '40');
  await progressDemo.getByRole('button', { name: '推进进度', exact: true }).click();
  await expect(progressDemo.getByRole('progressbar', { name: '任务进度' })).toHaveAttribute('aria-valuenow', '60');
  for (const component of ['输入组合', '多行输入', '进度条']) {
    await page.getByRole('button', { name: `选用 coss ${component}`, exact: true }).click();
  }
  await page.getByRole('button', { name: '查看已选（3）', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: '进入排版工作台', exact: true }).click();
  await page.getByLabel('新页面名称', { exact: true }).fill('预算与进度');
  await page.getByRole('button', { name: '新建页面', exact: true }).click();
  for (const checkbox of await page.locator('.sc-matrix input[type=checkbox]').all()) await checkbox.check();
  await page.getByRole('button', { name: '确认分组并生成', exact: true }).click();
  await page.getByRole('button', { name: '生成方案', exact: true }).click();
  await page.getByRole('button', { name: '选这套，开始编辑', exact: true }).first().click();
  await expect(page).toHaveURL(/\/edit$/);

  const editor = page.getByTestId('studio-editor');
  const properties = editor.locator('.se-right');
  const edit = async (component: string, property: string, value: string) => {
    await editor.locator('.se-tree-select').filter({ hasText: 'coss/' + component }).click();
    const field = properties.getByLabel(property, { exact: true });
    await field.fill(value);
    await field.press('Tab');
  };
  await edit('input-group', '初始文本', '2400');
  await edit('textarea', '初始文本', '留意交付时间');
  await edit('progress', '完成度 (%)', '75');
  await page.getByTestId('se-preview').click();
  const runtime = editor.locator('.dt-frame');
  const budget = runtime.getByRole('textbox', { name: '预算金额' });
  const notes = runtime.getByRole('textbox', { name: '项目备注' });
  await expect(budget).toHaveValue('2400');
  await expect(budget).toHaveAccessibleDescription('¥ 元');
  await runtime.getByText('元', { exact: true }).click();
  await expect(budget).toBeFocused();
  await budget.fill('3200');
  await expect(notes).toHaveValue('留意交付时间');
  await notes.fill('临时备注\n不应写回');
  await expect(runtime.getByRole('progressbar', { name: '任务进度' })).toHaveAttribute('aria-valuenow', '75');
  await expect(runtime.getByText('75%', { exact: true })).toBeVisible();
  await expect(runtime.getByText('75%', { exact: true })).toBeInViewport();
  await runtime.screenshot({ path: info.outputPath('coss-fields-runtime.png'), animations: 'disabled' });
  await page.getByTestId('se-exit-preview').click();
  await page.getByTestId('se-preview').click();
  await expect(budget).toHaveValue('2400');
  await expect(notes).toHaveValue('留意交付时间');
  await editor.getByRole('radio', { name: '手机 375', exact: true }).check();
  await expect(runtime).toHaveAttribute('data-device', 'mobile');
  await expect(runtime.getByText('75%', { exact: true })).toBeInViewport();
  await expect(runtime.getByText('元', { exact: true })).toBeInViewport();
  await runtime.screenshot({ path: info.outputPath('coss-fields-mobile.png'), animations: 'disabled' });
  await page.getByTestId('se-exit-preview').click();

  await page.getByTestId('workbench-export').click();
  const dialog = page.getByRole('dialog', { name: '导出实施参考' });
  await dialog.getByLabel('项目实际用途', { exact: true }).fill('记录预算、交接备注和项目进度');
  await dialog.getByRole('button', { name: '准备导出版本', exact: true }).click();
  const pending = page.waitForEvent('download');
  await dialog.getByRole('button', { name: '下载完整参考包', exact: true }).click();
  const archive = unzipSync(await readFile((await (await pending).path())!));
  const manifest = JSON.parse(strFromU8(archive['manifest.json']!));
  const components = JSON.parse(strFromU8(archive['components.json']!));
  expect(manifest.sources).toContainEqual(expect.objectContaining({ id: 'coss-ui', files: ['input', 'input-group', 'progress', 'textarea'].map(file => `apps/ui/registry/default/ui/${file}.tsx`) }));
  expect(components.instances).toEqual(expect.arrayContaining([
    expect.objectContaining({ componentId: 'coss/input-group', props: expect.objectContaining({ initialValue: '2400' }) }),
    expect.objectContaining({ componentId: 'coss/textarea', props: expect.objectContaining({ initialValue: '留意交付时间' }) }),
    expect.objectContaining({ componentId: 'coss/progress', props: { label: '任务进度', value: 75 } }),
  ]));
  expect(strFromU8(archive['project.json']!)).not.toContain('临时备注');
});

test('lays out and exports coss button, segments and sheet as working controls', async ({ page, baseURL }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(process.env.COSS_WORKSPACE_URL || baseURL || '/');
  await page.getByRole('button', { name: 'coss ui 组件', exact: true }).click();
  for (const component of ['按钮', '分段控件', '侧栏']) {
    await page.getByRole('button', { name: `选用 coss ${component}`, exact: true }).click();
  }
  await page.getByRole('button', { name: '查看已选（3）', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: '进入排版工作台', exact: true }).click();
  await page.getByLabel('新页面名称', { exact: true }).fill('通知工作台');
  await page.getByRole('button', { name: '新建页面', exact: true }).click();
  for (const checkbox of await page.locator('.sc-matrix input[type=checkbox]').all()) await checkbox.check();
  await page.getByRole('button', { name: '确认分组并生成', exact: true }).click();
  await page.getByRole('button', { name: '生成方案', exact: true }).click();
  await page.getByRole('button', { name: '选这套，开始编辑', exact: true }).first().click();
  await expect(page).toHaveURL(/\/edit$/);

  const editor = page.getByTestId('studio-editor');
  const properties = editor.locator('.se-right');
  const selectNode = (id: string) => editor.locator('.se-tree-select').filter({ hasText: 'coss/' + id }).click();
  const editText = async (label: string, value: string) => {
    const field = properties.getByLabel(label, { exact: true });
    await field.fill(value);
    await field.press('Tab');
  };
  await selectNode('button');
  await editText('按钮文字', '确认处理');
  await editText('执行反馈', '处理完成');
  await properties.getByRole('combobox', { name: '外观', exact: true }).selectOption({ label: '描边' }, { timeout: 5000 });
  await properties.getByLabel('禁用', { exact: true }).check();
  await page.getByTestId('se-preview').click();
  const runtime = editor.locator('.dt-frame');
  const action = runtime.getByRole('button', { name: '确认处理', exact: true });
  await expect(action).toBeDisabled();
  await page.getByTestId('se-exit-preview').click();
  await properties.getByLabel('禁用', { exact: true }).uncheck();

  await selectNode('segmented-control');
  await editText('第二项标签', '待处理');
  await editText('第二项内容', '有两条更新等你确认。');
  await properties.getByRole('combobox', { name: '初始项', exact: true }).selectOption({ label: '第二项' }, { timeout: 5000 });
  await selectNode('sheet');
  await editText('侧栏标题', '处理详情');
  await editText('侧栏正文', '先阅读变更，再确认处理。');
  await properties.getByRole('combobox', { name: '展开方向', exact: true }).selectOption({ label: '左侧' }, { timeout: 5000 });

  await editor.getByRole('radio', { name: '手机 375', exact: true }).check();
  await page.setViewportSize({ width: 375, height: 812 });
  await page.getByTestId('se-preview').click();
  await action.press('Enter');
  await expect(runtime.getByText('处理完成 · 1 次', { exact: true })).toBeVisible();
  const second = runtime.getByRole('tab', { name: '待处理', exact: true });
  await expect(second).toHaveAttribute('aria-selected', 'true');
  await expect(runtime.getByRole('tabpanel', { name: '待处理' })).toHaveText('有两条更新等你确认。');
  await second.press('ArrowLeft');
  await expect(runtime.getByRole('tab', { name: '全部', exact: true })).toBeFocused();
  await expect(runtime.getByRole('tabpanel', { name: '全部' })).toHaveText('查看全部项目消息。');
  await runtime.screenshot({ path: info.outputPath('coss-actions-mobile.png'), animations: 'disabled' });

  const open = runtime.getByRole('button', { name: '打开侧栏', exact: true });
  await open.press('Enter');
  const sheet = page.getByRole('dialog', { name: '处理详情' });
  await expect(sheet).toBeVisible();
  await expect(sheet).toContainText('先阅读变更，再确认处理。');
  await expect(sheet).toHaveCSS('transition-duration', '0s');
  const close = sheet.getByRole('button', { name: '关闭侧栏', exact: true });
  await expect(close).toBeFocused();
  expect((await sheet.boundingBox())!.x).toBeLessThan(2);
  await page.screenshot({ path: info.outputPath('coss-sheet-mobile.png'), animations: 'disabled' });
  await close.press('Escape');
  await expect(sheet).toBeHidden();
  await expect(open).toBeFocused();
  await expect(page.getByTestId('se-exit-preview')).toBeVisible();
  await open.press('Escape');
  await expect(page.getByTestId('se-preview')).toBeVisible();
  await page.getByTestId('se-preview').click();
  await expect(second).toHaveAttribute('aria-selected', 'true');
  await expect(runtime.getByText('处理完成 · 1 次', { exact: true })).toHaveCount(0);
  await expect(sheet).toHaveCount(0);
  await page.getByTestId('se-exit-preview').click();
  await page.setViewportSize({ width: 1440, height: 900 });

  await page.getByTestId('workbench-export').click();
  const dialog = page.getByRole('dialog', { name: '导出实施参考' });
  await dialog.getByLabel('项目实际用途', { exact: true }).fill('浏览消息并查看处理详情');
  await dialog.getByRole('button', { name: '准备导出版本', exact: true }).click();
  const pending = page.waitForEvent('download');
  await dialog.getByRole('button', { name: '下载完整参考包', exact: true }).click();
  const archive = unzipSync(await readFile((await (await pending).path())!));
  const manifest = JSON.parse(strFromU8(archive['manifest.json']!));
  const components = JSON.parse(strFromU8(archive['components.json']!));
  expect(manifest.sources).toContainEqual(expect.objectContaining({ id: 'coss-ui', files: ['button', 'scroll-area', 'segmented-control', 'sheet', 'spinner'].map(file => `apps/ui/registry/default/ui/${file}.tsx`) }));
  expect(manifest.sources).toContainEqual(expect.objectContaining({ id: 'lucide-react' }));
  expect(components.instances).toEqual(expect.arrayContaining([
    expect.objectContaining({ componentId: 'coss/button', props: { label: '确认处理', feedback: '处理完成', variant: 'outline', disabled: false } }),
    expect.objectContaining({ componentId: 'coss/segmented-control', props: expect.objectContaining({ initialTab: 'second', secondLabel: '待处理' }) }),
    expect.objectContaining({ componentId: 'coss/sheet', props: expect.objectContaining({ title: '处理详情', side: 'left' }) }),
  ]));
  const interactions = strFromU8(archive['interactions.md']!);
  expect(interactions).toContain('执行次数为 0');
  expect(interactions).toContain('侧栏初始关闭');
});
