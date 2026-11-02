# UI Studio M08：本地候选验收

## 结果与使用入口

**阶段 2 的本地首页、路由和宿主旅程已完成；M08 整体发布验收仍待授权操作。** 无 hash 首页为 36 项效果图库，购物车、方案比较、编辑、项目库、收藏和旧成员路由可用。候选生产预览：`http://127.0.0.1:5198/`；旧示范为 `http://127.0.0.1:5198/#/examples/members`。

执行者 Codex，Task `task_0a98ccb7dd76` / Dispatch `ctx_e85cc9da25ae`。独立分支 `codex/ui-studio-m08-finish`，基线 `f8fb9c0f9f9af2afd9be76cace2e08d6994a0ac0` 保留未验收草稿和已交付输入。集成阶段 1 `f5eb522` 已由协调者放行，本轮没有重新执行该阶段。

**最终产品源码：`a4f16e0e4e4078e290eb526e06dedc126f72810f`。** `showcase/app/dist` 来自本 worktree 的成功生产构建，独立 Vite preview 绑定 5198；服务与证据保留。后续提交仅收录测试、说明和外部已交付证据，不把桌面 main 的服务当成本候选。最后交付提交的完整 SHA 见任务完成回执。

## 实现与复用

- 在已有 StudioApp 草稿上修复，不重做 Gallery、Cart、CandidateComparison、Editor、ExportDialog 或存储核心。App/main/ShowcaseThemeProvider 的草稿接线保留；外壳固定主题，预览通过局部 `StudioPreviewProvider` 隔离。未改变 Schema、文档命令、锁文件或旧测试。
- 同项目的 cart/compare/edit 路由保持同一个工作台与隐藏保活编辑器，撤销/重做历史不因切页重建。编辑器仍为 `lazy()` 独立 chunk；首页脚本请求实测没有加载 `StudioEditor`。
- 每个打开的项目由 keyed `ProjectSaveBoundary` 拥有唯一 saver。不同项目与返回项目库先 await 该 saver 的 flush；失败保留旧会话、hash、内存稿与编辑历史，JSON 下载/显式重试仍可用。删除了保存失败弹窗中无成功保存即离开的出口。
- 外部 hash 的失败回退用 `replaceState`，不追加补偿历史；同步 hashchange 使相同目标可再次尝试。正常内部导航在 flush 成功后才改变 hash；测试另断言失败的项目库点击没有增加浏览器 history 长度。
- 恢复有效 sidecar 的项目可直接进入比较与继续生成，不伪造新的用户确认；带失效 sidecar 的新会话进入 cart。重新确认提交项目和新 metadata 后，旧错误提示立即消失，并可保存/刷新后继续。新建空项目不反复显示创建时捕获的“购物车为空”旧错误。
- 收藏沿用 preferences 与详情收藏按钮，独立于购物车；默认、空结果、封面缺失恢复等图库能力继续使用 M02 实现。

## 本轮实际检查

环境：Windows，Node `22.23.4`、npm `11.16.0`，React `19.3.1`、Ant Design `6.6.7`；应用与质量工具分别按已有锁文件各安装一次，无依赖变更。Playwright 使用本机固定 Chromium；旧回归记录版本 `151.0.7922.34`，新浏览器测试同一包内浏览器；独立原生缩放检查为 Chrome `156.0.8078.74`。新 Playwright：zh-CN、UTC、DPR 1、light、reduced motion；截图字体使用本机系统栈。Chrome 缩放使用独立临时 profile，不修改用户浏览器。

| 检查与实际命令 | 结果与证据 |
| --- | --- |
| `npm.cmd run build`（应用目录） | 退出 0，包含 typecheck；[最终构建日志](../../tests/manual/ui-studio/final/build-lazy.txt)。独立编辑器 chunk 约 44.26 kB；入口约 1.34 MB，仍有 >500 kB 包体警告，未修改阈值 |
| `npm.cmd run typecheck --prefix showcase/app` | 退出 0，[日志](../../tests/manual/ui-studio/final/typecheck-delivery.txt) |
| `npm.cmd run lint --prefix showcase/app` | 退出 0，[最终源码日志](../../tests/manual/ui-studio/final/lint-final-source.txt) |
| `npm.cmd run test`（应用目录） | 退出 0，17 文件、273 测试通过；[日志](../../tests/manual/ui-studio/final/unit-tests.txt)。之后产品修改限于 hash 回退通知和初始提示显示；相关行为另由最终浏览器检查覆盖，未重跑不受影响的核心单测 |
| `npm.cmd run build-storybook --prefix showcase/app` | 退出 0，[最终日志](../../tests/manual/ui-studio/final/storybook-final-source.txt)。没有把构建/inventory 写成全 Story 运行验收 |
| `antd lint` StudioApp / StudioSelectionWorkbench / ProjectSaveBoundary | 三项均 0 issues，[App](../../tests/manual/ui-studio/final/antd-app.txt)、[工作台](../../tests/manual/ui-studio/final/antd-workbench.txt)、[边界](../../tests/manual/ui-studio/final/antd-boundary.txt)。CLI 提示有更新，按本任务不升级工具的限制保留现状 |
| `M08_RUN=delivery node node_modules/@playwright/test/cli.js test --config ../../tests/manual/ui-studio/final/m08.config.ts`（应用目录；PowerShell 用 `$env:M08_RUN='delivery'`） | 退出 0，**实际执行 6 项通过**：三视口图库各 1 项，桌面 J1/J2/跨项目恢复各 1 项；编辑相关 6 个窄屏重复实例显式跳过，未算通过。[JSON](../../tests/manual/ui-studio/final/browser-delivery.json)、[日志](../../tests/manual/ui-studio/final/browser-delivery.txt)，受检产品 `1c87a27`。最终仅修正已保存草稿从 cart 打开时的过早编辑器加载；在 `a4f16e0` 定点重测完整 J1 并新增网络请求断言，退出 0、1 项通过：[JSON](../../tests/manual/ui-studio/final/browser-lazy.json)、[日志](../../tests/manual/ui-studio/final/browser-lazy.txt)，不把该重复执行另算一种旅程 |
| `node tests/manual/ui-studio/final/shell-visual.mjs` | 退出 0；新外壳/cart/收藏的三视口、键盘与真实 200% 缩放通过；[结构化结果](../../tests/manual/ui-studio/final/shell-visual-results.json)，受检 `1c87a27`，最后仅改已有草稿从 cart 打开时的编辑器加载条件，不影响这些页面 |
| `npm.cmd run check --prefix tools/quality`；`npm.cmd test --prefix tools/quality` | JSON/YAML、Brief、Token 与本地链接检查退出 0；[检查](../../tests/manual/ui-studio/final/knowledge-delivery.txt)。测试退出 0，38 通过、1 项 Windows 大小写用例按既有规则跳过；[测试](../../tests/manual/ui-studio/final/knowledge-tests-repaired.txt)。安装前失败与 BOM 问题保留 |

### 两条旅程新增的宿主/路由证据

**J1** 从无 hash 图库逐项加入 Fixture B 五组件，手动归入一个管理页面，确认 → compare hash → 生成三套 → 第二套 → edit hash。真实修改数据概览标题为“团队成员”，工作稿 revision 1；进入运行预览再 Escape 返回，文档不变。切 02→03→04 后撤销/重做恢复相应 revision。实际 IDB 写事务取消时，返回项目库失败：hash/浏览器 history 长度/内存工作稿/redo 都保持，下载 JSON 可用；恢复写入并重试后成功保存。导出用途回写、下载 final ZIP，项目库再打开及 edit 路由刷新恢复同一工作稿；cart 路由刷新后比较按钮与候选继续可用。

证据：[重开编辑器](../../tests/manual/ui-studio/final/j1-routed-reopen.png)、[失败保留](../../tests/manual/ui-studio/final/failed-save-keeps-editor.png)、[参考包](../../tests/manual/ui-studio/final/j1-final.zip)。

**J2** 从首页加入 Fixture D 五组件，建议多页面并手动分配 Button；确认、生成后自由拼装，读取 JSON 确认初始全为空布局容器、5 项购物车保留。插入 Hero/Button，下载 JSON，保存返回项目库 → 导入确认 → 新项目 ID，工作稿逐字段相等；all 明确禁用，填写用途后 final 下载成功。此用例补新增宿主、4 页分组与导入/路由路径；拖拽、自由层级、手机微调等编辑器内部检查复用 M05，不冒称本轮重跑了完整矩阵。

证据：[导入后导出](../../tests/manual/ui-studio/final/j2-imported-export.png)、[项目 JSON](../../tests/manual/ui-studio/final/j2-project.json)、[参考包](../../tests/manual/ui-studio/final/j2-final.zip)。两包 PNG 另用 Pillow 实际解码并核对 manifest 的尺寸/修订，见 [包验证](../../tests/manual/ui-studio/final/package-validation.json)。

**跨项目恢复** 另建真实 IDB 项目记录，故意放入过期 confirmedInputKey；旧项目有历史时触发 hash 换项目并取消写事务，确认旧项目/URL/redo 均保留。恢复写入重试并再次使用同一目标地址后，成功打开目标且路由钉在 cart；重新确认后旧 alert 清除，保存/刷新 compare 后生成按钮可用。[重确认截图](../../tests/manual/ui-studio/final/reconfirmed-session.png)。本轮只检验新增宿主消费，不重跑导航存储 owner 的 4 组核心 IDB 矩阵。

### 直接查看截图后的判断

已查看最终图库桌面/手机、cart 平板/手机、重开编辑器、导入导出、原生缩放截图。首屏以真实封面、搜索和分类为主体；三视口导航与保存动作均能换行，矩阵使用局部横向滚动，未裁切全局按钮。200% 为 Chrome settingsPrivate 设置并读回：1440→720 CSS px、DPR 1→2、visualViewport.scale=1、body zoom=1，非 CSS 或画布缩放。图库、收藏键盘跳转和加入购物车均实际操作；减少动效后封面 transition 为 `1e-05s`。

截图：[桌面图库](../../tests/manual/ui-studio/final/gallery-desktop.png)、[平板图库](../../tests/manual/ui-studio/final/gallery-tablet.png)、[手机图库](../../tests/manual/ui-studio/final/gallery-mobile.png)、[cart 768](../../tests/manual/ui-studio/final/cart-768.png)、[cart 375](../../tests/manual/ui-studio/final/cart-375.png)、[图库真实 200%](../../tests/manual/ui-studio/final/gallery-zoom-200.png)。窄屏主编辑手势限制仍按 M05 提示，不把图库响应式通过推广成手机完整编辑器保证。

## 已交付输入与复用范围

- [阶段 1 报告](2026-11-02-ui-studio-integration-phase1.md) / `f5eb522`：11 个实际跨模块 checks、浏览器进程关闭重开与工作稿/sidecar 恢复；不重跑。四份原始日志由证据 owner `6e203a0` 恢复，协调者应用；[provenance](../../tests/manual/ui-studio/integration-phase1/log-recovery-provenance.json) 保留来源，不记为本轮执行。
- [旧功能回归](ui-studio-legacy-regression.md) / `06a9e2a`：独立 owner 消费本分支 `3cfd0b0` 构建，原 members/navigation 三视口 **11/11、零重试**。之后只改 Studio 项目切换通知/提示，旧成员路由分支、Provider、成员及 17 Story 源码不变；没有要求重复旧矩阵。经协调者明确授权，仅移除交付 `story-inventory.json` 的 UTF-8 BOM 并 JSON.parse 验证，数据不改。
- M05 内部编辑、设备覆盖、拖拽/层级与三预设/键盘/200% 证据复用 [M05 报告](ui-studio-m05-frontend.md)；导出 all、资源失败、剪贴板拒绝复用 [M06 报告](ui-studio-m06-frontend.md)和 [M07 报告](ui-studio-m07-frontend.md)。引用适用的原范围，不把它们改写为最终源码全矩阵。
- [依赖与许可证输入](ui-studio-delivery-quality.md) / `8166797`：4 moderate 属 Storybook 开发链、两条公告；可信源码本地整合非阻断。不自动升级依赖，不将其写成零漏洞。

## 失败、修复与未测项

原始尝试日志和对应 JSON 全留在 `tests/manual/ui-studio/final/`，失败 trace/截图目录也保留。没有通过增加重试或放松失败恢复断言消除失败。

1. 证据目录配置在应用 ESM 边界外，首次使用 import.meta 导致配置加载失败；改用 `__dirname`。J1 定位器先后不匹配原生 select 标签、中文关闭按钮与 AntD 双字空格，已按实际控件修正。
2. 最初在异步 IDB 回调里 throw 的故障注入造成 pageerror；改为真实事务 abort，保留事务失败、未保存与恢复断言。重试按钮 loading 图标短暂进入可访问名称，定位保留“立即保存 / 重试”语义而允许图标前缀。
3. 实际发现 hash 回退后 App 没收到通知，相同目标不能再次重试；修复回退 hashchange。一次拟验证构建被新增测试递归 JSON 类型的 TS2589 阻止，dist 仍为旧 `3cfd0b0`；该轮不是新源码验证，已向协调者更正。用序列化字符串跨测试边界后构建成功，再在新产物验证。
4. 实际截图发现新建空会话的旧“购物车为空”提示在加入组件后仍显示；将初始重确认状态绑定到打开的会话，再确认成功由新 metadata 消除提示。最终截图/恢复测试覆盖修复。
5. 质量工具首次缺少独立锁依赖，检查/测试均失败；按该工具锁安装一次后，唯一剩余问题为外部交付 inventory BOM。移除 BOM 后重新执行知识检查；不改质量标准。
6. 最后按原需求核对发现已有工作稿从 cart 直达时仍会提前加载隐藏编辑器；改为仅首次进入 edit 才加载，进入后仍保活。完整 J1 补实测 cart 刷新没有 StudioEditor 脚本请求，直接编辑入口和同项目历史均继续通过。

**待授权：** 精确交付 SHA 的 `Knowledge contracts` 与 `Showcase checks and builds` 两个 CI job 尚未运行；未 push/PR/merge、未同步 main。桌面图标仍指向 main，未执行“候选作为桌面默认首页”的双击、重复启动或图标验收。协调者获得授权后安排这些检查，满足现有标准后才关闭整体 M08。

**未新增检查：** 原 17 Story 全部运行/全视觉矩阵、本轮多浏览器/读屏/真实手机与全站全键盘没有重跑；旧源码不变的历史证据保持原范围。编辑手势、all 导出与五类既有失败恢复仅复用相应模块已验收证据；新增路由/宿主缺口由本轮实测补齐。无像素基线，无公共资产晋级。

下一步是协调者复核此本地候选及依赖证据；没有已授权的下一开发模块。
