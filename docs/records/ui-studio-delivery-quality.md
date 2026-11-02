# UI Studio 交付输入：依赖、许可证与知识质量

## 结论与交付动作

**知识门禁未通过：phase1 报告仍缺四份原始日志。** 四项 moderate 均在 Storybook 开发链，对应两条公告及两层传递告警，本次 audit 未报告生产依赖告警。建议保留锁版本继续可信源码的本地整合，不为清除 audit 数字自动降级 Storybook；候选交付先由协调者补齐真实证据，再按[验收约定](../../tests/README.md)核对精确候选 SHA 的 CI。

2026-11-02，执行者 Codex；Task `task_fe33b75fd870` / Dispatch `ctx_ccd3ac4b51ee`。输入 SHA `f5eb522b6dbc9f05bc5d32eda9a4d1375cf5040e`，分支 `codex/ui-studio-delivery-quality`。本范围提交通过 `git log -1 --format=%H -- docs/records/ui-studio-delivery-quality.md` 定位，完成回执另附完整提交 SHA。M06/M07 历史证据保留各自受检组合，不替代最终整合验收。

## 四项 moderate 的实际含义

[唯一一次完整 audit](../../tests/manual/ui-studio/delivery-quality/npm-audit.json)：`npm.cmd audit --prefix showcase/app --json` 退出1；4 moderate、0 high/critical。[锁项证据](../../tests/manual/ui-studio/delivery-quality/locked-packages.json)中以下四包均 `dev: true`，链为 `@storybook/react-vite → @joshwooding/vite-plugin-react-docgen-typescript → glob → minimatch`。

| 包和锁版本 | 公告或传播来源 | 条件及交付影响 |
| --- | --- | --- |
| minimatch 10.2.6 | [GHSA-g3hv-75wg-m249 / CVE-2026-118764](https://github.com/advisories/GHSA-g3hv-75wg-m249)，影响 `<11.0.1`，修复11.0.1 | 攻击者控制 pattern 且 optimizationLevel≥2 时，模式扩增消耗CPU/内存。glob 内部设置该级别；docgen 的 include/exclude 来自工程配置。运行不可信工程/PR 的 Storybook 构建存在开发机/CI DoS 风险；项目 JSON、页面输入未进入此链。 |
| glob 13.0.6 | [GHSA-3g3m-2fjr-6pw4 / CVE-2026-118773](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4)，影响 `>=9.0.0 <=14.0.1`，修复14.0.2；另传播minimatch | 使用 signal 限制遍历时取消后仍可能继续I/O/CPU。当前docgen调用 globSync，未传signal，不依赖取消预算，未建立这条取消绕过触发路径；minimatch条件仍适用。 |
| @joshwooding/vite-plugin-react-docgen-typescript 0.7.0 | via glob，无额外独立公告 | Storybook文档提取插件，include模式进入globSync；非浏览器运行库漏洞。 |
| @storybook/react-vite 10.6.3 | via上述插件，无额外独立公告 | 直接devDependency；传播开发构建风险，不是第四条独立漏洞。 |

依据为官方[公告快照1](../../tests/manual/ui-studio/delivery-quality/GHSA-g3hv-75wg-m249.json)、[公告快照2](../../tests/manual/ui-studio/delivery-quality/GHSA-3g3m-2fjr-6pw4.json)、锁版本[插件434–447行](../../tests/manual/ui-studio/delivery-quality/vite-plugin-react-docgen-typescript-upstream.json)和[glob选项](../../tests/manual/ui-studio/delivery-quality/glob-upstream.json)。未运行攻击PoC。当前 `.storybook/main.ts` 未把用户项目数据接入docgen配置。

**非阻断：** 固定可信源码的本地参考包导出、IndexedDB保存及继续整合不走这条开发链。若Storybook需处理不可信源码/模式，维护者应先修复或隔离该链。audit建议的react-vite 8.5.3是跨主版本降级，不是已验证兼容修复，本轮不执行。审计反映查询时公告库，不覆盖未知漏洞或所有应用行为。

## 精确版本、MIT与提示词来源

package、lock与 `export/content.ts` 一致：**modern-screenshot 4.7.0、fflate 0.8.3** 均精确固定、非dev，锁项license均MIT。直接按锁项resolved读取npm tarball（内存读取，未安装应用依赖），核对包内version/repository/LICENSE，见[截图库包内原件](../../tests/manual/ui-studio/delivery-quality/modern-screenshot-upstream.json)、[ZIP库包内原件](../../tests/manual/ui-studio/delivery-quality/fflate-upstream.json)。固定标签对应[modern-screenshot MIT](https://github.com/qq15725/modern-screenshot/blob/v4.7.0/LICENSE)、[fflate MIT](https://github.com/101arrowz/fflate/blob/v0.8.3/LICENSE)。复制/分发软件须保留版权及许可通知。

逐项核对来源表：本仓库MIT及所列相对源码位置存在；React/React DOM19.3.1、Ant Design6.6.7与package/lock一致；Day.js1.11.23与锁一致且用于DatePicker。fflate用于ZIP、modern-screenshot用于真实DOM→PNG，二者不是目标页面依赖。截图库main/LICENSE是有效但可变的上游位置；本次固定标签与包内证据提供精确版本依据。

`bundle.ts` 将同一SOURCES写入manifest/components；提示词准确指向manifest.sources，没有宣称提示词包含全部许可原文。来源表是直接实现/导出工具来源，不是全传递依赖SBOM；不能据此宣称发布应用JS的第三方notice已齐备。参考ZIP不包含供应方运行时代码；后续若分发应用或复制源码，发布者应随实际内容保留适用通知。本次未发现确定的来源/许可证描述错误，未改content.ts。

## 知识检查与真实阻断

Windows、Node22.23.4/npm11.16.0。`npm.cmd ci --prefix tools/quality --ignore-scripts --no-audit --no-fund` 退出0、41包，见[安装日志](../../tests/manual/ui-studio/delivery-quality/quality-install.log)。未改package/lock、未升级依赖、未audit fix。

- `npm.cmd run check --prefix tools/quality` **退出1**，见[原始全范围日志](../../tests/manual/ui-studio/delivery-quality/knowledge-check.log)：115 Markdown、169 JSON、5 YAML、3 Brief、3预设、903本地链接；没有缩小扫描范围。无Brief/Token/YAML契约错误；6个真实坏链接，另有本轮PowerShell写audit JSON时带BOM的1项语法错误。
- audit JSON已去BOM并定点解析通过，原失败日志保留；不重复audit或全库扫描。
- `npm.cmd test --prefix tools/quality` 退出0，39项中38通过、Windows大小写用例1项明确跳过，见[测试日志](../../tests/manual/ui-studio/delivery-quality/knowledge-tests.log)。不代表应用/视觉检查。

**已恢复输入：** 协调者消息 `msg_c3b8dc8546bf` 确认导航输入漏带依赖并扩大本轮恢复范围。原样从固定提交 `f3e9e39cf4f3600ef1b90a7f1400af3542d9f7af` 恢复核心接线报告、navigation-core README及日志、core-wiring证据，共17文件，见[清单](../../tests/manual/ui-studio/delivery-quality/restored-inputs.json)。不重跑旧测试，不把fixture PNG当真实页面截图。修正后的定点JSON/链接检查见[复核结果](../../tests/manual/ui-studio/delivery-quality/targeted-verification.json)。

**剩余阻断：** `docs/records/2026-11-02-ui-studio-integration-phase1.md` 第39/40/43/44行引用的 `integration-phase1/typecheck.log`、`lint.log`、`build.log`、`build-storybook.log` 缺失，协调者确认ZCode工作区也未找到。由ZCode/协调者补真实附件或由原owner更正证据，不删除链接假装通过、不编造日志。最终候选知识门禁及精确SHA两个CI job未由本轮建立。

复用既有tools/quality与M06/M07证据，新增本报告及审计/许可/知识检查证据，另按明确授权恢复上述输入。不重跑应用旧suite、浏览器/像素矩阵或非必要hash；不改生产前端、计划、依赖或主分支；保留原成果、会话与worktree。
