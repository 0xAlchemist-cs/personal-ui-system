# Phase 05 RC3 — UI Studio 公开候选

> 这是 Phase 05 发布前的候选档案。正式成果已随 [v0.1.0](https://github.com/0xAlchemist-cs/personal-ui-system/releases/tag/v0.1.0) 发布；文中的候选和待办描述当时的状态。

这个分支是从已公开的 `main` 组装的源码快照。不包含本地 5193 项目库、历史诊断、缓存、构建产物或其他工作分支的提交历史。日常项目、已安装快捷方式及 5193 服务不随源码提交变化。

## 安装和验证

使用 Node 22（至少 22.12）和 npm 11.16.0。干净克隆后：

```powershell
npm ci --prefix tools/quality
npm run check --prefix tools/quality
npm test --prefix tools/quality
cd showcase/app
npm ci
npm run typecheck
npm run lint
npm test
npm run build
npm run build-storybook
npx --no-install playwright install chromium
npm run test:e2e
npm run test:e2e:studio
```

成员页冒烟使用独立 5187，工作台使用独立 5205。工作台验收按 125 项可浏览、49 项可用于排版、12 项 coss ui、三套可编辑样板检查，也覆盖三方案、多选、比较、选稿和自由拼装、保存失败恢复、Prompt、项目 JSON、预览图与 ZIP，以及空库备份恢复。两个测试入口不能互代；GitHub [Quality](../../.github/workflows/quality.yml) 同时覆盖它们。

日常使用从 `showcase/app` 运行 `npm run build:studio`，再运行 `npm run preview -- --outDir dist-phase05 --port 5193 --strictPort`。打开 [5193 项目库](http://127.0.0.1:5193/ui-studio/#/projects)。若已有服务，先用它，不要为验证而接管该端口。建项目用自己的浏览器，测试用 Playwright 隔离上下文。

## 许可、旧数据和回退

保留 coss ui、Magic UI 及经审核的派生源码、原始版权声明和运行素材。React Bits 和两项 Tweet 仍不接入；夹具所留为验证状态、数量及引用路径等必要事实，不含组件实现或授权研究归档。原始证据与私有数据不随 Git 分发。此候选也不分发离线编译包。

备份、恢复、防止覆盖已有库以及回退入口见 [Windows 本地维护](../guides/ui-studio-local-recovery.md)。恢复保留 ID 前应确认目标浏览器是空库；静态版本回退不修改浏览器数据。

## 公开范围和夹具

快照建立在公开基线上，未将本地开发线的历史提交纳入候选。保留应用、原设计知识库、开发合同及公开验收摘要；旧 trace、研究归档、实验和重复取证素材不进入公开分支。

36 项第一方组件的可复制 Prompt 固定到本分支的源码快照 `7d3997447e56de3a1e495fe8efe55bbe8a65f855`。从本地候选核对时，用 `git show <源码快照>:<提示词中的路径>`；GitHub 来源链接在该分支获准推送后可用。第三方组件仍使用各自的固定上游来源。

当前交付树同时脱敏已公开基线中的旧日志路径，并移出三份 Playwright trace 归档。早期验收记录的原日志、附件及校验结论仍对应当时的历史版本，不以脱敏副本取代原始证据。已公开的祖先提交 `90a3ff389772aa4556dce18b45f6004239e9830a` 保持不变。

核对了 131 项构建或测试输入，包括 120 条原证据路径；两份 React Bits 原始研究文件替换为独立的事实投影，仅保留 1,274 个 registry 名称和 708 个经固定树验证的路径。402 项排除记录、218 项许可待审、Magic UI 77/79 和负例断言均保留。S01 结果中的六处本机路径被替换，状态和测试结果不变。

干净克隆的工作台测试使用版本化的合成旧稿和备份恢复用例。若还要验证真实的上一版静态程序，用**独立克隆**准备上一版构建，将其入口 `index.html` 及引用的 `assets/` 放在该克隆的 `showcase/app/dist-s03/ui-studio/`。在仓库根目录打开 PowerShell：

```powershell
Set-Location showcase/app
npm run build:studio
node e2e/stage-daily-entry-previous.mjs dist-phase05
npm run preview -- --outDir dist-phase05 --host 127.0.0.1 --port 5206 --strictPort
```

保留预览窗口，在另一个 PowerShell 中进入这个克隆的 `showcase/app` 再运行：

```powershell
$env:DAILY_ENTRY_URL = 'http://127.0.0.1:5206/ui-studio/'
node node_modules/@playwright/test/cli.js test -c e2e/ui-studio-default-entry.config.ts ui-studio-previous-release.check.ts
```

测试在独立的 5206 浏览器上下文中，用旧版保存项目，再通过相同地址验证新版读取及旧版回退。不向 5193 拷贝产物，不使用日常浏览器配置。

远端 Quality 与发布须针对实际公开提交另外核验；本地提交并不替代远端检查。
