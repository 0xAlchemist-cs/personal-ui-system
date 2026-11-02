# UI Studio 集成阶段 1｜M05→M06/M07 整体消费接线与验收

2026-11-02。执行者 ZCode（本 Worktree 唯一前端 owner），基线 `a6d446c`（协调者预组合：A `ad8dff1` + B `4abec9e` 交付输入 + 已完成 navigation 核心）。本阶段不改默认 App：`App.tsx` 仍渲染旧成员页，M08 首页切换待本报告后的 Gate 确认。

## 实际接线接口（供协调者与后续 M08 核对）

消费宿主 `features/studio/StudioWorkbenchHost.tsx`：

```tsx
<StudioWorkbenchHost />   // Story: Studio/集成工作台 · studio-integration--consumption-host
```

- 无会话 → `<ProjectLibrary onOpen={setSession}/>`；有会话 → `<ProjectSaveBoundary session onChange onLeave>` 包真实 `StudioSelectionWorkbench`，children 接 `{project, commit}`。一项目一个 saver（Boundary 按 project.id keyed），宿主不另建 saver/project/history。
- 确认事件：`onConfirm={event => commit(event.project, {alternatives: event.alternatives, confirmedInputKey: event.inputKey})}` —— M03 新确认同步写入 sidecar。
- 其余完整编辑：`onProjectChange={next => commit(next)}` —— 保留已载入 sidecar；编辑器手势完成才上行（StudioEditor 既有行为），指针中间态不进 saver。
- 打开会话：`initialAlternatives={session.metadata?.alternatives}` 恢复备选导航；`requiresReconfirmation`/`confirmationIssue` 由 Boundary 既有 alert 呈现，Workbench 落分组步骤作门禁（空白新项目除外，直接进图库）。

`StudioSelectionWorkbench` 新增可选出口（旧 `initialProject`/`onConfirm` 用法不变，全部旧 Story 未改仍可用）：

| 出口 | 语义 |
| --- | --- |
| `project?: StudioProject` | Boundary 上行项目引用；内部状态与其同步（同引用不重放） |
| `onProjectChange?(next)` | 每次完整项目变化上行（编辑手势、候选接受/交接、购物车/分组、导出回写）；确认事件除外 |
| `initialAlternatives?` | 打开时恢复 sidecar 备选导航 |
| `requiresReconfirmation?` + `confirmationIssue?` | 门禁：有内容会话落 02 分组并显示原因 |
| 顶栏「导出实施参考」按钮 + 内嵌 `<ExportDialog project onProjectChange={applyChange} onClose/>` | 有 workingDoc 即可用；回写经 commit 进 saver |

编辑器 keep-alive：进入过编辑器后 `StudioEditor` 保持挂载（非编辑视图 `hidden`），同项目切 02/03/04 不重建 history；外部 JSON 重载与换项目仍按 StudioEditor 既有外部替换规则重建。`cart.css` 新增 `.sc-topbar-actions` 与 `.sc-selection[hidden]{display:none}` 两条规则。

未改动：`App.tsx`、`main.tsx`、navigation 纯核心、storage/export/editor 核心、Schema/commands、package 与 lock（仅 `npm ci` 安装一次，锁文件未变）。

## 验收证据

目录 [integration-phase1](../../tests/manual/ui-studio/integration-phase1/)。环境：Windows 10.0.26100、Node v22.23.4、Chrome 156.0.8078.74（channel chrome，专用临时持久 profile + 独立 origin）、zh-CN / Asia/Shanghai / DPR1、1440×900、系统字体栈。

### 原始日志恢复（2026-11-02，Codex）

本次在固定基线 `f5eb522b6dbc9f05bc5d32eda9a4d1375cf5040e` 上修复四份附件缺失。原 ZCode 命令从 `ui-studio-integration-zcode/showcase/app` 将日志重定向到 `../../../tests/manual/ui-studio/integration-phase1/`，实际落在 **Worktree 父目录** `personal-ui-systerm/tests/manual/ui-studio/integration-phase1/`，未进入原提交。四份真实原日志已从该位置逐字节复制至本报告附件目录，保留 UTF-8、原换行和 ANSI 控制序列；[恢复来源与原会话命令/输出](../../tests/manual/ui-studio/integration-phase1/log-recovery-provenance.json)记录绝对来源、文件大小、原修改时间和会话 part ID，路径仅用于追溯，不作为运行依赖。

原只读会话 `sess_1b9392fe-0e1a-4ab0-94f0-5dc4bc29ed45` 的实际输出分别为 `typecheck exit=0`、`lint exit=0`、`build exit=0`、`storybook exit=0`；文件修改时间为北京时间 19:18:27～19:19:22，与原命令时间相符。Storybook 日志列出 `StudioWorkbenchHost.stories-DjZSdGEb.js` 产物并记录成功结束；应用构建保留 >500kB chunk 警告，Storybook 保留构建警告。本次没有重新安装依赖或重新运行四项检查；以下仍为原阶段 1 历史检查结果，不是新基线或 M08 候选的重新验证。

原 [browser-results.json](../../tests/manual/ui-studio/integration-phase1/browser-results.json) 的 11 组 checks、11:17:09.603Z～11:17:36.070Z 旅程及截图/ZIP 保持原样。父目录中另存的失败浏览器产物未用于替换本报告的有效浏览器证据。

| 检查 | 结果 |
| --- | --- |
| `npm ci`（一次安装） | 0；250 packages；`git status` 确认 package/lock 未改 |
| `npm run typecheck` | 0；[typecheck.log](../../tests/manual/ui-studio/integration-phase1/typecheck.log) |
| `npm run lint`（应用） | 0；[lint.log](../../tests/manual/ui-studio/integration-phase1/lint.log) |
| `oxlint --deny-warnings` 新增 .mjs/.tsx 两文件 | 0 warnings / 0 errors |
| `antd lint` StudioSelectionWorkbench.tsx、StudioWorkbenchHost.tsx | 0 issues（JSON） |
| `npm run build` | 0；[build.log](../../tests/manual/ui-studio/integration-phase1/build.log)（含内置 typecheck；入口仍旧成员页） |
| `node node_modules/storybook/dist/bin/dispatcher.js build` | 0；[build-storybook.log](../../tests/manual/ui-studio/integration-phase1/build-storybook.log) 含 studio-integration 新 Story；产物目录验证后清理，日志保留 |
| `node src/features/studio/integration-browser-check.mjs` | 0；[browser-results.json](../../tests/manual/ui-studio/integration-phase1/browser-results.json)，11 项 checks 全过、无 pageerror |

### 真实浏览器旅程（两入口，专用浏览器进程三次启停）

J1「喜欢一套进入修改」（项目 集成旅程项目）：

1. 项目库表单新建 → 工作台图库；逐张打开详情并「加入购物车」Fixture B 五项（侧栏导航/搜索筛选/数据概览/成员表格/分页导航）；建议分组 + 手动勾选两个可跨页项；确认分组 → **sidecar {alternatives:{}, confirmedInputKey=groupingInput} 800ms 落盘**，重读 `loadProjectSession` 验证 `requiresReconfirmation=false`、key 一致。
2. 生成方案 3 套 → 第二套「使用此方案并交接」→「进入编辑」：workingDoc 修订 0 + sourceVariantId 持久化。
3. 属性面板真实编辑（基础 padding 20，fill+Enter 一次完整提交）→ 修订 1 → 800ms 已保存到本机。
4. 顶栏「导出实施参考」：填用途 + 三项技术栈 → 准备导出版本 → 下载完整参考包 → 解包 `project.json`/`prompt.md`：**用途/栈回写已 commit，ZIP 修订 = 存储修订 = UI 修订 1**，工作稿未丢。证据 [j1-reference.zip]。
5. 同项目切 02→03→04：undo 可用（history 保留），撤销→修订 0、重做→修订 1。
6. 「下载项目 JSON」→「从 JSON 恢复」同一文件：恢复成功且 **undo 禁用（history 重建）**。
7. 「保存并返回项目库」（flush）→ **关闭整个浏览器进程** → 同 profile/origin 重开：会话逐字段相等，恢复到编辑视图，用途/栈/sidecar 完整。证据 [j1-reopened-editor.png]。
8. 重开后向购物车再加 Button（使 sidecar 过期）→ 离开 → 再关进程重开：打开后**落 02 分组 + 明确「重新确认」原因**，工作稿修订不变。证据 [j1-stale-sidecar-gate.png]。

J2「全部不喜欢自己拼装」（项目 自由拼装旅程）：新建 → 图库加入 Button → 显式建页「工具页」并勾选归属 → 确认 → 生成 → 「都不喜欢，自己拼装」→ 空结构 + 插入区 → 插入 Button 修订 1 → 800ms 保存；导出对话框 **all 选项如实禁用并说明**，final 包修订 = 存储修订（flush 后核对）；再次关进程重开恢复 Button/修订/用途。证据 [j2-free-reference.zip]、[j2-reopened-editor.png]。

## 失败保留与修复过程

- 首版 harness 页面把裸 `import React from 'react'` 写进 vite html-proxy 内联脚本，依赖优化时序，稳定复现 500；改为真实入口文件 `integration-host-entry.tsx`（同应用 index.html→main.tsx 模式），并加 Node 侧自检（入口 `?import` 必须先 200 再放浏览器）。中途根路径深度算错一层（studio/ 比 storage/ 浅一级）导致 /src 404，已修正并由此解释了内联失败。
- 其余逐项修复均保留原失败截图（failure-*.png 六张）：加入后自动落分组视图需回图库再选；`.se-tree-kind` 需限定 `.se-toolbar`（树节点同名类，strict mode）；建议分组不覆盖可跨页项，由真实勾选补齐；单独基础控件无建议页面，需先建页；全新空项目不落「重新确认」门禁而是图库（门禁只对有内容会话生效，宿主内实现）。
- 一次诊断性运行 B 的 `frontend-browser-check.mjs`（visual-only）改写了 m06-frontend 三个证据文件，已 `git checkout` 还原并删除新增时间戳文件；该诊断未计入验收。

## 边界与剩余

- 本阶段只做新增跨模块旅程，未重跑旧 33/22/18 项矩阵、36 封面或旧核心存储测试；旧 17 Story 与旧成员页断言未动。
- `StudioWorkbenchHost` 尚未挂到 `App.tsx`（阶段 2 待 Gate 后按 M08 卡实施首页/路由/懒加载/收藏/旧成员页路由）；当前体验入口为 Storybook `Studio/集成工作台` 与 harness 页面。
- 主分支/CI/push 未触碰；桌面快捷方式仍指向主检出 main，未验证新首页。
