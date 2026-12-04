# S00 执行Prompt｜固定来源、核对完整清单

将下列内容直接作为一个有界任务派发。只有明确收到实施授权时执行，不能把计划文档本身当授权。

---

你负责多来源组件库的S00，不写图库UI或组件demo。目标是把“全部收录”变成可复核的公开条目分母、准确来源与依赖闭包，后续不能靠删项冒称完成。

## 先读

- 仓库 `AGENTS.md`、`prompts/frontend-development.md`、真实HEAD/工作区diff。
- [主计划](../../2026-11-05-component-library.md)的全局约束与S00、[架构](../architecture.md)的数据合同。
- [已批准设计](../../../specs/2026-11-05-component-library-design.md)及[初始文件清单](../../../specs/2026-11-05-component-library-inventory.json)。
- 实际 `showcase/app/package.json`、锁文件、`src/features/studio/gallery/catalog.ts`。

## 来源与边界

Magic UI固定 `37ce829f18dd7d0a7219531a4249b664419933ea`；React Bits固定 `4dc7b5b7772e1217c8fb8d2a7aa074302180e5b4`。前者80个顶层registry TSX候选，后者218个ts-default TSX候选，这些不是最终公开组件数。React Bits当前MIT+Commons Clause存在组件再分发限制，状态保持license-review，不复制其生产代码。现有36项保持ID/变体/契约。

唯一写区：`showcase/app/src/features/studio/library/intake.json`、`intake.test.ts`、`docs/records/component-library/sources.md`及本阶段来源证据。依赖和UI不改；冻结spec清单只读。

## 执行

1. 从固定上游版本读取公开分类、registry-ui、registry-examples、源码和许可证。核对公开ID与文件关系，列出被排除的内部文件/重复语言实现和原因。
2. 逐项记录稳定ID、固定源码路径/许可证、实际demo、import依赖、registry CSS/keyframes、素材及RSC/网络需要。不要执行上游install脚本，不读取凭据。
3. 按架构的IntakeItem生成完整行；已纳入都设pending，许可问题设license-review，其他阻塞写具体原因。不存在任何已验证条目，不编造证据。
4. 先写并运行失败测试，再实现边界校验；验证唯一ID、完整集合、固定来源、许可引用、verified证据要求及36旧项对应。
5. 运行 `npm --prefix showcase/app test -- src/features/studio/library/intake.test.ts`，记录退出码及真实失败/修复；提交仅本阶段文件。

## 完成条件与交接

交付完整受检SHA、IntakeItem清单、公开组件数与文件候选数的区别、各依赖分组、许可和服务端阻塞；S01能据此定位3个代表组件的准确源码、demo及闭包。不要停在“发现React Bits受限”而遗漏独立Magic UI盘点。

禁止push/PR/main/桌面修改、服务启停、清理旧产物、升级框架或动旧Schema/存储。若确实需要越界，向协调者说明对象、影响和所需授权，独立工作继续。
