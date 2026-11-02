# M04 核心交付｜三结构生成、去重与工作稿

## 结果和消费入口

核心实现提交：`8f8ebc7c661087c7b082f15f4fcb8a1cf5ce77c1`；前置为已验收的 M03 `471ff468e68705d6c589e33d2e624d0aa69218f9`。早期接口检查点为 `d8066ff`，已通过本 Dispatch 通知协调者安排独立 ZCode 前端消费者；后续实现检查点也已发出。

- [前端消费接口](ui-studio-m04-interface.md)：导出路径、会话备选、错误、历史追加、容器比例/设备语义、Fixture 与工作稿。
- [唯一契约](../superpowers/plans/2026-11-01-ui-studio/contracts.md)：同步可选第三参、row 元数据与 M04 最小工作稿交接。
- [实际核心证据](../../tests/manual/ui-studio/m04-core/README.md)：最终命令输出、退出码及原失败记录。

纯函数生成最多三套候选。Fixture A 官网与 B 后台各返回三套不同签名，逐对至少两个适用决策不同；C 单 Button 返回一套。只有一个可变决策的 Hero 返回两套真实不同结构，不为凑三套重复页面。组合池上限为256，耗尽返回空数组并明确提示，接受空批次不清除旧候选和工作稿。

## 实现范围

| 文件 | 可消费能力 |
| --- | --- |
| `layouts/generate.ts` | 入口确认/备选校验、稳定 seed 洗牌、结构去重与历史过滤、三套差异选择、接受批次与数量提示 |
| `layouts/rules.ts` | 显式取值顺序、最多256组合、角色/页面适用性、全页面文档树装配 |
| `layouts/signature.ts` | 忽略实例身份/颜色/文案，保留嵌套、顺序、白名单布局属性、间距/尺寸/设备覆盖 |
| `layouts/fixtures.ts`、`generate.test.ts` | A/B/C/D 固定材料及16项 focused 行为断言 |
| `cart/transitions.ts` | 共用 groupingInput：递归排序对象键与集合，保留页面/业务数组顺序；备选语义进入输入标识 |
| `document/working-doc.ts` | 选中候选深拷贝与自由拼装空根两入口，保留来源/候选/购物车语义 |
| `gallery/catalog.ts`、`registry.tsx` | 仅经协调者批准的 Hero composition 与 row 元数据/边界校验扩展，无 React renderer 修改 |

复用现有 StudioProject/DesignDoc、注册表 layoutFields、PagePlan、确认事件与来源快照；没有新增依赖、项目字段或 schema 版本。候选 ID 使用稳定输入身份、seed 与枚举序号，避免换输入或同 seed 换批时把旧工作稿起点错误指向新结构。生成器不写存储，接受显示才追加历史。

每页只放一个启用主导航。真实 alternatives 中未启用的导航仍在全量 sourceCart，explanation 明确说明；缺少这份会话元数据且仍有冲突时要求重新确认。共享页头按确认归属生成不同节点实例，仍引用同一来源快照。全部启用条目保留、页面集合不变，非白名单 props 不改，没有自动添加业务数据。

后台将真实 SearchFilters 作为可选工具侧栏；DataTable 与 PaginationBar 始终相邻，概览可在结果组前/后。混合页面的 Hero 等其他区块置于结果组外，不插进筛选—结果—分页之间。只有实际辅助内容或筛选工具存在时才生成主辅分栏。

## 已确认的最小契约衔接

协调者通过本 Dispatch 两次 ask 明确批准：

1. Hero 保留旧 `stack` / `split`，分别对应 stacked / text-media；只新增 `media-text`，默认及旧变体不变。
2. `layout.row` 的 props 可成对提供 `mainRatio:2|3`、`mainIndex:0|1`；旧 `{}` 仍合法。生成器保证两子区、mainIndex 指主内容；值进入 layoutFields 与签名。桌面扣除 gap 后按2:1或3:1分配，平板/手机单列主区优先；不重新解释 px width，也不以固定像素近似声称持续比例。

普通 row 在平板/手机堆叠；侧导航容器 desktop 固定240px，其他设备覆盖 fill。article 的720/960px只写 desktop 覆盖。实际树渲染、比例、导航折叠与设备效果由 ZCode 消费协议实现，本核心提交不提供视觉通过结论。

## 实际检查

日期：2026-11-02；Windows PowerShell，Node `22.23.4`、npm `11.16.0`。真实锁文件固定 React `19.3.1`、Ant Design `6.6.7`、TypeScript `6.0.3`、Vitest `5.0.5`；未修改依赖或全局设置。纯逻辑测试使用 Node 环境，无浏览器、字体或 viewport 检查。

以下命令在 `showcase/app` 执行，证据对应实现提交中的代码；其后只补文档/日志：

| 命令 | 退出码与结果 |
| --- | --- |
| `node node_modules/vitest/vitest.mjs run src/features/studio/layouts/generate.test.ts` | 0；1文件 / 16用例通过，实际输出断言 |
| `npm run typecheck` | 0 |
| `npm run lint` | 0；使用现有应用入口，无警告 |
| `git diff --check`（仓库根） | 0 |

Focused 断言覆盖：A/B三套及逐对差异；固定 seed 重现和输入不变；C不足/耗尽；全页面、共享来源及非布局 props；确实达到256预算；阅读宽与比例元数据可解析；筛选邻接（含混合Hero页面）；单独筛选/概览不丢失；单决策真实数量；稳定归一化与语义变化；入口错误；M03真实备选与缺失元数据；跨批历史不重复/最终耗尽/旧稿保留；候选身份；签名忽略ID颜色但感知布局；深拷贝与空白稿；旧row/Hero兼容。生成候选与工作稿经已有 parseProject 往返断言，不重跑旧模块测试。

首次类型检查发现签名过滤元组推导错误，改成显式只读元组；首次 focused 为14通过/1失败，测试添加颜色时误覆盖了原 tablet.widthMode，恢复合并语义后通过；随后 lint 的两处测试未用变量已直接改成明确页面投影。原错误与修正详见证据目录，不将旧失败统计为通过。

未运行 M01～M03 整套、封面、应用/Storybook 构建或浏览器；这些不构成本次纯核心任务的检查，前端真实渲染由独立 ZCode 负责。无新像素基线或远程 CI 声明。

## 后续责任与停止点

ZCode 在独立前端 Worktree 实现比较页、Stories、递归 renderer、Hero 第三构图、工作台确认事件接入和前端测试；请直接消费上述实现提交与接口，不需生产者再次确认。协调者负责集成与三设备验收，核心未将 M04 整模块标为通过。

保留本会话 Worktree、未跟踪 `.mimosa/` 和 `storybook-static-m03/`；没有 push、PR、merge、cherry-pick、rebase 或清理。未进入 M05；M07 的会话备选持久化仍留在其模块。本次核心任务到本地提交与接口/证据交接结束。
