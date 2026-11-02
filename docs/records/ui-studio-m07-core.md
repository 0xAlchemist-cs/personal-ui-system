# M07 存储核心交付

## 范围与接线

基线 `595f10d58ee0f552963c802cb8dc615a88d741f6`，分支 `codex/ui-studio-m00-core`。本轮只实现 M07 存储核心；接口 checkpoint 已通过 Orca status 交协调者，见 [消费接口](ui-studio-m07-interface.md)。M01 parseProject/项目命令、M03 groupingInput/确认规则及现有注册表继续复用；无新增依赖或 schema 版本变更。

新增 `storage/database.ts`、`projects.ts`、`preferences.ts`、`autosave.ts`：
- IndexedDB personal-ui-studio-v1/version1，projects 按 id 保存完整项目，preferences 独立存收藏和 lastOpenProject。
- 同项目顺序保存，在调用时复制快照；保存完成以 transaction complete 为准。新建/改名/复制/删除/打开为数据操作。
- 800ms 完整提交停顿调度，回调区分 pending/saving/saved时间/error；新提交清除旧成功状态，旧写不会标记新稿已保存，失败保留内存与 JSON，并可 retry。
- 外部项目仅 parseProject 一次；文件先解析/摘要，确认后 add 新 id。复制与导入保持内部身份、工作稿来源、候选及来源快照，不覆盖已有 id。
- 收藏按 componentId+variantId 原子去重，取消不改购物车，失效目录收藏仍可删除。

## 已批准的恢复合同

唯一 contracts 已最小同步 sidecar。记录附可选 storageMetadata，不修改 StudioProject schema1.0；loadProject 原返回及 saveProject 单参条件不变，单参保存保留已有 sidecar。新 UI 用 loadProjectSession/openProject，读取元数据、requiresReconfirmation 与具体原因。

sidecar 在外部边界检查形状、导航归属和 groupingInput；有效时恢复备选，损坏/过期时不启用旧备选并要求重确认。旧无 sidecar 的普通已确认且无冲突项目仍可用；旧双导航冲突须重确认。复制保留有效 sidecar，文件保持纯 schema1.0；含冲突的文件导入不会把两个导航当作同时启用。

## 验证证据

环境：Windows，Node v22.23.4，npm 11.16.0；应用现有依赖 TypeScript6.0.3/Vitest5.0.5/Playwright1.62.1/Vite8.3.5/Ant Design6.6.7。未安装或更新依赖。

| 检查 | 实际命令 | 结果 |
| --- | --- | --- |
| focused | `npm.cmd --prefix showcase/app run test -- src/features/studio/storage/projects.test.ts` | 退出0，18项通过 |
| 类型 | `npm.cmd --prefix showcase/app run typecheck` | 退出0 |
| 模块 lint | 在 showcase/app 执行 `.\node_modules\.bin\oxlint.cmd --deny-warnings src/features/studio/storage` | 退出0 |
| 真实 IndexedDB | `node showcase/app/src/features/studio/storage/browser-check.mjs` | 退出0，6组断言通过 |

focused 覆盖旧普通确认/旧双导航、有效 sidecar、无效引用/形状/过期、导入摘要/坏 JSON/版本/未知组件、800ms与重置计时、调用时快照、旧完成不标新稿成功、失败取消成功时间并保留 JSON/重试、同 id 顺序及失败后继续。

浏览器6组通过：完整项目逐项相等/有序保存/单参保留sidecar；新建改名复制删除打开/导入确认前无写/新id与强制id碰撞均不覆盖；坏JSON/未知组件保持原数据与收藏独立；旧双导航/有效sidecar/复制/导入/过期恢复；真实IDB事务abort后未保存状态/内存JSON/重试；关闭persistent context及浏览器进程后，用同专用profile和origin重开逐项读取全部session、侧车、确认状态与preferences一致。

独立 browser harness 只使用新建的专用临时 profile、独立 origin 和测试项目；不访问或清除用户真实设计、其他 profile 或其他工作树。测试不渲染产品 UI，不捕获截图；真实 Chrome 版本、origin/profile、执行时间与逐组断言见 [browser-results.json](../../tests/manual/ui-studio/m07-core/browser-results.json)。浏览器环境 zh-CN、Asia/Shanghai、1000×700；字体不参与存储断言。

首轮 harness 出现 Vite 动态预构建重载导致 context 丢失；随后定位到中间件在 fallback 后导致路由未命中，调整为 configureServer 前置专用路由并断言标题。固定预构建依赖时补入 registry 已有的 dayjs，避免 CJS 直接加载；原始失败见同目录 browser-attempt-1～5.json。修复仅涉及测试 harness，未变更或启动产品交互接线。

## 待 ZCode 恢复验收

M07 整体尚未验收。项目库、收藏按钮、保存状态条、导入/删除确认、关闭提示、M03 会话元数据接线和失败时复制提示词/下载 JSON 的真实界面均由 ZCode 实施；用户暂停期间未向它发模型请求，也未修改 React/UI。人工关闭重开完整产品旅程在 UI 恢复后由协调者验收；独立 harness 的浏览器进程关闭重开证据与该产品旅程分别记录。

没有运行 Build、旧 M01～M06整套、封面生成、截图或像素回归；本任务无产品 UI，不把这些检查记为通过。保留 .mimosa、storybook-static-m03、现有会话与 worktree；不进入 M08，不执行远程 Git 操作。
