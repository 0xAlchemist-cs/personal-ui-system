# M03｜购物车和可编辑页面分组

## 可用结果

实现提交：`5b0d4945241a6ce18c1df5948dc557c8a24e5c2a`。前置为协调者已验收的 M02 `c00ed76ff760db4c65edb8ea0b89be4f7272d88b`，验收原件在同级 Worktree `ui-studio-m02-acceptance-20261101/REVIEW.md`。

现在可以从真实图库加入组件，定位重复项、显式复制、查看实例预览，调整页面归属，再发出真实分组确认事件。没有生成虚假候选；M04 生成尚未接入。

- [从空车开始](http://127.0.0.1:6013/?path=/story/studio-cart--journey)
- [四类页面分组矩阵](http://127.0.0.1:6013/?path=/story/studio-cart--semantic-groups)
- [导航冲突处理](http://127.0.0.1:6013/?path=/story/studio-cart--navigation-conflict)
- [既有稿件保留](http://127.0.0.1:6013/?path=/story/studio-cart--existing-draft)
- [完整操作与截图索引](../../tests/manual/ui-studio/m03/README.md)

既有 6012 Storybook 保留，6013 为本次独立服务。默认应用入口和桌面入口没有改成 Studio。

## 实现与复用

新增目录 `showcase/app/src/features/studio/cart/`：

| 文件 | 职责 |
| --- | --- |
| `CartPanel.tsx` | 实例选择、复制、移除、一次清空确认、真实详情 |
| `PageGrouping.tsx` | 页面新建/重命名/删除、可编辑矩阵、冲突与确认门槛 |
| `suggest-pages.ts` | 以注册表的 level、roles、scenes、defaultPageKind 作确定性建议；不确定项保留原因 |
| `transitions.ts` | 纯项目转换、确认条件、输入标识、导航冲突与会话备选类型 |
| `StudioSelectionWorkbench.tsx` | 将原 GalleryPage.onAdd 与上述功能连接到同一 StudioProject，输出真实确认回调 |
| `Cart.stories.tsx` | Journey、SemanticGroups、NavigationConflict、CartPanel、ExistingDraft 五个 Story |
| `suggest-pages.test.ts` | 六个有针对性的规则、转换与解析兼容用例 |
| `browser-check.mjs`、`render-check.mjs` | 完整关键旅程与最终响应式视觉复核 |

复用 M01 `createProject`、StudioProject/CartItem/PagePlan、历史文档快照契约；复用 M02 GalleryPage、注册表、PreviewStage 与 StudioPreviewProvider。详情使用所选实例的设计 props，运行态不回写购物车。复用已有 Modal 焦点辅助和 minimal-saas 语义 Token；没有修改公共 Token、封面、依赖、锁文件、入口或 Gallery 源码。

### 经协调者授权的最小相邻修正

M01 `document/project.ts` 原实现全局禁止同一来源 ID 出现在多个页面，与既有公共 header/navigation/footer 可复用的契约冲突。协调者明确授权后，仅改 assignment 校验：同页重复仍拒绝，非共享组件跨页仍拒绝，注册表声明的共享角色可跨页；历史 sourceCart 和文档解析保持原义。六个 focused case 中包含共享分组往返、同页重复/主内容跨页拒绝及移除全局条目后历史快照保留，没有改 schema、types 或共享计划。

## M03 验收对应

- [x] 同 componentId + variantId 的再次加入返回既有实例 ID 并聚焦；“复制一份”创建新 UUID。实例数量是 cart.length。
- [x] 单项移除清理每页归属；清空整车只有一次显式确认，可取消。旧工作稿与候选保留。
- [x] Hero + ArticleList + DataTable + LoginForm 得到官网、内容页、管理页、账户页；Button 留待分配并说明缺少页面上下文。公共区块要求用户明确选择页面。
- [x] 一个 SiteHeader 分到官网和内容页，保留相同 CartItem/sourceCartId 语义；移除后所有 assignment 清除。主内容选新页时自动移出旧页。
- [x] 同页 SiteHeader/SidebarNavigation 主导航冲突有明确提示，可保留一种、在矩阵移页或显式设为本次备选；“保留”不丢另一实例，而让它待分配。
- [x] 新建/重命名/删除空页；有组件页面删除必须选择另一页或取消，移动时去重而不丢购物车实例。
- [x] 空车、没有页面、待分配、未解决冲突均禁用确认；按钮旁给出原因。有效输入发出确认事件，候选不被伪造。
- [x] 购物车/分组变化重置 planConfirmed；旧 candidates、workingDoc、revision、sourceVariantId 和来源快照保留；通过当前输入派生过期状态，不破坏旧快照。
- [x] 实际桌面、平板、手机矩阵与焦点证据已保存并打开检查；手机局部横滚，固定组件行头，正文不缩小以塞入矩阵。

## 后续消费接口与实际边界

```ts
type GroupingConfirmation = {
  project: StudioProject;
  inputKey: string;
  alternatives: Record<string, string[]>; // pageId -> 该页本次备选导航的 cartId
};
```

`StudioSelectionWorkbench.onConfirm` 真正发出上述事件；Story 同时保留最后一次事件供查阅。`groupingInput(project, alternatives)` 对当前 preset/cart/pagePlan/备选会话产生可比较的字符串，不计算文件哈希。M04 应使用同一输入语义判断过期，不能通过覆盖候选来表达过期。

**备选导航只在当前会话成立。** 保留全部 cart 与 assignment，不给 StudioProject 偷加字段；任意购物车/分组变化清除会话备选，并要求重新确认。恢复项目但没有这份备选元数据时，重新将两个主导航视为冲突，不能直接生成；工作台初始状态和确认入口均按当前冲突判定。协调者已接受这个 M03 会话事件交接方案。

M04 的实际接入者须消费 alternatives 元数据，或在缺失时要求重新确认，不能把备选当第二个主导航。跨会话持久化的备选语义还需 M04/M07 在其授权范围内协调，当前未宣称完成；本模块没有实现生成、存储、导出或后续模块。

## 实际检查

环境：Windows，Node 22.23.4，锁定 React 19.3.1、Ant Design 6.6.7、Storybook 10.6.3、Vitest 5.0.5、Playwright 1.62.1。浏览器为本机 Chrome 156.0.8078.74，zh-CN，Asia/Shanghai，DPR 1，reduced-motion=reduce；字体沿用 Segoe UI / PingFang SC / Microsoft YaHei / sans-serif 系统栈，无外部字体下载。

下列应用命令在 `showcase/app` 执行，均针对本次来源内容；未重跑旧 M01/M02、成员页整套测试或 36 个封面。

| 命令 / 检查 | 实际结果 |
| --- | --- |
| `npx vitest run src/features/studio/cart/suggest-pages.test.ts` | 退出 0，1 文件 / 6 用例通过 |
| `npm run typecheck` | 最终退出 0；最初的 Button currentTarget 类型和 unknown 闭包收窄错误已修复 |
| `npm run lint` | 最终退出 0 |
| `antd lint src/features/studio/cart --format json` | 退出 0，0 issues，partial=false |
| `node node_modules/vite/bin/vite.js build` | 退出 0；沿用旧默认入口，保留 chunk-size 提示 |
| `node node_modules/storybook/dist/bin/dispatcher.js build --output-dir "$env:TEMP/ui-studio-m03-storybook-20261101"` | 最终退出 0，新 Story 全部编入；[日志](../../tests/manual/ui-studio/m03/storybook-build.txt)保留 chunk-size/插件耗时提示 |
| `node src/features/studio/cart/browser-check.mjs` | 最终退出 0，六段关键旅程通过，0 pageerror；[实际 JSON](../../tests/manual/ui-studio/m03/browser-results.json) |
| `node src/features/studio/cart/render-check.mjs` | 退出 0，1440×900 / 768×1024 / 375×812；无全局水平溢出，手机矩阵可聚焦并用方向键横滚；[结果](../../tests/manual/ui-studio/m03/render-results.json) |

初次 `npm --prefix ... exec` 的 Vitest root 指向仓库，随后在应用 cwd 明确执行同一文件确认适用配置；两次都只运行这六个用例。Storybook 首次启动受 PowerShell/npm 参数传递影响，之后查询实际 package bin，直接使用 `dist/bin/dispatcher.js` 启动成功；没有安装依赖或改环境配置。

首次浏览器检查暴露中文两字按钮的自动插空名称，改为复用 M02 的 StudioPreviewProvider；购物车详情也补齐关闭后焦点返回。第二次暴露目标 select 隐式标签包含选项文字，补明确 `aria-label="移入页面"`；[原失败 JSON](../../tests/manual/ui-studio/m03/browser-failure-02-target-label.json)与截图保留。修复后完整旅程通过，随后仅针对视觉检查发现的手机行头漂移做固定行头修正与窄范围 render-check，没有再跑完整旧套件。

截图已实际查看：[桌面](../../tests/manual/ui-studio/m03/grouping-1440.png)、[平板](../../tests/manual/ui-studio/m03/grouping-768.png)、[手机](../../tests/manual/ui-studio/m03/grouping-375.png)、[手机横滚](../../tests/manual/ui-studio/m03/grouping-mobile-matrix.png)。没有新增自动像素基线；未额外运行完整旧套件、远程 CI 或跨浏览器验证。

## 交接与保留

按协调者最新指令，只收口本次 M03 并 idle，不启动任何后继模块；下一项工作由协调者交实际 ZCode。M03 的确认事件和上述备选元数据约束是下一执行者的直接输入。

没有 push、PR、merge 或清理其他工作区/会话。先前成功构建的 `showcase/app/storybook-static-m03/` 作为未跟踪生成目录保留、不纳入源码提交；最终构建另在本机 TEMP 中，6012/6013 服务保留供协调者验收。
