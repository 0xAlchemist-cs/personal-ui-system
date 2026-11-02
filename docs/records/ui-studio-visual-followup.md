# M08 后续：手机图库首屏与购物车参考封面

## 结果与候选

两项视觉修整完成。375×812 首页现在完整显示第一张效果图；购物车每个实例有 72×64px 参考封面，详情、复制和移除沿用原行为。

- 产品源码：`4a693197ce03c96e01a64e989df7fd9dd00d6f59`，基于已完成 M08 `64d6edcdffa51983272a7fbbcf60f303080cb260`。
- 候选：`http://127.0.0.1:5198/`，成功构建后更新本 worktree `showcase/app/dist`，由既有独立 Vite preview 提供；服务保留。
- 本轮 Task `task_90e10303044c` / Dispatch `ctx_e6a8b00da75b`，执行者 Codex。依据协调者采纳的 ZCode 消费评审 P1 两项及其 home-375/cart-1440 截图，不实施 P2/P3。

## 变更

**图库：** 保留现有标题字号、正文与 44px 控件高度，缩短副标题；仅窄屏减少标题区留白，搜索独占一行，类别、场景和清除并排。查询结果与预设说明仍直接显示。桌面仍为原有标题/筛选条/三列图库层级。

**购物车：** 按 `componentId` 直接复用 `/studio-covers/<id>.png`，图片 contain 显示且不裁切；固定空间避免加载跳动，失败后显示“封面不可用”，详情仍可打开。图像为装饰性参考，避免重复朗读组件名称；实际组件名、变体 ID 与实例序号保留在相邻文字中。

封面的真实来源由既有 `gallery/capture-covers.mjs` 和 public provenance 定义：**默认变体、Minimal SaaS、初始演示状态**。购物车明确显示“参考封面：默认变体 · Minimal SaaS。当前实例效果见详情。”；不把 Button disabled、Hero stack 或用户改过的属性冒充成已匹配的实时缩略图。详情继续使用真实 `item.props` 和 `project.presetId`。

生产修改仅 GalleryPage/gallery.css、CartPanel/cart.css 四文件；Schema、路由、存储、导出、依赖锁、旧测试与原未提交产物均未改。

## 实测与直接看图

环境：Windows、Node 22.23.4、npm 11.16.0、Chromium 151.0.7922.34；隔离浏览器 context，zh-CN、未覆盖系统时区、DPR 1、reduced motion。视口为真实 375×812 与 1440×900，没有 CSS 缩放或画布缩放。

| 检查 | 实际结果 |
| --- | --- |
| 手机首屏 | 首封面 x=16、y=478.125、宽343、高214.375，底部692.5＜812；原评审中顶缘约669。完整图片、组件标题及用途都进入首屏；[截图](../../tests/manual/ui-studio/visual-followup/home-375.png) |
| 桌面层级 | 标题/计数、筛选条和三列真实封面保持，清除按钮焦点描边可见；[截图](../../tests/manual/ui-studio/visual-followup/home-1440.png) |
| 筛选与键盘 | 搜索无结果/清除、类别、博客场景均实际操作；Tab 顺序仍为搜索→类别→场景→清除，无横向溢出 |
| 多项购物车 | Button disabled（修改按钮文字）、Hero stack、DataTable 共3个不同实例 ID；封面 URL 按对应组件匹配，均加载成功，实测宽72px；实际变体文字不变；[1440](../../tests/manual/ui-studio/visual-followup/cart-1440.png)、[375](../../tests/manual/ui-studio/visual-followup/cart-375.png) |
| 详情/复制/移除 | 真实详情按钮显示修改后的“本实例禁用按钮”且确实禁用；Escape 回到原详情按钮焦点。复制 Hero 得到新 ID 和选中态，移除复制项后原3个 ID/顺序不变 |
| 加载与失败 | 故意延迟 Hero 封面请求时占位72×64；随后取消请求，显示错误且尺寸不变。真实 Hero 详情仍可打开，关闭返回触发焦点，375无横溢；[加载](../../tests/manual/ui-studio/visual-followup/cover-loading-375.png)、[失败](../../tests/manual/ui-studio/visual-followup/cover-error-375.png) |

已直接打开查看上述六类截图：手机首图完整可辨认，正文和控件没有整体缩小；购物车三种封面的结构可区分，长 ID 允许换行，操作按钮没有截断。错误状态仍保留选择与详情出口。

## 命令与失败保留

- `npm.cmd run build --prefix showcase/app`：退出0，包含 `tsc --noEmit` 类型检查；[构建/类型日志](../../tests/manual/ui-studio/visual-followup/build.txt)。保留原有 >500kB 入口包体警告，不改门槛。
- `npm.cmd run lint --prefix showcase/app`：退出0；[日志](../../tests/manual/ui-studio/visual-followup/lint.txt)。
- `antd lint showcase/app/src/features/studio/cart/CartPanel.tsx --format json`：退出0、0 issues；[结果](../../tests/manual/ui-studio/visual-followup/antd-cart.txt)。没有新增 Ant Design API 用法或升级工具。
- `node tests/manual/ui-studio/visual-followup/check.mjs`：首轮前4组检查通过、无 pageerror；第5组准备时未等待持久化就刷新，重开购物车为0项，定位不到 Hero，退出1。原始 [结果](../../tests/manual/ui-studio/visual-followup/results.json)、[日志](../../tests/manual/ui-studio/visual-followup/browser.txt)、[失败截图](../../tests/manual/ui-studio/visual-followup/failure.png) 保留；已在复现脚本刷新前补显式保存等待，未重复前4组有效检查。
- `node tests/manual/ui-studio/visual-followup/cover-error-check.mjs`：只补加载/错误一组，直接在当前会话控制图片请求，不依赖刷新/保存时机；退出0、无 pageerror，见 [结果](../../tests/manual/ui-studio/visual-followup/cover-error-results.json)、[日志](../../tests/manual/ui-studio/visual-followup/cover-error-browser.txt)。这补齐的是测试准备缺口，未修改产品保存逻辑。
- 两个本轮浏览器脚本由既有 Oxlint 定点检查，退出0、无告警；未增加依赖。

本轮按两项视觉修整做有界检查，没有重跑旧11项或 M05～M08 全矩阵，没有计算内容 hash。原完成记录和全部既有/失败产物保留。

## 剩余

精确交付 SHA 的两个 CI job、main 同步、桌面入口切换仍待授权；没有 push、PR、merge 或桌面部署。M08 原完成任务记录不变，本报告只覆盖这次两项视觉 follow-up。
