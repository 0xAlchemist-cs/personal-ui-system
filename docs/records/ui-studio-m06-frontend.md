# M06 前端交付｜真实页面参考包

独立导出模块已完成并经真实浏览器验证。执行者 **Codex B**，Task `task_e38c4dec834d` / Dispatch `ctx_870c4d5ede84`；基线 `e94ce86677a0507bcbb09fca22ae2d797ab9a9f8`，分支 `codex/ui-studio-export-library`。实现提交为 `f384a64a8c3a3d4add771f7c5ce98c3e418bb9c9`；最新受检组合为本报告的 B 补充提交与 A `ad8dff1505ac75b9614a7b93a0d80147e5f56854` 的三文件 renderer。A 文件由协调者应用、未混入 B 提交；用 `git log -1 --format=%H -- docs/records/ui-studio-m06-frontend.md` 定位 B 补充交付。

M05 前端尚待协调者验收，M06 **整体仍待跨模块整合验收**；此轮交付不切换 M08 首页。

打开 `Studio/导出参考` Stories 使用独立导出面板。生产接线：

```tsx
<ExportDialog project={project} onProjectChange={commitCompleteProject} onClose={closeExport} />
```

`export/ExportDialog.tsx` 默认使用真实 `export/capture.tsx`，显式可选 `capture: Capture` 供宿主或失败路径检查。准备版本调用一次 prepareExport；复制、重试捕获和 ZIP 都使用该冻结版本；“以当前项目创建新版本”才重新冻结。用途和技术栈在表单中暂存，准备时以完整项目一次回写；技术栈全部留空为 null，否则三项必须齐全。宿主 commit 应接 M07 saver，不要在 pointermove/临时输入上调用。

capture 通过真实 DocumentPreview 在隔离 iframe 视口渲染请求的 doc/page/device；需要 A 的 `b5d934f` runtime 兼容补丁，协调者已应用到本工作树，非 B 所有文件。采用 modern-screenshot **4.7.0**（MIT），仅本应用精确新增；[官方源码与 API](https://github.com/qq15725/modern-screenshot)；安装包类型和 LICENSE 已读取。原依赖没有浏览器 DOM→PNG 能力，Playwright 仅开发验证，fflate 仅打包。没有伪图回退。

## 实现与复用

- 复用核心 prepareExport/promptFromSnapshot/packageExport，未重写 ZIP、范围选择或项目 Schema。默认 final；all 门槛与来源候选替换沿用核心。
- capture 只读取冻结请求，不读取编辑器实时 DOM。真实 DocumentPreview 的 preview 模式不传 editor；runtime 固定 active=false/reducedMotion=true。隔离视口为 1440×900、768×1024、375×812，输出 scale=1、完整内容高度。
- 渲染后复制实际样式，等待样式、字体与图片解码及两次稳定帧；移除外框、动画、caret。声明为设计初始态的 Skeleton 可捕获并写入 frame，其余缺失/意外骨架拒绝。
- PNG 必须实际解码且尺寸正确。背景资源也经 fetchFn 检查和图片解码，拒绝 HTML fallback、网络/字体失败；库的透明占位回退不会被当作成功。
- 同快照失败后文字仍可复制/全选，下载可重试；只有全部页成功才 packageExport 并使用 snapshot.filename。剪贴板 await 完成后才显示成功。标题与操作固定，长表单在对话框内部滚动。
- 来源清单新增 modern-screenshot 4.7.0 MIT；依赖变更仅该包，无无关更新。npm ci 一次，随后仅应用内安装这个精确版本。

## 实际证据

目录：[m06-frontend](../../tests/manual/ui-studio/m06-frontend/)。独立 harness 位于 `storage/frontend-browser-check.mjs`，只为检查挂载真实组件；未改 App、路由或原成员页。

| 检查 | 实际结果 |
| --- | --- |
| `node src/features/studio/storage/frontend-browser-check.mjs` | 退出0；`browser-2026-11-02T09-58-02.543Z.json` 同时含 M07 UI 旅程与 M06 首轮证据 |
| `FRONTEND_CHECK=export-only` 同命令 | 最终退出0；`browser-2026-11-02T10-04-00.195Z.json`、`browser-final.log`，4组导出检查 |
| `FRONTEND_CHECK=visual-only` 同命令 | 最终退出0；`browser-2026-11-02T10-09-53.465Z.json`、`browser-visual-final.log`，1440/768/375 对话框标题与下载按钮在屏内 |
| `npm.cmd run typecheck` | 最终退出0；`typecheck.log` |
| 应用 `npm run lint` 与最终 scoped oxlint | 均退出0；M07目录 `lint.log`、`lint-final.log` |
| `antd lint src/features/studio/export --format json` | 退出0，0 issues；`antd-lint.json` |
| `npm.cmd run build` | 退出0（含类型检查）；`build.log`。旧应用入口未切换 |
| `storybook.cmd build --output-dir storybook-static-export-library` | 最终退出0；`build-storybook-final.log`，包含本次独立 Stories |
| Pillow 独立解码 | 12张真实 PNG 全部可解码、尺寸与 manifest 相等，每张超过100种 RGB 颜色；`png-decode.json` |
| `node src/features/studio/export/production-browser-check.mjs` | 退出0；`production-results.json`，从构建后的 Storybook 真正下载并解码1440px页面，验证 iframe 外部CSS链接与核心命名/修订 |

`manifest.json` 对应 `ui-system-frontend-reference-f65164c7-1f74-4064-a2c3-e87f74d12723.zip`：4页 × 3设备共12张真实图，工作稿修订3。ZIP 内 prompt 与面板文字逐字一致，project.json 与 manifest 版本相等，准备后改用途不会混入。all 实际 ZIP `ui-system-frontend-reference-120d0589-82a9-4bb9-bc3d-70dde999c6f2.zip` 含三份单页文档，只有来源匹配项为工作稿修订3，另两份原稿修订0。

浏览器检查还覆盖自由稿 all 禁用说明、剪贴板拒绝后全选、延迟写入完成前无成功反馈、单页捕获异常不产生下载且保留提示词；真实 CSS 图片缺失与字体失败均抛出带页名的错误，详见 `asset-failure-results.json`。M07保存失败后同内存稿仍能生成提示词及全选手动复制，见 M07 报告。

已打开查看真实 `website-desktop/mobile.png`、`admin-desktop.png`、`dialog-375/768/1440.png`、失败截图，核对字体/中文、背景覆盖、手机内边距、完整表格高度及无编辑层。曾发现对话框手机底部操作越界，已改为限高 flex 容器和独立滚动 body，最终三视口按钮边界断言通过。

构建产物在 `showcase/app/storybook-static-export-library/`（未提交）；本轮保留静态服务 `http://127.0.0.1:6018/`，导出 Story 为 `/iframe.html?id=studio-export--final&viewMode=story`，项目库为 `/iframe.html?id=studio-library--library&viewMode=story`。这是独立模块入口，不是 M08 首页切换。

## 失败保留与环境

各 `browser-日期.json`、`browser-attempt-*` 保留原失败。初期 harness 的 UTF-8 header、Ant Design 两字按钮自动空格与退出动画选择器已修正；未知组件按既有核心的精确字段路径 `project.cart[0].componentId: unknown component` 检查，未更改 Schema 或其拒绝条件。真实资产检查发现开发服务器为缺图返回200 HTML，首次被截图库当资源接受；已拒绝这种响应并检查图片解码，失败断言保持且最终通过。类型的递归 Frozen<Json> 展开、一次 JSX 括号错误及 PowerShell 的 npm 参数转发错误均有原日志，已修正而未降低检查。

Windows 10.0.26100；Node22.23.4/npm11.16.0，React19.3.1/Ant Design6.6.7，Chrome156.0.8078.74，zh-CN、Asia/Shanghai、DPR1，系统字体（项目既有系统字体栈，无下载字体）。仅专用临时 profile 和独立 origin；路径见每次 browser JSON。Build 有既有大 chunk 警告，npm 安装提示4项开发链 moderate，未扩大依赖更新。CLI 提示自身可更新，但遵守本次不全局安装/更新的约束。

没有重跑核心22/18项或 M01～M04全套，没有像素基线、公共风格晋级或 CI/远程发布。产物和可消费 API 已交协调者；协调者仍需在 A 最终 M05 工作稿旅程接入本面板，核对实际用户编辑后的导出，再决定 M06 整体验收。

## A 最终 renderer 的增量复验

上述首批12张图、完整旅程和 production-reference.zip 对应 **B f384a64 + A b5d934f**，不把这些旧图片称作 A 最终 renderer 的全矩阵截图。协调者后续把 A `b5d934f..ad8dff1` 的 DocTree.tsx、doc-tree-style.ts、doc-tree.css 应用到本工作区，修正 free 内容起点、flow 忽略保留的自由坐标及真实按钮的字色/背景。仅针对这些变化补验，没有重跑原矩阵。

新增 `StyledFree/StyledFlow` 独立 Stories 和 `renderer-browser-check.mjs`；均用现有核心命令创建真实 workingDoc，不复制 DocTree。以更新后**构建的 Storybook** 真正点击导出：free 桌面/手机及保留 x/y 的 flow 桌面共3张PNG，ZIP内 JSON/manifest/PNG 同修订，free为6、flow为7。`renderer-results.json` 记录实际控制样式（字色 rgb(30,58,138)、背景 rgb(219,234,254)、24px）及解码后颜色像素起点：free桌面(152,112)、手机(32,56)，与容器padding加设备坐标相等；flow 的position不是absolute、x=32，文档仍保留自由坐标。真实页面与捕获均正确消费 A 最终修复。

`typecheck-renderer.log`、`lint-renderer.log`、`build-renderer.log`、`renderer-browser.log` 均退出0。已打开查看 `renderer-free-desktop/mobile.png`、`renderer-flow-desktop.png`；代表材料使用可容纳文案的160px高度与有对比度的蓝色组合。6018静态服务已更新至该组合，代表入口为 `/iframe.html?id=studio-export--styled-free&viewMode=story` 与 `styled-flow`。最终三文件依赖仍归 A，由协调者连同 B 两次提交整合。
