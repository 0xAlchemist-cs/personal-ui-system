# M08 旧功能兼容验收

候选 `3cfd0b0a263ab25e770396dc3467aa3b9dc6244b` 的旧成员/导航旅程 **11/11 通过，零重试**；旧 17 Story ID 保留。结论限于本报告的旧功能兼容范围。

## 可供集成的测试补丁

最小提交：`71394c942e882801c882116f6e7ae930ded5ca0d`，来源基线：`f5eb522b6dbc9f05bc5d32eda9a4d1375cf5040e`。

- `members.spec.ts` 与 `navigation.spec.ts` 显式指定 `/#/examples/members`。
- 共用 fixture 新增可选 `entryPath`，默认仍为 `/`；既有 helper 和调用方式保留。
- 全部旧行为断言保留，包括筛选/分页/排序、清除保留排序、编辑校验/取消/保存/刷新恢复、唯一匹配行消失后的焦点与清除恢复，以及窄屏导航圈定/返回焦点和表格局部键盘滚动。
- 未修改 App、Studio 产品、新旅程或 Story 源码。

## 2026-11-02 实际检查

受检源码为上述最小提交；环境 Windows、Node `v22.23.4`、npm `11.16.0`、锁定 Playwright `1.62.1`。依赖仅在本 worktree 的 `showcase/app` 执行一次 `npm ci --no-audit --no-fund`，退出 0；npm 提示 esbuild 安装脚本未批准，后续 Storybook 构建实际成功。

| 检查 | 结果与范围 |
| --- | --- |
| `git diff --check` | 退出 0；补丁无空白错误 |
| `node node_modules/typescript/bin/tsc --noEmit -p tsconfig.json` | 退出 0；覆盖应用、Story、e2e 与现有配置 |
| `node node_modules/oxlint/bin/oxlint --deny-warnings e2e/fixtures.ts e2e/members.spec.ts e2e/navigation.spec.ts` | 退出 0；只检查本次变更的三个 e2e 文件；[退出码记录](../../tests/manual/ui-studio/legacy-regression/patch-checks.txt) |
| `npm run build-storybook` | 退出 0；有大于 500 kB chunk 和插件耗时警告 |
| `node node_modules/@playwright/test/cli.js test members.spec.ts navigation.spec.ts --list` | 退出 0；发现 11 项：桌面 3、平板 4、手机 4；这是发现数量，不是浏览器通过数量 |
| 原 17 Story ID | 历史人工记录的 17 个唯一 ID 全部存在于本次构建的 `storybook-static/index.json`，类型均为 story；详见 [完整 inventory](../../tests/manual/ui-studio/legacy-regression/story-inventory.json) |

检查复用历史 [17 Story 清单](../../tests/manual/showcase-v1/stories-final-check.json) 的身份信息，未复用历史运行成功作为本次证据。此次只核对构建索引存在性，未执行 Story play 或视觉验收。旧成员实现及对应 Story 相对基线无差异。

### 保留的失败

原拟执行发现命令 `npm run test:e2e -- members.spec.ts navigation.spec.ts --list`；npm 11 将 `--list` 当成自身配置并警告，实际启动了 Playwright。Vite preview 因本 worktree 未构建 `dist` 而退出 1，浏览器旅程未运行，未占用共享服务；之后改用上表直接 CLI 命令成功发现测试。没有为此构建旧 App 冒充候选验证。

## 候选交接与实际回归

协调者先确认 ZCode 暂无稳定候选 URL/SHA，后于 2026-11-02 指定新 Codex 接续 M08 阶段 2（`task_0a98ccb7dd76` / `ctx_e85cc9da25ae`，worktree `ui-studio-m08-codex`）。其基线 `f8fb9c0` 已包含 ZCode 草稿、本任务最小测试补丁 `71394c9` 和质量输入 `8166797`。最终由协调者提供以下实际受检输入：

- 产品 SHA：`3cfd0b0a263ab25e770396dc3467aa3b9dc6244b`；读取候选 worktree HEAD 确认一致。
- 构建来源：`ui-studio-m08-codex/showcase/app/dist`，由前端 owner 构建并提供 Vite preview `http://127.0.0.1:5198/`；本任务消费既有服务，未启动或重启它。
- 测试源码：本任务 `71394c9` 的三个 e2e 文件；与产品候选同路径文件 `git diff` 为空。候选 worktree 当时仅有报告/附件未提交变化，没有产品源码修改。
- 候选旧成员实现与七份旧 Story 源码相对 `f5eb522` 无差异。原 17 ID 的本地构建 inventory 仍适用其身份核对；候选完整 Storybook 构建/运行验收由整体验收 owner 负责。

在本任务 `showcase/app` 目录运行：

```sh
node node_modules/@playwright/test/cli.js test --config ../../tests/manual/ui-studio/legacy-regression/candidate.config.ts members.spec.ts navigation.spec.ts
```

[配置覆盖](../../tests/manual/ui-studio/legacy-regression/candidate.config.ts) 直接复用原配置，仅指定真实候选 baseURL、禁用自启动 webServer，并把报告与附件放入本任务目录；原三视口、单 worker、零重试和全部旧断言不变。

结果：2026-11-02 15:05:57 UTC 开始，耗时 29.2 秒，退出 0；桌面 3、平板 4、手机 4，11 通过、0 失败、0 跳过、0 flaky。实际浏览器 Chromium `151.0.7922.34`，视口 1440×900 / 768×1024 / 375×812，DPR 1、zh-CN、UTC、reduced motion。所有旅程均从 `/#/examples/members` 打开，编辑后的刷新也在该路由完成；console/pageerror、文档越界及焦点行为按原断言通过。

原始 [Playwright JSON](../../tests/manual/ui-studio/legacy-regression/candidate-results.json) 包含各项结果、环境和内嵌截图。已直接查看三份真实渲染截图：[桌面](../../tests/manual/ui-studio/legacy-regression/default-desktop.png)、[平板](../../tests/manual/ui-studio/legacy-regression/default-tablet.png)、[手机](../../tests/manual/ui-studio/legacy-regression/default-mobile.png)：筛选控件和分页可见且未被裁切，桌面侧栏/窄屏导航正常，窄屏表格按原设计局部横向滚动。成功运行没有生成失败截图或 trace；图片是诊断证据，不是像素基线。

### 候选执行前的配置失败

首次候选命令退出 1：证据目录不在应用的 ESM package 边界内，临时覆盖配置使用 `import.meta.url` 被按 CommonJS 加载，报 `Cannot use 'import.meta' outside a module`，浏览器未启动。将覆盖配置路径改为 `resolve(__dirname, ...)` 后执行上列命令，11 项通过；未修改产品或行为断言。

## 交付范围与剩余事项

本任务旧功能兼容范围已完成，未发现需要前端 owner 修复的产品缺陷。新 Studio 全矩阵、完整 Storybook 运行/视觉验收、桌面启动及候选两个 CI job 由协调者与相应 owner 按 [验收约定](../../tests/README.md) 收口；本报告不代替那些结果。
