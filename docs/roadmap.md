# 实施路线

长期目标是让 Agent 能在真实产品与作品里做、看、检验设计，再把做法、反例和证据留给不同技术栈的下一次决策。下一步由真实问题和使用需求决定，不为延续编号新开阶段。

## 当前可用和交付边界

- **[v0.1.0 已发布](https://github.com/0xAlchemist-cs/personal-ui-system/releases/tag/v0.1.0)**，包含 Phase 05 UI Studio。当时的[公开基线 Quality](https://github.com/0xAlchemist-cs/personal-ui-system/actions/runs/47356463659)是版本证据，不是 v0.2.0 检查结果。
- **v0.2.0 · From Design System to Creative System**：四件[离线作品](../works/README.md)、[可检索案例](README.md#查设计判断)和 [Skill 入口](../skills/personal-ui/SKILL.md)。Phase 06 冻结了参照和业务门槛，A/B 取消，Gate 06 未通过；Phase 07 的迁移实验不进 Studio；Phase 08 Today R1 选了稿，未合入产品；Phase 09 收录《记忆显影室》R1、《会移动的阴凉》01 换印与《停顿有形》折白：保留作品和按场景复用的方法，未晋级通用风格。
- 保留 v0.1.0 的工作台、组件与依赖、闭合快照方式及 Quality 工作流。不建站、不开放组件分发、不升资产成熟度。发布使用现有 Quality；实际 CI 结果与发布提交对应。
- **v0.3.0 · From Creative System to Design Intelligence**：收录 Phase 10 与 Phase 11 首案的[四个案例与体验入口](../works/README.md)。继续用真实任务检验换表达和行动的价值；不搭生成引擎、不更换正式 Studio。

## Phase 10 — 生成式表达阶段性收口

三件本地作品已验收：证据展签保留固定版和实时换版反例；《日食那两小时》把回程余差变成可见距离；《看起来一样的两束光》让读者亲手改变结论的条件。可复用判断进入 [Personal UI Skill](../skills/personal-ui/SKILL.md)，三件作品不属于 v0.2.0 既有发布。见[收口记录](records/2026-12-07-p10-generative-representation.md)。

## Phase 11 — Design into Action

《能撤回的改稿台》以 UI Studio「导出实施参考」为首案，所有者体验后选定隔离候选：在下载旁标清当前交付，保留直接编辑，并可切回原冻结包。[首案收口](records/2026-12-08-p11-reversible-export.md)记录可复用判断和实包证据。[v0.3.0 收录范围](records/2026-12-07-v030-scope.md)包含案例与 Skill 导航；正式 Studio 沿用既有流程，产品采纳另行决定。

## 已完成的基础建设

阶段门槛见 [计划总纲](superpowers/MASTER-PLAN.md)，资料见 [文档索引](README.md)。

| 阶段 | 目标 | 交付与完成条件 | 当前状态 |
| --- | --- | --- | --- |
| 01 设计知识库 | 把设计偏好与决策规则变成可读资产 | 2～3 套候选风格、参考来源、Token、布局、Brief 和提示词；说明成熟度并检查引用一致性 | 基础已建立；minimal-saas 的有限验证范围见阶段 02，其他风格仍为 draft |
| 02 组件工作台 | 让组件和状态可以实际预览 | 选定兼容的技术栈；用 Storybook 展示导航、卡片、表格、表单和常见布局，覆盖主要状态与视口；完成首轮视觉验收 | T0～T5 完成，Gate 02 通过；成员页面与 17 个 Story 已验收，证据与限制见正式报告 |
| 03 Codex 与项目集成 | 在独立项目中稳定使用设计能力 | 试点项目可读取本地快照与 Skill；按其框架选择组件；记录来源版本，独立构建，不依赖本机源码目录 | T1～T4 完成，Gate 03 通过；固定快照在一个独立 React/AntD 消费者中验证，来源/覆盖、复用收益和剩余手动步骤已收口；继续快照，未晋级公共组件 |
| 04 自动验证与分发 | 多项目复用可被持续验证 | 组件测试、固定环境的视觉回归、变更与兼容性评估；按实际需求引入独立包、私有 npm 或 Registry | A1～A3 与 B1 完成，Gate 04 在当前范围通过；继续固定快照，新分发工程 Not needed，B2 不适用且未实施。无像素基线、强制分支保护或公共发布包 |

## UI Studio 的历史过程：M08 本地候选

2026-11-02，M00～M07 的独立模块与已放行的集成阶段 1 作为输入，M08 阶段 2 已形成**独立本地候选**：无 hash 首页为 36 项图库，购物车/比较/编辑/项目/收藏路由已接通，旧成员页保留 `#/examples/members`。沿用真实 React/Ant Design 渲染与文档命令，不增加画布依赖。新增宿主旅程、失败恢复和界面证据见 [M08 本地验收](records/ui-studio-v1-review.md)；原成员三视口 11 项回归由独立 owner 消费候选完成。

**在上述历史时点，整体 M08 发布验收尚未关闭**：精确交付 SHA 的两个 CI job、主分支同步及桌面入口切换/双击复用验证待未来授权；已有桌面图标仍指 main。后来公开交付以 Phase 05 与 v0.1.0 为准；这段仅保留当时状态。

## 多来源组件库：本轮本地范围完成，总目标部分交付

2026-11-07，S00～S03与S05已完成本轮可交付范围的本地盘点/实现/验收：图库113项，含原36项与Magic UI77项真实预览，113份专属中文Prompt。Magic UI完整79项中，2项Tweet按用户决定暂缓并保持blocked；React Bits218项仍license-review，未复制受限代码。完整297项外来目标未关闭。

当时 S05 的实际产品版本、依赖许可、复用与新增证据、未测范围见[最终本地验收](records/component-library/final.md)。旧项目Schema/存储/历史合同不变；该局部候选不再是读者启动入口；未纳入资产仍按素材权利和再分发许可范围处理。

## Phase 05 — UI Studio 稳定交付

v0.1.0 的日常 5193 配置和桌面快捷方式指向含 12 项 coss ui 的版本；125 项可浏览、49 项可加入排版。Phase 05 固定备份和回退流程，并随 v0.1.0 发布。原交付验收、可重跑命令和候选时期的记录见[稳定交付记录](records/ui-studio-phase05-release.md)；上文 M08 与 S05 状态保留其历史时点。

## 工具接入决策（既有路线）

- **Storybook / 阶段 02**：提供组件隔离预览与 Stories；选定框架后按对应官方安装说明配置，不先锁死 React 或 Next.js。[官方文档](https://storybook.js.org/docs)
- **UI 体系 / 按目标项目需要**：已接入 Ant Design 及另外四套方案的官方 Skill；按 [组件选型](../components/README.md) 使用。运行时依赖仍在具体应用中安装；[接入记录](guides/ui-tooling.md) 区分 Skill、CLI 与未启用的 MCP。
- **Playwright / 阶段 04**：A2 已引入固定版本的 11 项浏览器冒烟检查，截图/trace 用于诊断；目前没有像素基线。若后续确有截图比较需求，须固定 OS、浏览器、字体与视口并人工核准差异。[视觉比较文档](https://playwright.dev/docs/test-snapshots)
- **shadcn Registry / 阶段 04 按需**：[B1](records/2026-10-24-p04-b1-distribution-decision.md) 已与闭合快照、npm 包比较，当前新增分发工程 Not needed；出现真实需求时再评估，不能将此决定当成已验证安装兼容性。[Registry 文档](https://ui.shadcn.com/docs/registry)

官方入口核验于 2026-10-22；真正接入时仍须核对目标项目依赖版本。无需在初期建设自定义 MCP Server。

## 第一阶段之后的第一个实践

选取一个真实页面，用对应 Brief 和候选预设完成实现与人工验收。根据真实截图修正 Token 和规则，再开始收录已验证组件。工作台中的示例数量不作为资产成熟度的替代指标。

具体任务见 [首个可视化工作台实施计划](superpowers/plans/2026-10-23-showcase-v1.md)：React + TypeScript + Vite + Ant Design 成员管理页和 Stories 共用单一主题通路。[T5 正式报告](../tests/manual/showcase-v1/review.md) 留存三视口、完整键盘、真实 200% 缩放、主要状态和构建证据；已修复空态遮挡、实际颜色对比与减少动态效果问题，Gate 02 通过。`minimal-saas` 仅覆盖该固定组合与已测环境的 `validated`，未晋级公共组件或其他风格。

用户已选择隔离测试场景。[T1 记录](records/2026-10-23-p03-t1-consumer-selection.md) 固定来源 `1618484`、消费者基线 `cdf8c26` 和目标技术栈。[T2 报告](records/2026-10-24-p03-t2-snapshot.md) 记录消费者 `d16a8e8`：16 项源资产、5 项局部内容裁剪、manifest、消费者本地入口与静态校验器均已落盘。[T3 报告](records/2026-10-24-p03-t3-independent-validation.md) 记录消费者 `a349428`：已实现单页主题检查及自己的依赖锁，从完整 Git 归档全新检出，在任务进程空 NODE_PATH 下独立安装、类型/Lint、63 项测试和构建通过；三视口、真实 200% 缩放及路径扫描已有证据。16 项复制资产保持原样，源预设成熟度未扩展。

[T4 收口](records/2026-10-24-p03-t4-closeout.md) 已逐项核对上述证据、当前消费者提交与完整归档，Gate 03 通过。记录五项来源覆盖、三个集成哈希更新、实际视觉差异与复用收益；升级/回退步骤保留在 [复用指南](guides/project-reuse.md)。仅一项独立消费需求，继续闭合快照，不新增通用复制器或发布工程。

[A1 报告](records/2026-10-24-p04-a1-quality-checks.md) 已记录独立质量工具、完整 Draft 2020-12 Schema/YAML/Token/链接检查与真实 CI；Linux 质量测试 39 项、Showcase 测试 78 项及两类构建通过，本地干净检出同样通过（Windows 大小写用例单独跳过）。Schema、Brief/Token 值及应用逻辑未改。

[A2 报告](records/2026-10-24-p04-a2-browser-smoke.md) 记录筛选/排序分页、编辑校验与内存保存、唯一匹配退出及窄屏导航四类旅程；11 项生产浏览器检查及额外 22 项重复实验（11 项各执行 2 次）通过，真实 Ubuntu CI 的 11 项也通过。实际失败暴露并修复 768px 焦点按钮裁切，原始失败与 trace 保留。截图仅用于诊断，尚无人工核准的像素基线。

[A3 收口](records/2026-10-24-p04-a3-quality-closeout.md) 已重新核对 A1 的 15 份日志与 A2 的 45 份证据哈希，新增唯一 [验收约定](../tests/README.md) 的机器/人工分工、失败归档/复测/升级及未来基线人工审核要求，并以简短 PR 模板提供核对入口。本轮实现提交的真实 CI 两 job 通过；质量轨道 A 完成，平台未配置强制分支保护。

[B1 分发决策](records/2026-10-24-p04-b1-distribution-decision.md) 已在本轮用户要求下完成必要性复核：唯一独立消费者仍为 `a349428`，工作区干净，16 项快照哈希与固定 manifest 相符；知识库 HEAD 相对其来源有 1 项说明文档变化，未改 Token 值或主题逻辑。继续固定提交闭合快照，新增 Registry/npm/通用安装器工程为 **Not needed**，B2 不适用且未实施。按原计划允许“不分发”的完成条件，结合质量轨道证据，**Gate 04 在当前范围通过**。

只有出现待满足的明确复用需求或组件发布目标时再评估 B1；这批作品和已有试点不自动触发组件分发、技术栈迁移或资产晋级。

既有计划：[阶段 03 独立项目复用试点](superpowers/plans/2026-10-23-phase03-consumer-pilot.md)、[阶段 04 持续验证与按需分发](superpowers/plans/2026-10-23-phase04-quality-and-distribution.md)。阶段 03 和阶段 04 在各自记录范围完成 Gate；原计划文件及历史报告保持原样，后续以真实项目需求推进。
