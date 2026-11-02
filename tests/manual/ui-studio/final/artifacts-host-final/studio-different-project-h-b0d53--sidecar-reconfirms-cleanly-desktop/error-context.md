# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: studio.spec.ts >> different-project hash flush failure retains session; stale sidecar reconfirms cleanly
- Location: e2e\studio.spec.ts:193:1

# Error details

```
Error: expect(page).toHaveURL(expected) failed

Expected pattern: /f257a933-422e-4ed1-a235-6a3555748027\/cart$/
Received string:  "http://127.0.0.1:5198/#/project/f257a933-422e-4ed1-a235-6a3555748027/edit"
Timeout: 10000ms

Call log:
  - Expect "toHaveURL" with timeout 10000ms
    24 × locator resolved to <html lang="zh-CN">…</html>
       - unexpected value "http://127.0.0.1:5198/#/project/f257a933-422e-4ed1-a235-6a3555748027/edit"

```

```yaml
- banner "全局导航":
  - link "UI STUDIO":
    - /url: "#/gallery"
  - navigation:
    - link "图库":
      - /url: "#/gallery"
    - link "我的项目":
      - /url: "#/projects"
    - link "收藏":
      - /url: "#/favorites"
    - link "组件示例":
      - /url: "#/examples/members"
    - text: 当前项目 · 我的界面选型
- alert: 页面切换未完成：本机存储事务已取消。。当前项目已保留，可重试或下载 JSON。
- banner:
  - strong: 我的界面选型
  - status: 已保存到本机 · 15:14:00
  - button "下载项目 JSON"
  - button "立即保存 / 重试"
  - button "保存并返回项目库"
- banner:
  - text: 选型工作台
  - navigation "选型步骤":
    - button "01 浏览图库"
    - button "02 购物车与分组 (1)"
    - button "03 方案比较"
    - button "04 编辑工作稿"
  - button "导出实施参考"
- status: 已进入工作稿编辑；候选原稿保持不变。
- main:
  - heading "工作稿编辑器 自由拼装稿 · revision 0" [level=1]
  - text: 页面
  - combobox "页面":
    - option "操作页" [selected]
  - group "设备":
    - text: 设备
    - radio "桌面 1440" [checked]
    - text: 桌面 1440
    - radio "平板 768"
    - text: 平板 768
    - radio "手机 375"
    - text: 手机 375
  - text: 缩放
  - combobox "缩放":
    - option "100%"
    - option "75%"
    - option "50%" [selected]
  - text: 工作稿风格
  - combobox "工作稿风格":
    - option "Minimal SaaS · 限定场景 validated" [selected]
    - option "Developer Editorial · draft"
    - option "Enterprise Data · draft"
  - button "撤销" [disabled]
  - button "重做"
  - button "运行预览"
  - button "下载项目 JSON"
  - button "从 JSON 恢复"
  - status: 已下载项目 JSON。用「从 JSON 恢复」可验证位置、参数、设备覆盖与层级完整返回。
  - paragraph: 快捷键（画布聚焦时）：Delete 删除选中 · Ctrl+Z 撤销 · Ctrl+Shift+Z / Ctrl+Y 重做 · Alt+↑/↓ 调层级 · Esc 取消/取消选中。输入框、下拉与 IME 输入不受影响。
  - region "页面与结构":
    - heading "页面与结构" [level=2]
    - paragraph: 点击选中；跨页移动用「移到本页」。画布拖动与这里的移动走同一条命令。
    - tree "文档结构树":
      - group "页面 操作页":
        - treeitem "操作页 detail" [selected]:
          - button "操作页 detail"
        - treeitem "列容器 column":
          - button "列容器 column"
  - region "插入组件":
    - heading "插入组件" [level=2]
    - paragraph: 插入到：列容器
    - button "操作按钮"
    - heading "插入容器" [level=3]
    - button "行"
    - button "列"
    - button "网格"
    - button "自由"
    - paragraph: 自由容器默认 720×480，可在属性面板修改宽高。
  - status: 画布：点击选中；拖动自由节点改 x/y，拖组件换容器；Esc 取消，松开一次提交。
  - region "设计画布 · 操作页 · 桌面 1440"
  - paragraph: 空页面：从左侧插入组件或容器开始拼装。
  - heading "属性" [level=2]
  - paragraph: 未选中节点。点击画布或左侧树选择；页面根容器也可选中并调整布局。
```

# Test source

```ts
  137 |   await page.getByRole('dialog').locator('.ant-modal-close').click();
  138 |   await page.getByRole('button', { name: '保存并返回项目库' }).click();
  139 |   await expect(page).toHaveURL(/#\/projects$/);
  140 |   await page.locator('.sl-projects').getByRole('button', { name: '打开', exact: true }).click();
  141 |   await expect(page).toHaveURL(/\/edit$/);
  142 |   await page.reload();
  143 |   await expect(page.getByTestId('studio-editor')).toBeVisible();
  144 |   expect((await projectJson(page)).workingDoc).toEqual(edited.workingDoc);
  145 |   await page.screenshot({ path: path.join(evidence, 'j1-routed-reopen.png') });
  146 |   await page.getByRole('button', { name: /02 购物车与分组/ }).click();
  147 |   await page.reload();
  148 |   await expect(page.getByRole('button', { name: '03 方案比较', exact: true })).toBeEnabled();
  149 |   await page.getByRole('button', { name: '03 方案比较', exact: true }).click();
  150 |   await expect(page.getByRole('button', { name: '使用此方案并交接' }).nth(1)).toBeEnabled();
  151 | });
  152 | 
  153 | test('J2 routed free assembly, JSON import creates a new project, final export', async ({ page }, info) => {
  154 |   test.skip(info.project.name !== 'desktop', 'M05 owns the already accepted viewport gesture matrix.');
  155 |   test.setTimeout(120_000);
  156 |   await page.goto('/');
  157 |   for (const id of ['Hero', 'ArticleList', 'DataTable', 'LoginForm', 'Button']) await add(page, id);
  158 |   await page.getByRole('button', { name: '建议分组', exact: true }).click();
  159 |   const buttonAssignment = page.locator('.sc-matrix tr').filter({ has: page.locator('small', { hasText: /^Button ·/ }) });
  160 |   await buttonAssignment.locator('input').first().check();
  161 |   await page.getByRole('button', { name: '确认分组并生成' }).click();
  162 |   await page.getByRole('button', { name: '生成方案', exact: true }).click();
  163 |   await page.getByRole('button', { name: '都不喜欢，自己拼装', exact: true }).click();
  164 |   await page.getByTestId('enter-editor').click();
  165 |   const blank = await projectJson(page);
  166 |   expect(Object.values(blank.workingDoc!.nodes).every(node => node.componentId.startsWith('layout.'))).toBe(true);
  167 |   expect(blank.cart).toHaveLength(5);
  168 |   await page.locator('.se-insert-list button[title="Hero · default"]').click();
  169 |   await page.locator('.se-insert-list button[title="Button · default"]').click();
  170 |   const draft = await projectJson(page);
  171 |   const originalId = draft.id;
  172 |   expect(draft.sourceVariantId).toBeNull();
  173 |   const backup = path.join(evidence, 'j2-project.json');
  174 |   const download = page.waitForEvent('download'); await page.getByTestId('se-download-json').click();
  175 |   await (await download).saveAs(backup);
  176 |   await page.getByRole('button', { name: '保存并返回项目库' }).click();
  177 |   await expect(page).toHaveURL(/#\/projects$/);
  178 |   await page.getByLabel('导入项目 JSON').setInputFiles(backup);
  179 |   await page.getByRole('button', { name: '确认新 ID 导入' }).click();
  180 |   await expect(page.getByTestId('studio-editor')).toBeVisible();
  181 |   const imported = await projectJson(page);
  182 |   expect(imported.id).not.toBe(originalId);
  183 |   expect(imported.workingDoc).toEqual(draft.workingDoc);
  184 |   await page.getByTestId('workbench-export').click();
  185 |   await expect(page.getByRole('radio', { name: /全部三套/ })).toBeDisabled();
  186 |   await page.getByLabel('项目实际用途', { exact: true }).fill('多页面自由拼装演示');
  187 |   await page.getByRole('button', { name: '准备导出版本' }).click();
  188 |   const exported = await bundle(page, 'j2-final.zip');
  189 |   expect(exported.workingDoc).toEqual(draft.workingDoc);
  190 |   await page.screenshot({ path: path.join(evidence, 'j2-imported-export.png') });
  191 | });
  192 | 
  193 | test('different-project hash flush failure retains session; stale sidecar reconfirms cleanly', async ({ page }, info) => {
  194 |   test.skip(info.project.name !== 'desktop', 'Single host state-machine exercise, not a viewport matrix.');
  195 |   await page.goto('/'); await add(page, 'Button');
  196 |   await page.getByLabel('新页面名称', { exact: true }).fill('操作页');
  197 |   await page.getByRole('button', { name: '新建页面', exact: true }).click();
  198 |   await page.locator('.sc-matrix input').check();
  199 |   await page.getByRole('button', { name: '确认分组并生成' }).click();
  200 |   await page.getByRole('button', { name: '都不喜欢，自己拼装', exact: true }).click();
  201 |   await page.getByTestId('enter-editor').click();
  202 |   await page.locator('.se-insert-list button[title="Button · default"]').click();
  203 |   const current = await projectJson(page);
  204 |   await page.getByRole('button', { name: '立即保存 / 重试', exact: true }).click();
  205 |   await expect(page.locator('.sl-session-bar [role="status"]')).toContainText('已保存到本机');
  206 |   const targetId = await page.evaluate(project => new Promise<string>((resolve, reject) => {
  207 |     const request = indexedDB.open('personal-ui-studio-v1');
  208 |     request.onsuccess = () => {
  209 |       const db = request.result;
  210 |       const tx = db.transaction('projects', 'readwrite');
  211 |       const id = crypto.randomUUID();
  212 |       tx.objectStore('projects').add({ ...project, id, title: '待重新确认的另一个项目', storageMetadata: { alternatives: {}, confirmedInputKey: 'stale' } });
  213 |       tx.oncomplete = () => { db.close(); resolve(id); };
  214 |       tx.onerror = () => reject(tx.error);
  215 |     };
  216 |   }), current);
  217 |   await page.evaluate(() => {
  218 |     const original = IDBDatabase.prototype.transaction;
  219 |     Object.assign(window, { failStudioWrites: true });
  220 |     IDBDatabase.prototype.transaction = function (...args: Parameters<typeof original>) {
  221 |       const tx = original.apply(this, args);
  222 |       if (args[0] === 'projects' && args[1] === 'readwrite' && Reflect.get(window, 'failStudioWrites')) queueMicrotask(() => tx.abort());
  223 |       return tx;
  224 |     };
  225 |   });
  226 |   await page.getByTestId('se-undo').click();
  227 |   const previousUrl = page.url();
  228 |   await page.evaluate(id => { location.hash = `#/project/${id}/edit`; }, targetId);
  229 |   await expect(page.locator('.sa-status[role="alert"]')).toContainText('本机存储事务已取消');
  230 |   expect(page.url()).toBe(previousUrl);
  231 |   await expect(page.getByTestId('se-redo')).toBeEnabled();
  232 |   expect((await projectJson(page)).id).toBe(current.id);
  233 |   await page.evaluate(() => Reflect.set(window, 'failStudioWrites', false));
  234 |   await page.getByRole('button', { name: '立即保存 / 重试', exact: true }).click();
  235 |   await expect(page.locator('.sl-session-bar [role="status"]')).toContainText('已保存到本机');
  236 |   await page.evaluate(id => { location.hash = `#/project/${id}/edit`; }, targetId);
> 237 |   await expect(page).toHaveURL(new RegExp(`${targetId}/cart$`));
      |                      ^ Error: expect(page).toHaveURL(expected) failed
  238 |   await expect(page.locator('.sl-session > p[role="alert"]')).toContainText('分组确认已过期');
  239 |   await page.getByRole('button', { name: '确认分组并生成' }).click();
  240 |   await expect(page.locator('.sl-session > p[role="alert"]')).toHaveCount(0);
  241 |   await expect(page.locator('.sa-status[role="alert"]')).toHaveCount(0);
  242 |   await page.getByRole('button', { name: '立即保存 / 重试', exact: true }).click();
  243 |   await expect(page.locator('.sl-session-bar [role="status"]')).toContainText('已保存到本机');
  244 |   await page.reload();
  245 |   await expect(page.getByRole('button', { name: '生成方案', exact: true })).toBeEnabled();
  246 |   await expect(page.locator('.sl-session > p[role="alert"]')).toHaveCount(0);
  247 |   await page.screenshot({ path: path.join(evidence, 'reconfirmed-session.png') });
  248 | });
  249 | 
```