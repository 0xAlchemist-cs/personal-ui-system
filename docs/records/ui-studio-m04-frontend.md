# M04 前端｜三套结构方案比较的界面消费与文档树预览

## 可用结果

前端实现提交：本分支 `zcode/ui-studio-m04-frontend` 的本次前端 commit（见下）。核心依赖为协调者应用的 Codex 提交 `8f8ebc7c661087c7b082f15f4fcb8a1cf5ce77c1`（相对基线 `d8066ff` 的 generate/rules/signature/fixtures、working-doc、归一化 groupingInput、Hero 与 row 元数据）。**两者共同构成当前测试候选**；核心来源文件是明确依赖快照，不是本前端实现成果，本提交不包含它们。

现在从图库选件、确认分组后进入第 03 步「方案比较」：生成最多三套真实候选、按页面与三设备比较、换一批避开已展示结构、选定或自由拼装交接工作稿；已有工作稿不会被重新生成覆盖。比较预览使用新的递归文档树渲染器，与图库共用同一注册表业务 renderer。

- [文档树预览（设备/页面可切换）](http://127.0.0.1:6014/?path=/story/studio-doc-tree--document)
- [方案比较 · 官网旅程](http://127.0.0.1:6014/?path=/story/studio-candidates--journey-a) · [后台](http://127.0.0.1:6014/?path=/story/studio-candidates--journey-b) · [仅 Button](http://127.0.0.1:6014/?path=/story/studio-candidates--journey-c)
- [已生成候选的直接比较（Fixture B）](http://127.0.0.1:6014/?path=/story/studio-candidates--comparison) · [已交接状态](http://127.0.0.1:6014/?path=/story/studio-candidates--handoff)
- [证据索引](../../tests/manual/ui-studio/m04-frontend/README.md)

6012/6013 旧服务未动；默认应用入口仍为成员页（保留至 M08）。

## 实现与复用

| 文件 | 职责 |
| --- | --- |
| `document/doc-tree-style.ts` | 纯样式计算：Paint→Token 变量、宽度 min()/fill、resolveStyle 合并、容器三设备计划、flex 行子项语义 |
| `document/DocTree.tsx` | 递归文档预览：容器按 rootNodeId/children 真实布局，叶子复用注册表 renderer，循环引用与缺失节点可定位报错 |
| `document/doc-tree.css` | 帧样式、`[data-device]` 设备规则（组件移动行为不依赖真实视口）、表格局部滚动 |
| `document/DocTree.stories.tsx` | 三页演示文档（手搭，覆盖全部容器规则与 Hero media-text） |
| `layouts/CandidateComparison.tsx` | 比较页：生成/换一批/耗尽/错误/禁用/空态、页面与三设备切换、选定与自拼真实交接、已交接稿件状态 |
| `layouts/layouts.css` | 比较页样式（纵排全宽候选，不挤缩略图；窄屏可用） |
| `layouts/CandidateComparison.stories.tsx` | JourneyA/B/C、Comparison、Handoff 五个 Story，用真实 fixtures 与真实 generate |
| `cart/StudioSelectionWorkbench.tsx` | 第 03 步接入：确认事件直通比较页；调试事件/项目块移出视图条件 |
| `gallery/components/SectionDemo.tsx` | Hero `media-text` 真实 DOM 顺序调换（文案/轮播不动） |
| `gallery/gallery.css` | `.sg-hero--media-text` 双列轨道；其余复用既有规则 |
| `document/tree-check.mjs`、`layouts/browser-check.mjs` | 两个 Playwright 浏览器检查脚本 |
| `document/doc-tree-style.test.ts` | 13 个纯函数用例 |

复用 M02 注册表 renderer 与 StudioPreviewProvider/PreviewRuntime（离屏暂停、减少动态）、M03 确认事件与 groupingInput 语义、M01 resolveStyle。未新增依赖、未改锁文件、未改核心文件。

## 接口消费要点（供协调者/Codex 知悉）

1. **生成基础合并历史**：`generateCandidates` 传入 `{ ...event.project, generationHistory: project.generationHistory }`。确认快照本身没有已接受批次的历史签名；不合并时「换一批」会重复已展示结构（浏览器检查第 3 项曾真实失败后修复）。与契约「调用者在接受显示后追加签名、生成器先过滤历史」一致。
2. 设备规则按协调者最新口径实现：普通 row 仅桌面横排，tablet/mobile 纵向堆叠；mainRatio row 桌面 `Nfr 1fr`（grid 扣 gap），tablet/mobile 单列且 mainIndex 主区在前；grid 平板最多两列、手机一列；fixed 宽度 `min(Npx,100%)` 居中。
3. flex 行内 `widthMode:fill` 的子项映射为 `flex:1 1 0%`、fixed 为 `flex:0 0 auto`，避免 `width:100%` 兄弟饿死固定侧列（240px 导航列曾真实塌缩为 0 后修复，附单测）。
4. 备选导航不渲染由核心 explanation 说明，前端原样展示差异说明，不丢 sourceCart。

## M04 验收对应（前端范围）

- [x] Fixture A：三套唯一 signature、真实预览、换一批与旧集合无交集（浏览器断言）。
- [x] Fixture B：三套不同差异说明，后台预览含真实表格（Comparison Story + 浏览器断言）。
- [x] Fixture C：1 套真实候选 + `candidateCountMessage` 限制说明，无重复填充。
- [x] 三设备真实渲染：帧宽断言 1440/768/375；设备规则（2:1 轨道、240→fill、堆叠、网格收敛、720 阅读宽居中、菜单折叠、Hero 窄屏堆叠媒体在前）逐项布尔断言。
- [x] 选定→`createWorkingDoc` 深拷贝交接；自拼→按分组空容器、购物车保留；候选原稿不变。
- [x] 已有工作稿：重新生成后逐字段不变；来源标注（方案 X/自由拼装）；无编辑器时明确「编辑器由后续模块提供，不伪造完成」。
- [x] 过期：购物车变更后生成/选择/自拼禁用并说明，旧候选与工作稿保留。
- [x] 键盘：设备 radio 方向键切换、页面 select Home/Arrow 切换均断言生效。
- [x] 无 AI 网络请求、无 API Key；生成仅在用户点击时发生，不在 render 中执行。

核心侧（规则枚举、signature 稳定性、focused 16 项）由 Codex 报告覆盖，未重跑。

## 实际检查

环境：Windows，Node 22.23.4，React 19.3.1 / antd 6.6.7 / Storybook 10.6.3 / Vitest 5.0.5 / Playwright 1.62.1（锁文件安装，`npm ci` 一次）；Chrome headless（channel chrome），zh-CN，Asia/Shanghai，DPR 1，reduced-motion=reduce。6014 为本次独立服务。

| 命令 / 检查 | 实际结果 |
| --- | --- |
| `npm ci`（showcase/app） | 退出 0，一次性安装，未改锁文件 |
| `npx vitest run src/features/studio/document/doc-tree-style.test.ts` | 退出 0，1 文件 / 13 用例通过 |
| `npm run typecheck` | 最终退出 0；期间一次未用常量错误已修复 |
| `npm run lint` | 最终 0 warnings 0 errors；期间两次脚本未用变量已清理 |
| `node node_modules/vite/bin/vite.js build` | 退出 0；chunk-size 提示为既有现象 |
| `node src/features/studio/document/tree-check.mjs` | 最终退出 0，4 组断言通过，0 pageerror；[结果](../../tests/manual/ui-studio/m04-frontend/tree-results.json) |
| `node src/features/studio/layouts/browser-check.mjs` | 最终退出 0，11 项断言通过，0 pageerror；[结果](../../tests/manual/ui-studio/m04-frontend/browser-results.json) |

迭代中的真实失败（保留证据，未删除）：`px` 后缀解析 NaN、Story 叶子漏传 composition、Story iframe 未载 gallery.css、设备切换后的测量竞态、flex 兄弟饿死 240px 侧列、签名展示截断碰撞、`studio-project` 调试块仅在第 02 步、生成快照缺历史导致换批重复、来源标签少「方案」二字、键盘断言方向；每次只做对应修复后复跑，未降低断言。截图 11 张均已实际打开查看（含 375×812 真实视口），无遮挡/截断/溢出。

未执行：旧 M01–M03 套件、36 封面、核心 focused 16 项、Storybook 静态构建、e2e、跨浏览器；按指令不在本轮范围。

## 交接与剩余依赖

- 核心侧如发现 bug（例如历史合并口径、row 元数据边界）请协调者转 Codex；本前端不改核心文件。
- 工作台调试块移出视图条件对 M03 检查的选择器无破坏（元素仍在），但按指令未重跑 M03 浏览器脚本，留待协调者验收时复核。
- 备选导航的多页面场景（Fixture D 自由拼装页集合）已由自拼断言覆盖单页情形；多页备选渲染语义随核心 fixtures D 在集成验收时由协调者抽验。
- 无 push/PR/merge；`node_modules`、`.mimosa/`、`storybook-static`、6014 服务与核心未提交变更均不进入本前端提交；协调者保留核心 patch 并安排最终集成验收。
