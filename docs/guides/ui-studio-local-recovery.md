# Windows：恢复 UI Studio 本地主入口

平常直接打开 [UI Studio 项目库](http://127.0.0.1:5193/ui-studio/#/projects)。默认入口已更新到 12 项 coss ui 版，项目库仍用原 5193 地址。若在 5198 试用时有存稿，从 5198 下载项目 JSON，再在 5193 导入为副本。如果网页打不开，先确认 5193 是否还有监听；网页能打开时不用重新构建或启动。

Windows 桌面也可双击 **UI system**。它复用已运行的 5193 服务；服务没启动时，由[启动脚本](../../tools/launch-ui-studio.ps1)打开预览并进入项目库。关掉负责启动 Vite 的窗口后，再双击图标即可。5173 的旧项目仍在原浏览器站点；需要打开旧项目时，用 `%LOCALAPPDATA%\Personal UI System\UI system - 5173.lnk`，从旧版导出 JSON 后可在 5193 导入副本。

```powershell
Get-NetTCPConnection -LocalPort 5193 -State Listen -ErrorAction SilentlyContinue
```

## 5193 停了，且主入口文件还在

确认没有监听后，在**本工作区的仓库根目录**打开 PowerShell，运行这一行；保留该窗口，再打开项目库：

```powershell
npm.cmd --prefix showcase/app run preview -- --outDir dist-s03 --port 5193 --strictPort
```

它复用应用的 Vite 前台预览，绑定 `127.0.0.1`，服务整个 `showcase/app/dist-s03/`。不要把服务根改成 `dist-s03/ui-studio`，也不要换端口。若 5193 已被占用，命令会退出；先确认占用者，不关闭未知进程。

从公开候选全新安装使用 `npm run build:studio` 生成 `dist-phase05`，启动预览时将 `--outDir` 指向这个构建根目录。旧安装若没有备份页，用同一 origin 上已验收的备份页或先按单项目 JSON 备份，不清理站点数据。

## 只有主入口产物丢失才重建

前提：此分支源码及应用已安装依赖仍在。下列命令在主目录已存在时退出，不覆盖已有文件；仅在主目录缺失时生成它。已存的其它候选目录不会被清理。

```powershell
if (Test-Path -LiteralPath 'showcase/app/dist-s03/ui-studio') { throw '主入口目录已存在；保留它，先查文件或使用回退地址。' }
npm.cmd --prefix showcase/app run build -- --mode ui-studio --base /ui-studio/ --outDir dist-s03/ui-studio
```

`--mode ui-studio` 同时启用灯塔示例和原数据库名 `personal-ui-studio-ui-studio-v1`；`--base /ui-studio/` 控制构建资源地址。不要用默认构建替代这组参数。构建用的是仓内已验收的灯塔 JSON，不需额外下载。若是现有目录中的部分文件损坏，优先从自己的静态产物备份还原，不要在原目录直接重建。

## 保存、备份与回退

要备份整个 5193 项目库，在平时使用的浏览器先保存稿件，再打开[本机项目备份](http://127.0.0.1:5193/ui-studio/project-backup.html)下载 JSON，保存在仓库之外。完整备份含项目 ID、候选、工作稿、分组元数据和偏好。恢复时先在新的空白浏览器配置打开同一工作台地址，再到备份页恢复。目标已有项目或偏好时会拒绝写入；不要清空当前工作库来测试恢复。

- 关闭前台窗口前，在工作稿点 **保存并返回项目库**；重要项目再用 **下载项目 JSON** 单独备份。项目存在当前浏览器的站点数据中，不在构建目录里。用同一浏览器配置和 `http://127.0.0.1:5193` 地址续写；换为 `localhost`、换端口或清除浏览器站点数据，都不能直接看到原库。换电脑或换浏览器时，从备份导入为新副本。
- 如果新版产物有问题，先保存退出新版稿件，避免两个窗口同时编辑同一份。可从[本轮切换前的入口](http://127.0.0.1:5193/ui-studio/index-before-coss-actions.html#/projects)临时打开兼容稿，或按[本轮切换记录](../records/ui-studio-coss-promotion.md)回退静态入口。保留旧 HTML 和引用的 assets；源码重建不会重生旧构建或回退文件。
- 如果已经保存过含旧版不认识的组件的稿件（例如新版 Coss UI 样板），不要用旧版项目库判断稿件是否还在。旧版可能整页列不出，旧稿直链仍可用。用同一浏览器站点打开支持该组件的版本恢复访问，先从新版下载项目 JSON，再决定是否回退静态入口。

## 可重复的非停机验证

运行隔离验收，让现有 5193 保持运行：

```powershell
npm.cmd --prefix showcase/app run test:e2e:studio
```

测试单独启动 5205，验证旧项目 ID、保存、备份和空库恢复。不读写实际 5193 项目库。
