# M05 编辑器前端：Codex A 接续交付

2026-11-02。M05 前端范围完成，交协调者整合验收；M07 的真实项目库保存/关闭重开旅程仍由 Codex B 与协调者接线。本轮没有进入 M08，也没有把 JSON 重载当作本地持久化验收。

## 交付与使用

- 基线：`e94ce86677a0507bcbb09fca22ae2d797ab9a9f8`，启动时工作区无未提交修改。继承的是原 ZCode 未验收草稿；本轮执行者为 **Codex A**。
- 独立接口提交：`b5d934f`，`DocumentPreview` 增加可选 `runtime?: { active: boolean; reducedMotion: boolean }`。原 `doc/pageId/device/mode/label/editor` 调用保持，省略 runtime 沿用原行为。提交后已通过 Dispatch 通知协调者，供 B 捕获时显式冻结。
- 前端实现提交：`308797f320ea621754a571ed75e5f0084586ee70`。后续提交补验收 fixture/脚本、报告与证据，生产实现不再改动。
- 保留服务：`http://127.0.0.1:6015/?path=/story/studio-editor--journey-from-comparison`。选择「确认分组并生成」→「生成方案」→选方案并交接或「都不喜欢，自己拼装」→「进入编辑」。
- 直接体验：`studio-editor--cross-container-drag`（跨容器手势）、`studio-editor--free-overlap-and-mobile-clip`（层级/裁切）、`studio-editor--runtime-interactions`（真实运行）。

### 复用的现有能力

保留 StudioEditor 三栏草稿、CATALOG.fields、registry.validateProps、commands/history/executeBatch、createWorkingDoc、resolveStyle 与 free-layout 诊断。候选比较和 StudioSelectionWorkbench 的既有交接调用链实际验证通过，未为此改写成熟调用者。核心 commands/types/schema、export、storage、package/lock 均未修改。

### 本轮修复

- 固定设备画布为 1440/768/375 CSS px；默认编辑缩放 50%，运行预览恢复真实 100%，不沿用画布缩略比例。修正预览样式选择器，使窄屏预览不被编辑区 padding 截去一侧。
- free 容器增加内容区定位上下文，padding 和缩放坐标一致；原始过宽节点保持真实宽，reset-node-style 留下裸 width/height 时仍有确定尺寸。流容器忽略保留的自由坐标，切回 free 后恢复。
- pointer capture 保留完整手势；pointermove 仅会话视觉，pointerup 一次 executeBatch。支持 free→flow 与 flow→free 的真实跨容器拖放，批量移动/定位一步撤销；Esc 取消不提交。
- 树可选择页面根，根节点不提供非法跨页移动；面板补充可键盘操作的跨容器/跨页目标。复制、删除、顺序/层级继续消费既有命令。
- 草稿按节点/设备/scope 切换重置；同节点撤销同步文本/数字。Esc 取消输入不触发旧闭包 blur，IME Enter 不提前提交。宽高字段重置同时删除对应 mode，free 基础必需宽高不提供非法单字段删除。
- 旧 desktop override 遮挡 base 的提示与显式编辑/重置保留，当前写入范围显示准确；未静默删除覆盖。按钮实际颜色与字体消费文档字段，而非仅改变外层空白。
- Esc 从运行态回到原选中节点焦点；持续动态、Tabs、Dialog、Hero 轮播和输入只在运行态内变化，退出后重挂载初始状态。
- 修左树自动最小宽度溢出；补独立诊断列表，越界节点即使在画布外也可定位。375px 工具栏、预览入口和限制说明可见。

## 验收依据

环境：Windows、Node `v22.23.4`，Chrome 版本见 [浏览器原始记录](../../tests/manual/ui-studio/m05-frontend/browser-repaired.json)，DPR 1、zh-CN、Asia/Shanghai、1440×900 / 768×1024 / 375×812。使用本机系统字体栈，没有下载字体；无跨浏览器或真实手机声明。

### 机器检查

所有命令在 `showcase/app` 执行，未安装全局工具或增加依赖。

| 命令 | 退出码与结果 |
| --- | --- |
| `npm ci`（一次） | 0；250 packages；锁文件未改；报告已有 4 moderate vulnerabilities，未运行自动修复 |
| `npm run typecheck` | 0；最终也由 build 内置 typecheck 覆盖 |
| `node node_modules/vitest/vitest.mjs run src/features/studio/editor/adapter.test.tsx src/features/studio/editor/free-layout.test.ts src/features/studio/editor/doc-tree-render.test.tsx src/features/studio/document/doc-tree-style.test.ts` | 0；4 files、33 tests，12.80s；同一检查结果复用，未复跑核心已验收 22 项 |
| `npm run lint` | 0；[日志](../../tests/manual/ui-studio/m05-frontend/lint.log) |
| `antd info Button --version 6.6.7 --format json` / `antd lint src/features/studio/editor/StudioEditor.tsx --format json` | 0；lint issues=[]；CLI 更新提示未越过本轮禁止全局安装/更新的授权 |
| `npm run build` | 0；[日志](../../tests/manual/ui-studio/m05-frontend/build.log)；应用入口仍为原成员页，未切换首页 |
| `node node_modules/storybook/dist/bin/dispatcher.js build` | 0；[最终日志](../../tests/manual/ui-studio/m05-frontend/storybook-build-final.log)，实际包含编辑器 Stories |
| `node src/features/studio/editor/browser-check.mjs`，失败后用 CHECK_FILTER 只复核受影响组 | 首轮 1，修正后分组均 0；最终 [12 组汇总](../../tests/manual/ui-studio/m05-frontend/browser-final-summary.json) 逐项关联有效原始记录 |
| `node src/features/studio/editor/zoom-check.mjs` | 首轮 1，独立 persistent profile 后 0；[真实 200%](../../tests/manual/ui-studio/m05-frontend/zoom-results.json) |
| `node node_modules/oxlint/bin/oxlint --deny-warnings src/features/studio/editor/zoom-check.mjs` | 0 |

Vitest 仅增加已安装 React 插件，以便新增 DocTree SSR 测试使用应用的 automatic JSX transform；没有改 package/lock 或扩大旧测试范围。应用与 Storybook 保留 >500kB chunk 警告，均退出 0；未为消警告改包体门槛。

### 12 组真实浏览器结果

1. free 在 padding=24、50% 缩放下按内容坐标拖动、八向手柄之一真实缩放；每次 revision +1，pointermove 不更新文档，取消不更新，撤销恢复完整 nodes。
2. 手机裁切提示可定位；独立修正 mobile x/y，base 深比较不变；改变 children 层级、下载真实 JSON、删节点后从文件重载，项目深比较相等；free 重置裸尺寸及 1200px 原始超宽实测正确。
3. 同节点文本/数字撤销、Esc 草稿取消、设备切换不误写新 scope；真实 resize 写 base width=440，desktop override width=400 保留并提示遮挡；显式编辑/重置覆盖，不清 base。
4. 空容器插入同一按钮，改文字和真实按钮背景，复制/删除，行列/网格切换，键盘目标跨容器与跨页；候选与 sourceCart 深比较不变，preset 只改工作稿。
5. 真实 Tabs 切换、EditDialog 打开、Hero 下一项、Progress 定时推进；输入框 Ctrl+Z/Delete 与 IME 不改设计；Esc 回原节点，运行暂态不保留；画布 Delete 才删除选中节点。
6. 从真实分组确认/比较进入喜欢的第二方案与不喜欢后的空容器；空稿无 dt-leaf、插入区保留全部 6 项。
7. 显式 runtime={active:false,reducedMotion:true} 实际进入组件，持续推进禁用并显示手动推进说明；SSR 同时证明省略 runtime 仍 active=true。
8–10. 三个真实 viewport 的工具栏/限制说明/运行预览；文档真实 offsetWidth 分别 1440/768/375，页面无全局横溢；运行态不使用编辑缩放。
11. free→flow、flow→free 两次实际 pointer 手势（含 padding/zoom），各为一个 batch，撤销恢复全部节点。
12. 宽高/padding/gap/radius/字体角色/字号/字重/文字色真实写入与按钮 computed style；设备单字段重置保留 base；free→column→free 保留位置数据且真实定位切换。

另测真实 Chrome 200% 页面缩放：Chrome settingsPrivate 读回 2；原生外宽1440不变、CSS viewport 从1440变720、DPR从1变2，body zoom 和 visualViewport.scale 都为1。工具栏、窄屏限制说明、进入预览与 Esc 返回可用，页面无横溢；使用独立临时 profile，没有修改用户浏览器配置。

### 已打开人工查看的截图

- [三栏与属性选中](../../tests/manual/ui-studio/m05-frontend/free-selected-final.png)、[手机越界提示与单设备范围](../../tests/manual/ui-studio/m05-frontend/free-mobile-warning-final.png)。
- [1440 编辑](../../tests/manual/ui-studio/m05-frontend/editor-1440.png)、[375 工具栏/限制说明](../../tests/manual/ui-studio/m05-frontend/editor-375.png)。
- [1440 运行](../../tests/manual/ui-studio/m05-frontend/preview-1440.png)、[768 运行](../../tests/manual/ui-studio/m05-frontend/preview-768.png)、[375 运行](../../tests/manual/ui-studio/m05-frontend/preview-375.png)。检查对象为实际组件与可操作区域，没有采用页脚/空白截图。
- [真实 200%](../../tests/manual/ui-studio/m05-frontend/zoom-200.png)：主要操作未被截断，限制与快捷键说明可读。

### 失败保留与修复

- 浏览器首轮定位使用了不存在的「文字/确认页面分组」和带 options 的 exact label；[首轮原结果](../../tests/manual/ui-studio/m05-frontend/browser-initial.json) 保留。改为 CATALOG 实际「按钮文字」、实际确认按钮和正确 label，没有改产品文案迎合测试。
- 按钮颜色过渡期间立即 computed style 断言失败；保留在 [修复轮结果](../../tests/manual/ui-studio/m05-frontend/browser-repaired.json)，改为先断言文档准确 #123456，再等待真实 computed color 到目标值。样式 reset 轮的按钮 title 定位错误保留于 [手势轮](../../tests/manual/ui-studio/m05-frontend/browser-gestures-final.json)，最终定位实际 title 后通过。
- lint 曾报 `StudioEditor.tsx:127:84 react-hooks(exhaustive-deps) missing dependency: exitPreview`；改为 useCallback 与准确依赖，最终 lint 0。新增测试曾报 TS2339 `flow.nodes.leaf` 推断缺失；给测试 fixture 标明 DesignDoc，最终 build/typecheck 0，未改实现断言。
- 启动命令先因 npm 参数转发、随后因 Storybook bin 路径错误退出1；读取 package.bin 后改用实际 dispatcher.js，6015 正常运行。未重复安装。
- 200% 首轮普通隔离 context 无法打开 Chrome settings，记录在 [zoom-initial](../../tests/manual/ui-studio/m05-frontend/zoom-initial.json)；改为独立 persistent profile，使用真实浏览器缩放通过，没有以 CSS zoom 冒充。

## 整合责任与剩余边界

- 协调者整合 A 的 DocTree/editor 与 B 的 capture/Dialog/Library，B 可直接使用 runtime 接口；A 未接管这些文件或把导出/项目库接入共享 workbench。
- 工作稿 JSON 恢复已证明位置、参数、override、层级与来源保留。M07 产品 UI 的保存、真浏览器关闭重开、导入新 ID，以及 M06 同修订参考包旅程由 B 和协调者完成，不计为本报告已验收项。
- 未运行旧 M01–M04 全套、36 个封面或旧核心22项；未 push/PR/merge/清理 Worktree。远程 CI 未触发，最终跨 owner 候选的 CI/完整旅程由协调者在集成阶段执行。
- 保留分支 `codex/ui-studio-m05-finish`、当前服务、会话和 Worktree；不自行进入下一个模块。
