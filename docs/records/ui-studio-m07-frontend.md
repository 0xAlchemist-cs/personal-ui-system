# M07 前端交付｜本机项目库与保存边界

独立项目库、收藏与保存边界已完成，真实浏览器按钮旅程及关闭浏览器进程后恢复已通过。执行者 **Codex B**，Task `task_e38c4dec834d` / Dispatch `ctx_870c4d5ede84`，基线 `e94ce86677a0507bcbb09fca22ae2d797ab9a9f8`、分支 `codex/ui-studio-export-library`。实现提交 `f384a64a8c3a3d4add771f7c5ce98c3e418bb9c9`，最新报告提交用 `git log -1 --format=%H -- docs/records/ui-studio-m07-frontend.md` 定位；本报告原旅程的真实导出部分使用 A `b5d934f` runtime 补丁。后续协调者已应用 A `ad8dff1` 最终 renderer，M06 对受影响的free/flow/按钮样式代表图完成增量复验；存储代码与已有持久化证据不受该渲染增量影响，未重跑项目库矩阵，A 文件仍未纳入 B 提交。

`Studio/本机项目库` 独立 Story 提供真实库操作。后续宿主使用：

```tsx
<ProjectLibrary onOpen={session => setSession(session)} />
<ProjectSaveBoundary session={session} onChange={setProject} onLeave={showLibrary}>
  {({project, commit}) => <Editor project={project} onCompleteEdit={commit} />}
</ProjectSaveBoundary>
```

API 路径在 `storage/ProjectLibrary.tsx`、`ProjectSaveBoundary.tsx`、`FavoriteButton.tsx`。onOpen 返回完整 ProjectSession（含 metadata/requiresReconfirmation/confirmationIssue），宿主须恢复 metadata.alternatives，并按 requiresReconfirmation 门禁生成，不只检查 planConfirmed。commit(project,metadata?) 只接完整编辑提交；一项目一个 saver，默认沿用载入元数据；M03 新确认时传新的 sidecar。离开走保存并返回，保存失败保留内存与 JSON 备份、显示明确离开确认；宿主不得直接卸载来规避 flush。系统关闭依靠 beforeunload 未保存提示，不能保证强制退出零丢失。

项目库无在编辑项目；应在 Boundary 完成离开后再显示。FavoriteButton 接 componentId/variantId，收藏与购物车无写入关联；失效收藏保留可删。文件经核心 prepare 摘要后确认新 ID 导入，错误不打开/替换项目。JSON 下载与存储写入独立。

## 实现与边界

- ProjectLibrary 提供新建、改名、复制、列名删除确认、打开、导入摘要/新ID确认；复用现有 projects/preferences 核心，不改 IndexedDB 平台、Schema 或 commands。
- ProjectSaveBoundary 通过 key 隔离每个项目的一份 saver，800ms 停顿只保存 commit 传入的完整提交。输入框在表单提交前不调用 commit；ExportDialog 也在准备时才完整回写用途/技术栈。状态区分未保存、正在保存、已保存与时间；旧写完成的版本门槛沿用核心 saver。
- 正常离开先 await flush；失败留在当前内存稿并提示，提供重试、JSON 备份、继续编辑和明确仍然离开。beforeunload 对未保存稿发浏览器原生提示；强制退出不保证零丢失。
- 打开返回完整 session 并展示 requiresReconfirmation 的原因；sidecar 从核心 loadProjectSession/openProject 恢复。M03 恢复 alternatives 与重新确认门禁仍由消费者按上述 API 接入。
- FavoriteButton 独立写 preferences，不写 cart。项目库保留失效收藏及删除入口。
- 文件先 prepare 摘要，无库写入；confirm 后才创建新ID并打开。坏JSON、未知组件、版本不支持均显示具体路径/问题，不改当前记录。JSON 备份不依赖存储写入成功。

## 实际验证

目录：[m07-frontend](../../tests/manual/ui-studio/m07-frontend/)。`storage/frontend-browser-check.mjs` 在独立 origin 挂载本库实际组件，使用专用临时持久 profile；不读取、清除真实用户库。

| 检查 | 结果 |
| --- | --- |
| 默认 browser harness | 退出0；`browser-2026-11-02T09-58-02.543Z.json`、`browser-run.log`，4组 M07 UI 旅程（另含 M06） |
| `FRONTEND_CHECK=storage-failure-only` 同命令 | 最终退出0；`browser-2026-11-02T10-16-44.049Z.json`、`browser-failed-save-operations.log`，未保存内存稿可生成提示词且拒绝剪贴板后可全选；真实IDB写事务abort后改名弹窗内可见错误、原项目不变 |
| 最终 typecheck | 退出0；M06目录 `typecheck.log` |
| 应用 lint / 最终 scoped oxlint | 退出0；`lint.log`、`lint-final.log` |
| `antd lint src/features/studio/storage --format json` | 退出0，0 issues；`antd-lint.json` |
| 应用 / Storybook 构建 | 退出0；M06目录 `build.log`、`build-storybook-final.log` |

真实 UI 操作依次验证：表单新建 → 两次完整编辑提交 → 较新内容800ms后保存 → 收藏 → 返回库 → 改名 → 复制 → 取消删除保留 → 列名确认删除 → 文件导入摘要前无写 → 确认后新ID且完整语义与原稿相等 → JSON下载与内存相等 → 三类坏文件不改记录 → 打开有效sidecar → 删除失效收藏 → 关闭整个持久浏览器 context/浏览器进程 → 同origin/profile重开。

重开后逐项比较全部 project session（购物车、页面分组、候选、generationHistory、工作稿、来源关系、手机/平板覆盖、sidecar、requiresReconfirmation）和 preferences 相等；真实“打开”按钮恢复较新用途。导入后的原项目仍在，未覆盖旧ID。保存失败使用 Boundary 的显式 write 接缝注入拒绝：UI撤销成功提示、保留最新内存JSON、离开要求确认；真实 ExportDialog 对同一失败稿生成包含“失败时仍保留此内存稿”的提示词，手动复制可用。

已打开查看 `library-desktop.png`、`library-mobile.png`、`unsaved.png`、`failed-save-prompt.png`；手机无横向越界，操作与错误可读。环境为 Windows、Chrome156.0.8078.74、zh-CN/Asia/Shanghai/DPR1，1440×900与375×812，系统字体；完整profile/origin与时间见上述JSON。共同构建/依赖信息见 [M06报告](ui-studio-m06-frontend.md)。

改名/删除/导入确认中的写入错误同时显示在活动弹窗内，避免被遮罩挡住；真实写事务abort旅程见 `library-operation-failed.png`。已保留独立静态 Storybook 服务 `http://127.0.0.1:6018/iframe.html?id=studio-library--library&viewMode=story`；它尚未接全局工作台路由。

原失败记录按时间保留，最终报告按明确文件读取，不以中间失败或 latest 指针替代有效组合证据。初期 harness 编码、自动按钮空格、对话框退出动画选择器与错误字段预期修正，以及一次后续括号笔误的原日志均保留；没有更改核心拒绝条件或重跑核心18项。

## 交接与尚待整合

M05 尚未验收，本 Story 使用真实核心项目/workingDoc与完整表单提交验证保存，不代表 M05 编辑器或全局完整旅程完成。M08 路由未接，未把用户设计写入 GitHub。协调者接入 A 最终工作台时，应把完整编辑提交接 commit、把 M03 新确认 sidecar 一并传入，并通过 Boundary 的离开路径切换到库；本轮不替 A 改 workbench/editor/renderer。M07 **整体仍待该跨模块整合验收**。
