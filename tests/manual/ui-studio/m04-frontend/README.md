# M04 前端证据｜三套结构方案比较与文档树预览

运行环境：Windows，Chrome（channel chrome，headless），zh-CN，Asia/Shanghai，DPR 1，reduced-motion=reduce。核心依赖为协调者应用的 Codex 提交 `8f8ebc7c`（相对基线 `d8066ff`）。

Storybook dev 服务：初验为 `http://127.0.0.1:6014`；协调者修复回路复验时 6014 被一条无关出站连接占用为临时端口（无监听进程），改用 `http://127.0.0.1:6016`（同 Worktree、同代码），脚本以 `STUDIO_URL` 覆盖，结果 JSON 中 `base` 字段如实记录。

## 结果 JSON

| 文件 | 脚本 | 内容 |
| --- | --- | --- |
| [tree-results.json](tree-results.json) | `node src/features/studio/document/tree-check.mjs` | 文档树三设备规则检查（4 组，passed，0 pageerror） |
| [browser-results.json](browser-results.json) | `node src/features/studio/layouts/browser-check.mjs` | 比较全旅程检查（12 项，passed，0 pageerror） |
| [visual-verify.json](visual-verify.json) | `node src/features/studio/layouts/visual-verify.mjs` | 协调者修复回路目检核验：计算样式级断言（虚线边框/禁用按钮/可见文案）+ 放大 crop |
| [tree-failure.json](tree-failure.json)、[browser-failure.json](browser-failure.json) | 同上 | 迭代过程中的真实失败记录（保留，未删除） |

## 截图（均已实际打开查看）

| 截图 | 说明 |
| --- | --- |
| [tree-home-desktop.png](tree-home-desktop.png) | 桌面 1440 帧：Hero media-first、2:1 主辅行、双列网格、页头/页脚完整 |
| [tree-guide-desktop.png](tree-guide-desktop.png) | article 页 720px 阅读宽、居中 |
| [tree-admin-tablet.png](tree-admin-tablet.png) | 平板 768 帧：侧导航 fill、普通行纵向堆叠、三列网格收敛两列、主区在前；底部无缺失节点告警 |
| [tree-home-mobile.png](tree-home-mobile.png) | 手机 375 帧：导航折叠为菜单、Hero 媒体在上堆叠、全单列 |
| [tree-admin-mobile.png](tree-admin-mobile.png) | 手机后台页：表格局部滚动，帧不横向溢出 |
| [comparison-desktop.png](comparison-desktop.png) | 比较页整页：三候选纵排，差异说明 + 真实预览可读 |
| [comparison-tablet.png](comparison-tablet.png) | 平板 768 预览帧（已滚动到帧区域） |
| [comparison-mobile.png](comparison-mobile.png) | 手机 375 预览帧 |
| [comparison-stale.png](comparison-stale.png) | 候选过期态：生成/选择/自拼全部禁用并说明原因 |
| [comparison-reconfirm-stale.png](comparison-reconfirm-stale.png) | 协调者阻塞缺陷场景：改名→重新确认后，旧批 3 候选虚线过期、按钮禁用、生成保持可用 |
| [reconfirm-stale-status.png](reconfirm-stale-status.png) | 上图状态区放大：可见「来自已变更的分组输入」提示 |
| [reconfirm-stale-card-footer.png](reconfirm-stale-card-footer.png) | 上图卡片底部放大：过期提示 + 禁用交接按钮（视觉模型可正确读出） |
| [reconfirm-stale-card-head.png](reconfirm-stale-card-head.png) | 上图卡片头部放大：方案标题与 signature 摘要 |
| [comparison-exhausted.png](comparison-exhausted.png) | Fixture C 仅 Button：1 套真实候选 + 限制说明 |
| [comparison-page-mobile.png](comparison-page-mobile.png) | 375×812 真实视口下比较页自身无横向溢出，候选帧可见 |

## 关键布尔断言摘录（非"无异常"式结论）

- `heroTracks[0] / heroTracks[1]` ∈ (1.85, 2.15)：主辅行 2:1 轨道真实生效。
- `[data-node-id="guide-root"] offsetWidth === 720` 且居中偏差 < 2px。
- 平板：`admin-side offsetWidth > 700`（240 固定被 fill 覆盖）、`side.bottom <= main.top`（行堆叠）、`results.y < tools.y`（主区在前）、`admin-filters-row` DOM 子序 `['admin-results','admin-tools']`（阅读/键盘顺序真实前移，非 CSS order）。
- 手机：`.sg-hero--media-text` 面板与文字 `x` 相同（堆叠）且 `panel.y < text.y`（媒体在前）；`home-grid` 轨道数 1；页头 nav `offsetParent === null` 且菜单按钮可见，点击可开合。
- 全部页面/设备 `[role="alert"]` 计数为 0：不再有缺失节点告警（`admin-result-group` 无效引用已修）。
- 帧溢出：`frame.scrollWidth <= frame.clientWidth + 1`（home 与 admin 手机帧均断言）。
- 旅程：三候选 `signature` 去重后为 3；换一批后与旧集合交集为空；选方案 B 后 `sourceVariantId === candidates[1].id` 且 `workingDoc` 深拷贝、候选原稿不变；再换批 `workingDoc` 逐字段相等（不覆盖）；购物车变更后生成/选择/自拼按钮全部 disabled；自拼后每页根容器 `children` 为空、`sourceCart` 5 项保留；Fixture C 候选数 1（<3）且说明包含限制文案。
- 协调者阻塞缺陷回路：改名→重确认后 `.sc-candidate--stale` 计数 3、三卡 `border-style === 'dashed'`、交接按钮原生 `disabled` 属性 + `cursor: not-allowed`、状态区含「来自已变更的分组输入」；重新生成后过期计数 0、新批 id 与旧批不同、新批交接后 `workingDoc.pages[0].title === '改名后的官网'` 且 `sourceVariantId === candidates[1].id`。

## 目检方式说明

放大 crop（状态区/卡片头/卡片底）经视觉模型复核，文字与禁用态读出一致；整页截图的视觉模型空间描述与 DOM 边界盒断言冲突（已证明该模型在整页上会产生幻觉文本），故整页布局以 tree-check/browser-check 的边界盒与计算样式断言为准，crop 目检为佐证。
