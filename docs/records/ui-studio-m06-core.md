# M06 核心交付｜冻结事务与完整参考包

## 可消费结果

M06 **纯核心已完成**：固定章节提示词、final/all 范围解析、不可变事务快照、组件/交互/来源清单与 ZIP 打包。接口说明在 [ui-studio-m06-interface.md](ui-studio-m06-interface.md)，检查点 `62cb30edb5e744a00cff2e7b18cdba46092db1ab` 已通过 Dispatch 发给协调者；尚无前端实际消费证据。最终提交用 `git log -1 --format=%H -- docs/records/ui-studio-m06-core.md` 定位。

**M06 整体未验收**：真实 DOM capture、ExportDialog、剪贴板/下载及实际页面一致性旅程仍待 ZCode 恢复后完成。M04/M05 的前端及整体旅程也没有因此完成。核心没有接管暂停的前端，没有进入 M07/M08。

任务 `task_4618c16f56fc` / Dispatch `ctx_8799eb7c048b`，2026-11-02；实际执行者 Codex，无子 Agent。启动 HEAD `637b0128bcba581ae85bc58225797afc3a7f7c8e`；协调者先明确核验 M05 核心 `task_cc98a51d55aa`，再批准启动。既存 `.mimosa/` 和 `showcase/app/storybook-static-m03/` 保留未纳入提交；所有会话 Worktree 保留。

## 实现与合同含义

代码位于 `showcase/app/src/features/studio/export/`：

- `snapshot.ts`：`prepareExport(project,scope='final',devices=['desktop'])` 在第一次 await 前复制/深冻结设计数据。每次独立 exportId/filename；每个请求携带各自 docId/revision/pageId/device/variantId。桌面必含，平板和手机可追加，不重复；路径按 ID/页面索引编码，重名页不覆盖。
- `build-prompt.ts`：`buildPrompt` 保持两参且相同输入文本可重复；`promptFromSnapshot` 可与失败后的手动复制或同一 ZIP 复用。用途缺失明确拒绝；目标栈未填明确先检查目标项目并沿用既有栈。完整写出业务 props、树顺序、主辅属性、基础样式和三个设备覆盖，不通过图片猜业务内容。
- `content.ts`：使用注册表共用的 `CATALOG` 交互/角色/标题，不导入 React renderer 函数或供应方对象。动效与初始态来自实际 renderer；Progress 的500ms/+5与手动+10、减少动态条件有真实代码依据，未声明的时长/缓动不虚构。来源包含仓库相对位置、公开上游地址、已核对的版本和 MIT 许可证来源。
- `bundle.ts`：`createExporter({capture,devices?})` 显式注入未来真实捕获；实例 `exportBundle(project,scope)` 保留两参。`packageExport(snapshot,captures)` 在接入边界核对完整集合、身份/版本、PNG签名/IHDR/IEND/尺寸及帧说明；缺页、重复、额外、版本错配或无效结果整体失败。工厂捕获异常定位页名/ID、设备和修订；全图齐备前不产生 Blob。

final 只取工作稿；all 只在三候选且非自由稿时可用，只替换 sourceVariantId 匹配项。来源过期则保留当前三原稿并说明工作稿可 final 单独导出。用途不会从标题猜测。包是实施参考，不是生产网站或 UI Brief 校验结果。

`project.json` 是完整冻结的 schema1.0 项目，保留未选候选以供恢复；`manifest.documents` 才定义本次有预览图的版本集合，按工作稿或候选引用核对。此含义未把其他候选冒充为已捕获。包同时包含 prompt.md、components.json、interactions.md、manifest.json 和全部请求的 PNG；未加入本机环境、密钥、缓存路径或适配器对象。项目内容沿用已解析的类型化数据，不重复跑导入 Schema 校验。

唯一合同的调整已经协调者通过 ask 明确批准：原计划模块级两参 exportBundle 改为显式工厂绑定后的两参实例入口；当前没有旧实现/调用。没有全局注册、默认假图或隐式 fallback。project schema 和 M01/M04/M05 接口未改。

## ZIP 依赖的选择与修正

应用原有锁文件无 ZIP 能力；新增且只新增运行时依赖 **fflate 0.8.3**，package.json 和锁文件均精确固定。复用其官方 `strToU8`/`zipSync`，不自写 ZIP；PNG 已压缩，包使用 level 0，避免重新压缩图片。已读安装包 README、类型声明和 MIT LICENSE；组件实现仍用原有 React 19.3.1、React DOM 19.3.1、Ant Design 6.6.7，DatePicker 使用锁文件 Day.js 1.11.23。

最初检查点使用0.8.2；运行时审计指出其 `unzipSync` 有 ZIP64 无限循环问题。核对 [GitHub 公告 GHSA-px8p-9vwx-vf98](https://github.com/advisories/GHSA-px8p-9vwx-vf98) 后改为修复版0.8.3，未使用 audit fix 或扩大其他依赖更新。首次失败证据保留为 `runtime-audit-before.json`；最终 `audit --omit=dev` 返回0项漏洞。安装仍提示4项开发链 moderate，本任务未展开或修改开发链依赖。

## 验证证据

证据目录：[tests/manual/ui-studio/m06-core](../../tests/manual/ui-studio/m06-core/)。受检代码为检查点加本报告所在提交；类型最终使用深 readonly 捕获接口，运行时仍逐层冻结。以下都是本任务实际运行结果：

| 检查 | 结果与证据 |
| --- | --- |
| `npm --prefix showcase/app run test -- src/features/studio/export/build-prompt.test.ts src/features/studio/export/bundle.test.ts` | 退出0，2文件22项；`focused.log` |
| `npm --prefix showcase/app run typecheck` | 退出0；`typecheck.log` |
| `npm --prefix showcase/app run lint` | 退出0；`lint.log`；使用既有应用命令 |
| `python tests/manual/ui-studio/m06-core/verify_fixture.py` | 退出0；独立 ZipFile 读/CRC检查与 Pillow 解码36张PNG，逐图核对文档/页/设备/修订；`zip-read.log` |
| `npm --prefix showcase/app audit --omit=dev --json` | 最终退出0，运行时0项漏洞；`runtime-audit.json` |

22项 focused 涵盖：用途/工作稿门槛、固定章节及目标栈、确定性文本、匹配候选独占替换、过期来源保留三原稿、自由稿与不足三项拒绝all、空画板拒绝、编辑标题/颜色/手机覆盖保持、进行中编辑不混入、实际交互与动效来源、全部页三设备清单、重名页和编码路径、不同导出独立命名、完整ZIP及项目往返、缺图/重复/额外/错误修订/exportId/PNG/尺寸/帧失败、捕获异常定位与重试。

`fixture-reference.zip` 与 `manifest.fixture.json` 是可解压审查标本：三个版本各四页、各三设备，共36张 **TEST FIXTURE透明像素条**，宽1440/768/375、高1。项目标题和每张图的frame均明确标注非真实页面；测试生成器只存在于 `export/test-fixtures.ts`，生产入口不引用它。Pillow 解码证明测试图片有效，不证明真实 DOM 页面已截图。重新生成标本只需在上述 focused 命令前设置环境变量 `M06_ARTIFACT_DIR` 指向该证据目录。

环境：Windows NT10.0.26100，Node22.23.4/npm11.16.0，Vitest5.0.5/TypeScript6.0.3/oxlint1.88.0；独立解码使用Python3.12.8/Pillow12.0.0。系统 culture en-IE、China Standard Time；文本/文案中文。浏览器、字体、真实 viewport、剪贴板、下载UI：**未执行**，因为本任务授权只含纯核心且前端暂停；1440/768/375仅是捕获请求和fixture的验证尺寸。未跑旧suite、构建、旧Story或虚假页面截图。

## 后续实际验收的责任

ZCode 恢复后按接口文档实现真实 capture 与 ExportDialog：从冻结请求渲染 preview，等待字体/图片和稳定动画帧，按DPR1捕获完整页，返回真实尺寸/帧说明；真实 PNG 可解码性由捕获实现保证，核心只做上述接入检查。页面失败不给缺图ZIP成功反馈，仍保留同快照文本供手动复制。剪贴板拒绝、真实下载命名、实际三设备/编辑/全部页一致性由前端旅程验证。

协调者负责恢复前端后的集成核验；前端未消费前不宣称 M06 整体通过，也不推进 M07/M08。核心交付不更改三套风格成熟度或旧阶段验收结论。
