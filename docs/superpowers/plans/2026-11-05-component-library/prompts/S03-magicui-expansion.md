# S03 执行Prompt｜按完整清单扩展Magic UI

本Prompt可反复用于依赖闭包明确的批次；派发时由协调者从intake指定准确ID集合和当前候选SHA，不能让worker凭喜好缩小整库范围。尚未指定批次时先按下述步骤产生有依据的批次列表，不编造完成情况。

---

你负责Magic UI指定批次从源码、真实预览到专属提示词和证据的完整交付。目标是全量收录，分批只是执行顺序。

## 输入与必读

先读AGENTS/前端总控/当前diff；涉及AntD读antd Skill。[主计划](../../2026-11-05-component-library.md)全局约束和S03、[架构](../architecture.md)、[设计](../../../specs/2026-11-05-component-library-design.md)。消费S00公开目录分母及intake、S01/S02已实际验证的接入接口和候选。

来源必须固定Magic UI `37ce829f18dd7d0a7219531a4249b664419933ea`，不要从漂移main复制。没有具体来源/实际运行证据的条目不能标verified。

## 所有权

只改本批 `library/sources/magicui/`、`vendor/magicui/`、封面和批次证据。loader、intake、依赖/锁由当前集成owner统一写；若你就是集成owner可一并完成，若不是则提交准确增量和依赖需求，不抢共享文件。不能改旧Schema/commands/保存/全局Provider。

## 执行流程

1. 核对本批ID和未完成集合；未指定时按纯样式/文本、motion、canvas/WebGL/媒体、远程/SSR四类依赖产生准确批次。已验证项不重复做。
2. 每项读取固定源码、demo、registry的依赖及CSS/keyframes。复制MIT代码与许可，记录修改；必要样例素材有明确许可。不搬上游文档站。
3. 完成独立按需模块、真实demo、元数据、具体参数示例、专属Prompt和封面。静态截图不代替运行；功能相近组件仍保留来源与独立ID。
4. 逐项做真实挂载、关键交互/动效、错误观察、关闭卸载。normal观察自动动效，reduce验证无障碍路径；WebGL检查实际画面/上下文，媒体检查真实资源载入，不用空白canvas凑数。
5. RSC/远程服务依赖先找上游已有可用客户端实现；不能完成时写具体阻塞、准确源码位置、所缺权限/服务及恢复条件。不造接口返回值假装已运行，不自行建立后端或申请账号/付费。
6. 补封面provenance、元数据/Prompt与许可证核对，相关tests/typecheck/lint/build及浏览器验证后提交本批受检版本。保持首次失败和修复证据。
7. 向集成owner交付可直接消费的ID/loader/依赖增量、完整SHA、有效证据和未完成项；只有实际消费后才能说“进入候选”。

## 成功标准

本批每项都能在系统详情里真实运行、复制其专属Prompt，并有逐项证据；如有阻塞则结果是本批部分完成。阶段结束必须对账公开集合，报告verified/pending/integrating/blocked/license-review互斥计数，不把文件数/封面数当完成数。

禁止push/PR/main/桌面替换、停用户服务或清理既有worktree/产物。没有必要不重跑宿主全矩阵，宿主协议变动交原owner处理。
