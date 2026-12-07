# Personal UI System

让 AI 在真实界面里做更好的设计判断，再把可运行的作品、取舍和证据留给下一个项目。

- **[看作品与案例](works/README.md)**：看固定档案、专题图、可操作实验和改稿证据；解压后从选集开始。
- **[查设计判断](docs/README.md#查设计判断)**：读和手头任务相符的做法、反例和原始证据。
- **[接入 Skill](skills/personal-ui/SKILL.md)**：让 Agent 从目标项目的 AGENTS 按任务找到知识，不换框架、不接管运行环境。

**v0.3.0 · From Creative System to Design Intelligence**：先理解读者要完成什么，再判断该保持固定版、换一种表达，还是给人一个可控的动作。四案涵盖[何时不值得实时生成](works/behind-the-dark/README.md)、[把余差画成距离](works/eclipse-two-hours/README.md)、[亲手检验结论的条件](works/same-looking-light/README.md)与[认清并切回冻结交付物](works/reversible-export/README.md)。

UI Studio 保持原有工作流，改稿台以案例收录。日常安装与入口见 [Studio 稳定交付](docs/records/ui-studio-phase05-release.md)。[发布说明](docs/releases/v0.3.0.md) · [路线](docs/roadmap.md) · [变更](CHANGELOG.md) · [许可与归属](works/README.md)

## 做一个真实页面

1. 先读目标项目的 AGENTS、依赖和既有组件，再用本仓库的 [AGENTS](AGENTS.md) 与 [前端规范](prompts/frontend-development.md)。
2. 看 [设计原则](design-system/principles.md)、选择 [风格预设](design-system/styles/README.md)，按 [Brief 约定](briefs/README.md) 描述任务、层级和状态。
3. 用目标项目已有组件实现，按 [设计评审](prompts/design-review.md) 与 [视觉验收](prompts/visual-qa.md) 核对真实页面。知识可按 [复用策略](docs/guides/project-reuse.md) 做成有来源的闭合快照。

## 日常工作台

直接打开 [本机 UI Studio 项目库](http://127.0.0.1:5193/ui-studio/#/projects)，或用已配置的 Windows 桌面快捷方式。Studio 可浏览 125 项组件和动效，其中 49 项可加入排版；可试三个整页样板，导出 Prompt、项目 JSON、预览图和 ZIP。旧成员示范仍在 `#/examples/members`，含 17 个 Story。安装和验证见 [Phase 05 交付](docs/records/ui-studio-phase05-release.md)，服务或入口产物丢失时查 [Windows 恢复与备份](docs/guides/ui-studio-local-recovery.md)。

知识、Skill 与选集无需根目录依赖。Showcase 依赖独立；顶层组件和模板仍是规格，不是发布组件包。[质量与验收约定](tests/README.md)记录各项检查的适用范围。

## 三套候选风格

| 预设 | 适合 | 默认外观 | 说明 |
| --- | --- | --- | --- |
| `minimal-saas` | 工作台、设置、轻量 SaaS | 浅色、蓝色强调、舒适密度 | [设计规则](design-system/styles/minimal-saas.md) |
| `developer-editorial` | 技术博客、个人主页、长文 | 深色、薄荷色强调、阅读优先 | [设计规则](design-system/styles/developer-editorial.md) |
| `enterprise-data` | 数据后台、复杂表单、运营管理 | 浅色、蓝色强调、紧凑密度 | [设计规则](design-system/styles/enterprise-data.md) |

`minimal-saas` 仅在成员管理页固定组合与已测环境中为 `validated`，另外两套仍为 `draft`；均未自动 `approved`，不代表已经确认你的最终审美。不同风格复用同一套语义命名，组件代码不必因此分成三套。

## 资产导航

| 资产 | 入口 | 当前能力 |
| --- | --- | --- |
| 设计语言 | [原则](design-system/principles.md)、[参考](design-system/references.md)、[Tokens](design-system/tokens/README.md) | 颜色、排版、间距、布局与决策规则 |
| 组件知识 | [体系选型](components/README.md)、[Ant Design](components/ant-design/README.md)、[自定义组件](components/custom/README.md) | 五套体系的知识接入与收录边界，没有公共组件实现 |
| 交互模式 | [导航](patterns/navigation/README.md)、[表单](patterns/forms/README.md)、[数据展示](patterns/data-display/README.md) | 候选规则，供首个项目验证 |
| 页面规格 | [Dashboard](templates/dashboard/README.md)、[Blog](templates/blog/README.md)、[SaaS](templates/saas/README.md)、[Landing Page](templates/landing-page/README.md) | 信息结构与状态要求，没有页面源码 |
| AI Knowledge | [个人 Skill](skills/personal-ui/SKILL.md)、[Prompts](prompts/frontend-development.md)、[Brief](briefs/README.md)、[官方工具](docs/guides/ui-tooling.md) | 官方 Skill 全局安装及项目快照；个人 Skill 仍为仓库内入口，MCP 按需接入 |
| Quality Control | [验收约定](tests/README.md)、[A3 收口](docs/records/2026-10-24-p04-a3-quality-closeout.md)、[T5 人工验收](tests/manual/showcase-v1/review.md) | 完整 Schema/Token/链接检查、39 项质量测试、78 项应用测试、三视口 11 项浏览器检查和人工分工；既有证据保留原范围，无像素基线或强制分支保护 |

## 以后如何描述需求

> 我要做一个偏 Linear 的管理系统，使用 `minimal-saas` 预设，遵守 Personal UI System。先读取本项目的 AGENTS.md、随项目保存的设计资产和 UI Brief，沿用现有技术栈与组件，再说明选型和验收结果。

“偏 Linear”用于辅助沟通；实际决定来自 Brief 中的布局、密度、语义 Token 和状态规则。不要凭品牌名猜测完整设计。

## 独立项目复用

按 [复用策略](docs/guides/project-reuse.md) 将所需规范和 Token 保存为目标项目内的快照，并记录版本、来源与本地修改。快照内的引用必须闭合，项目应能独立检出、构建和部署。

不要把本机绝对路径写进项目依赖、构建脚本或导入语句。官方 Skill 副本及来源随仓库保存；Storybook、Playwright、组件包与 Registry 分发仍按 [路线图](docs/roadmap.md) 演进。

## 维护

- [资产生命周期](docs/guides/asset-lifecycle.md)：候选、验证、审核与兼容性。
- [变更记录](CHANGELOG.md)：按版本记录知识资产变化。
- [第一阶段实施记录](docs/records/phase01-implementation.md)：知识库基础交付范围和检查方式。
- [第一阶段验证记录](docs/records/phase01-validation.md)：2026-10-22 静态检查证据与未验证范围。
- [文档索引](docs/README.md)：计划、指南、历史记录与来源档案。
