# UI Studio 静态入口与回退

在已使用的 5193 站点继续打开项目。切换入口时先保存工作稿；静态文件和浏览器项目库是两件事。当前已经运行的安装不随这个候选分支变化。

如果要回退已进行过 coss 切换的本地安装，确认静态目录中留有两份 `*-before-coss-actions.html`，并保留新旧入口引用的资源。可先用同一站点的 `index-before-coss-actions.html#/projects` 打开旧版支持的稿；旧版不认识的组件应在新版打开，不通过清空浏览器数据解决。

需要把主地址回到旧版时，先复制并保留现在的 `index.html` 和 `effect-preview.html`，再分别用同目录的切换前版本原子替换。若没有旧 HTML 快照，请先找回对应静态产物，不要拿另一端口的数据冒充原库。维护手册见 [Windows 本地维护](../guides/ui-studio-local-recovery.md)。
