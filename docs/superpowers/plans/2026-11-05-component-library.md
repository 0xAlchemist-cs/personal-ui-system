# 多来源效果组件库 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: 使用 writing-plans 对应的 executing-plans 按任务实施；只有用户明确选择并行执行时才使用 subagent-driven-development。步骤用复选框跟踪。本文件及关联 Prompt 是任务说明，不是派工、安装或发布授权。

**Goal:** 在现有系统中收录多来源的漂亮组件，每项能真实预览、试交互，并在旁边复制准确的中文 vibe coding 提示词。

**Architecture:** 保留现有36项的注册表、购物车和项目合同；新增轻量的效果目录及独立预览适配。外来组件在同一 Vite 应用的独立 HTML 预览页中运行，以 iframe 隔离 Tailwind、主题、游标和门户；不建第二个服务或自研画布。目录和提示词读取同一份组件元数据。

**Tech Stack:** 现有 React19.3.1、Vite8.3.5、TypeScript6.0.3、AntD6.6.7、Vitest5.0.5、Playwright1.62.1；新依赖只按已选组件的实际闭包引入并固定版本，不迁移 Next.js、不复制上游网站。

## 0. 已批准什么，本轮交付什么

2026-11-05 用户批准了[设计](../specs/2026-11-05-component-library-design.md)及“Magic UI 先行、React Bits 核对许可”的处理方式，随后要求先交计划书、流程、架构与分段 Prompt。**当前仅交付计划；下列实施步骤都未执行。**

源码起点为 `0e593daab279241a325b4c2e876c522f42072eb9`，当前设计/初始清单提交为 `0bd2dc8`。执行者启动时记录完整实际 HEAD，不将设计提交或本计划当作产品已实现证据。

### Global Constraints

- 低工程量优先：复用上游实现及本项目既有预览、复制/焦点模式；组件之间不互相依赖业务流程，不为未来画布搭框架。
- 初始范围为现有36项、Magic UI 固定版本的免费公开组件、React Bits 固定版本的免费公开组件。初始80/218是文件候选数，不是已验证组件数；最终分母由S00按公开目录与注册表核对。
- Magic UI 固定 `37ce829f18dd7d0a7219531a4249b664419933ea`。React Bits 固定 `4dc7b5b7772e1217c8fb8d2a7aa074302180e5b4`，当前许可待解决，不复制其组件源码。
- 首批和全量分开汇报，不把有封面、导入成功或外链可达称为真实预览验收通过。
- 本轮新组件只做目录、预览、中文提示词；不自动成为旧 DesignDoc 可编辑节点，不加伪“加入购物车”按钮。
- 原36项的购物车、收藏、设计属性、路由、风格 Provider、持久化、导出和工作稿历史保持原合同；旧组件也要补专属提示词。
- 不做 tldraw、无限画布、跨应用悬浮窗、全局工作台或AI后端；不默认安装 Impeccable hooks/live agent。
- 只在候选工作区写入；保留原未提交产物、既有服务和工作区。D目录main/5173用户入口不改、不停；执行前只读查空闲端口，给新服务标明来源。
- 本地相关提交可按任务形成检查点；push、PR、main合并、桌面替换仍需单独授权。CI门槛沿用[唯一验收约定](../../../tests/README.md)，不改工作流规避失败。

## 1. 读图式入口

- 产品体验、代码结构、类型边界、预览协议：[architecture.md](2026-11-05-component-library/architecture.md)。
- 已批准需求：[design.md](../specs/2026-11-05-component-library-design.md)。
- 原始文件级盘点：[inventory.json](../specs/2026-11-05-component-library-inventory.json)，保留为冻结输入，不覆写成进度表。
- 可直接派发的阶段任务：[S00](2026-11-05-component-library/prompts/S00-inventory.md)、[S01](2026-11-05-component-library/prompts/S01-preview-slice.md)、[S02](2026-11-05-component-library/prompts/S02-gallery-prompts.md)、[S03](2026-11-05-component-library/prompts/S03-magicui-expansion.md)、[S04](2026-11-05-component-library/prompts/S04-react-bits-license.md)、[S05](2026-11-05-component-library/prompts/S05-acceptance.md)。

## 2. 用户流程

```text
进入系统图库（不要求新建项目）
  → 看实际封面、名称、来源、用途
  → 按来源/效果类别筛选，或搜索
  → 点开组件详情
      ├─ 左：真实组件预览，可点击/悬停/滚动/输入
      └─ 右：用途、参数、依赖、来源许可、专属中文提示词
  → 一键复制，交给目标项目的 coding agent 使用
  → 关闭详情，焦点返回卡片，继续挑选
```

窄屏详情上下排列，提示词不压缩成小字；组件内部必要的横向区域局部滚动。加载失败留重试和关闭，复制失败保留可选择文本。没有匹配结果时清楚显示“清除筛选”。运行组件不写用户项目库。

## 3. 执行流与单一 owner

```text
S00 来源/许可/公开条目/依赖盘点
 ├─→ S01 3个真实代表组件纵向闭环 → S02 图库与逐项提示词
 │                                      → S03 Magic UI全量分批接入 ─┐
 └─→ S04 React Bits许可与历史版本调查 → 许可可用部分的接入批次 ────┤
                                                                 → S05 本地验收/交付
```

S04可以和Magic UI执行线独立推进。只有证据支持可用的React Bits来源才能进入接入批次；无法解决时其条目继续 blocked，整体报告为部分完成。S05可以验收Magic UI已就绪部分，但不能把全来源目标宣布完成。

若以后采用多worker：目录/宿主/消息协议/依赖锁文件各只有一个集成owner；来源接入owner只能改其来源目录和批次证据，依赖需求交集成owner统一安装。禁止多个worker同时写 GalleryPage、包锁或全局样式。默认可由同一执行者串行完成，不为六个阶段必造六名worker。

## 4. 分阶段实施步骤

### S00｜固定可执行清单，而不是先堆组件

**Files:** 新建 `showcase/app/src/features/studio/library/intake.json`、`intake.test.ts`；新增 `docs/records/component-library/sources.md`。冻结的初始spec清单只读。

**Interfaces:** 产生架构文档的 `IntakeItem[]`，按 `sourceId/componentId` 唯一；每项给出公开目录、源码、示例、许可和依赖闭包，不能用文件数直接当条目数。

- [ ] 读取固定版本 Magic UI 的 `apps/www/registry/registry-ui.ts`、`registry-examples.ts` 及组件依赖，核对80个TSX候选。记录缺失、内部辅助、重复实现的归属；每个公开条目必须有对应行。
- [ ] 写失败测试：重复ID、上游公开项漏行、无许可路径、verified无证据均失败。复用项目 Vitest，不另建测试栈。

```ts
import intake from './intake.json';

expect(new Set(intake.map(item => item.id)).size).toBe(intake.length);
expect(intake.filter(item => item.status === 'verified').every(item => item.evidence.length > 0)).toBe(true);
```

- [ ] 边界一次校验清单；产生 `status=pending` 或具体 `blocked/license-review` 原因。检查源码import及registry CSS/keyframes，记录 Tailwind、motion、next-themes、素材及服务端依赖，而不是全装上游package.json。
- [ ] 对旧36项以现有 CATALOG 为分母在sources.md登记；intake.json只登记外来EffectId，避免把旧ID强塞进新合同。不改 ComponentDefinition、schema或变体ID。
- [ ] 运行 `npm --prefix showcase/app test -- src/features/studio/library/intake.test.ts`；提交上述实际变更及来源记录。此阶段不生成假预览。

**出口:** 公开条目分母可解释；许可及依赖风险逐项落地。阻塞React Bits不阻塞S01。

### S01｜用三个代表组件打通真实预览与隔离

**Files:** 新建 `showcase/app/effect-preview.html`、`library/contracts.ts`、`library/preview/{main.tsx,PreviewApp.tsx,loaders.ts,preview.css}`、`library/sources/magicui/{metadata.ts,demos.tsx,assets/}`、`library/vendor/magicui/`及许可说明；按需更新 Vite配置和应用包锁。新建 `library/preview.test.ts`、`e2e/library-preview.spec.ts`。

**Consumes:** S00来源与闭包。**Produces:** `loaders: Record<EffectId, () => Promise<{ default: ComponentType }>>`，以及 `PreviewMessage` 运行协议，详见架构文档。

- [ ] 先写未知ID拒绝加载、已选加载入口、ready必须来自真实挂载的测试；用新iframe入口检查失败，确认不是旧页面或上游iframe在代跑。
- [ ] 首批选择固定版本真实 `aurora-text`、`magic-card`、`confetti`，分别验证 Tailwind/keyframes、主题+鼠标交互、命令式动效。`confetti`实际触发按钮放在适配demo中，不仿写粒子实现。
- [ ] 复用上游源码并保留MIT；只重写不成立的import路径，记录样式/SSR/React19差异。安装实际闭包依赖，npm版本/peer不兼容先诊断，不用 `--force` 或 `--legacy-peer-deps` 掩盖。
- [ ] 引入子文档所需Tailwind构建，CSS只从预览入口导入；旧主页面不导入其reset。明确收录registry声明的自定义keyframes与CSS变量，不能只复制TSX。
- [ ] Vite8配置保留既有fs.allow和React插件，使用安装版声明支持的多页构建输入；运行时仍一个Vite服务。

```ts
build: { rolldownOptions: { input: {
  main: fileURLToPath(new URL('./index.html', import.meta.url)),
  effects: fileURLToPath(new URL('./effect-preview.html', import.meta.url)),
} } }
```

- [ ] 实现 `effect-preview.html?id=magicui%2Faurora-text`，参数只查询静态loader表；未知值显示错误，不能拼接任意import路径。
- [ ] 建立预览ready/error/escape消息；父窗口核对origin和source，子窗口查ID。切换和关闭卸载iframe。外来portal、鼠标监听和主题只影响子文档。
- [ ] `npm --prefix showcase/app run typecheck`、相关测试/lint、`npm --prefix showcase/app run build`。用生产产物真实运行3项，看截图及交互；确认旧成员页样式和图库封面没有加载外来运行时。提交受检代码和失败/修复证据。

**出口:** 三项真实运行且隔离成立；不是“3项代替全量”。iframe是CSS/DOM隔离，不是恶意代码安全沙箱。

### S02｜把预览、图库、专属Prompt接成用户可用路径

**Files:** 新建 `library/{catalog.ts,prompt.ts,PromptPanel.tsx,EffectDetail.tsx,PreviewFrame.tsx,library.css,catalog.test.ts,prompt.test.ts}`；修改 `gallery/GalleryPage.tsx`、`gallery/ComponentDetail.tsx`及相关CSS；新建 `e2e/library.spec.ts`。旧Provider/存储/路由类型不改。

**Consumes:** `IntakeItem[]`、`EffectEntry[]`、loader协议。**Produces:** `filterEffects(entries, filter)`、`buildComponentPrompt(entry)`；保留 `GalleryPage({ onAdd, coverBase? })` 与旧 `GallerySelection` 原签名。

- [ ] 写过滤和提示词失败测试：来源+类别+关键词取交集；同名不同source不冲突；缺具体来源的条目不能生成宣称可直接复用的Prompt。无参数组件允许空列表并明确无公开参数；下例使用S01真实Aurora Text元数据，不能对所有组件强求参数。

```ts
import { magicuiEntries } from './sources/magicui/metadata';
import { buildComponentPrompt } from './prompt';

const entry = magicuiEntries.find(item => item.id === 'magicui/aurora-text')!;
expect(buildComponentPrompt(entry)).toContain(entry.source.commit);
expect(buildComponentPrompt(entry)).toContain(entry.source.files[0]!);
expect(buildComponentPrompt(entry)).toContain(entry.parameters[0]!.name);
```

- [ ] 给新组件制作真实本地封面并记录来源与demo参数。主列表只显示封面，不挂载所有demo；未完成条目不伪装可预览，保留清单状态。显示总数由数据派生，清除旧界面硬编码36对新列表的假总数，但旧36项分母仍独立可追踪。
- [ ] 旧36项及外来项在图库聚合展示，来源/效果类别可筛；旧“基础控件/功能区”和场景能力保留，与新分类分开命名，避免重定义原筛选含义。
- [ ] 效果详情：桌面预览+提示词并排，手机上下。预览状态、来源许可、具体参数和复制反馈靠近各自控件；不把全量许可证正文塞入首屏。
- [ ] PromptPanel直接复用同一元数据，逐项包含准确文件/依赖/参数/示例/限制；旧36项从真实目录字段适配，同样显示Prompt。不存在的配置不编造。
- [ ] 复制使用真实clipboard；拒绝后保留可选textarea与手动复制说明。不增加剪贴板权限请求或服务器回传。Escape能从iframe回到宿主关闭详情，焦点返回原卡片。
- [ ] 测试从无hash首页找到新组件→打开真实预览→复制→关闭→再打开旧组件并加入购物车。对现有项目会话测试浏览图库不丢history，不操作用户真实浏览器数据。
- [ ] 执行typecheck、相关lint/test、build；生产端口跑新e2e并查看375/768/1440、200%截图。提交独立可用第一批，报告其实际数量。

**出口:** 用户无需购物车或项目就能试效果并复制可用Prompt；原功能入口不退化。

### S03｜Magic UI全量扩展，不重造第二套接入方式

**Files:** 仅扩展 `library/sources/magicui/`、`library/vendor/magicui/`、`library/intake.json`、实际封面及 `tests/manual/component-library/`；依赖/loader由同一集成owner处理。

- [ ] S00分母减去S01已完成项，按真实依赖闭包分批：纯样式/文本、motion交互、canvas/WebGL/媒体、依赖远程数据或SSR。每批固定明确的ID列表，不按“看起来简单”任意漏项。
- [ ] 每项先读取上游实现和示例，补唯一metadata、demo、具体Prompt参数和关键交互断言，再接loader。缺图、空props、默认静态摆设不当作真实演示。
- [ ] 每项至少真实挂载、关键交互/动效、卸载，记录运行异常与相关截图。WebGL验证实际上下文和画面变化；动效使用normal观察与reduce状态分别验证，不对所有项目只截图同一帧。
- [ ] 发现 RSC/外部接口依赖（如tweet-card）时，先评估能否复用上游已有客户端实现完成；若需新后端、账号或付费服务，记录具体阻塞、owner及恢复条件，不加假数据冒充该接口已运行，不扩建后端。
- [ ] 补许可/素材/依赖说明与本地封面，每批更新intake证据引用，typecheck/lint及受影响测试/build后提交。未受影响的通过证据不重跑。
- [ ] 最后核对 `公开ID集合 = verified + pending + integrating + blocked + license-review`，集合互斥且无缺失；未解决项保持原分母。Magic UI只有全部公开目标完成适用验证才可宣布该来源完成。

**出口:** 全量完成，或逐项明确的部分交付；不以完成批次代替完成来源。

### S04｜React Bits许可与可用来源调查（独立线）

**Files:** 只写 `docs/records/component-library/react-bits-license.md`、调查证据；获得可用依据后通过集成owner更新intake，并在 `library/sources/react-bits/`、`library/vendor/react-bits/`按同一接口接入。

- [ ] 读取固定当前许可、Git历史与候选历史版本，记录许可证适用的准确提交、文件及修改来源；仓库名、star数或旧博客不能当授权依据。
- [ ] 查到明确可复用历史版本时，列出相对当前公开目录的缺项。将拟用新版本和缩小/差异事实交用户确认；不得静默替换后仍称当前全量。
- [ ] 无可用依据时，只报告需作者许可或用户选择新来源；不联系作者、开户、付费或发布，除非另获授权。Magic UI执行线继续。
- [ ] 许可问题解决后，按S01/S03同一接入协议分批集成，先证明复杂运行时与样式隔离，不另造React Bits平台；每项真实预览和专属Prompt均必需。

**出口:** 可核对的许可决定及恢复条件；可用部分进入原总清单，阻塞仍单列。

### S05｜完整盘点、本地验收与候选交付

**Files:** `docs/records/component-library/final.md`、`tests/manual/component-library/`；更新受影响应用说明、roadmap和changelog，保留旧M08报告。

- [ ] 把清单与真实loader、demo、封面、Prompt、来源许可和证据逐项核对。对未完成/阻塞项报告具体ID和影响，不改分母获取100%。
- [ ] 对最终候选运行适用typecheck/lint/新测试/build/Storybook；跑新增图库旅程及直接受影响旧路径，不机械重跑M00～M08全矩阵。若入口使旧默认e2e断言失效，先判定合同，再最小修改测试，不删检查。
- [ ] 实际看截图，核对三视口、200%、键盘、iframe退出、复制拒绝、加载失败与恢复、全局样式/主题隔离。保持首次失败与修复关联；图片有文件不等于已经看过。
- [ ] 交付实际产品完整SHA、候选URL、端口/进程及源码或dist来源、状态计数、许可依赖、有效证据和未测项。
- [ ] 本地候选通过后停在远端动作前。依 tests/README 的最终发布仍须精确SHA两个CI job success；push/PR/main/桌面切换待用户另授，不放宽门槛。

**出口:** 用户能实际试用的候选与完整事实；全量目标有阻塞时只交“部分完成”，不关总目标。

## 5. 结果计数与阶段汇报

本计划有 **6个阶段S00～S05**，尚未实施；S04是独立许可线，不强行串到Magic UI主线上。S03接入批次多少由S00依赖盘点决定，不先造“每批十个”或虚构工期。

每个检查点只汇报：本批ID与实际可用数、失败/修复、仍缺ID及原因、证据与候选入口、下一owner需要什么。不按安装了多少Skill或通过多少旧测试衡量组件质量。

当前React Bits许可风险意味着**不能承诺零阻塞全量完成日期**；这不阻止先做出Magic UI的可用MVP，也不把React Bits从用户目标中移除。
