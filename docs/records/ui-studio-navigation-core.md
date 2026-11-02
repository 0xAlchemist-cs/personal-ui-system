# 导航核心：先保存当前稿，再接收目标会话

未来导航消费者可直接使用 `navigation/routes.ts` 与 `navigation/switch-project.ts`。两者不接 React、hash 监听或全局状态；唯一合同见 [M08 核心准备](../superpowers/plans/2026-11-01-ui-studio/contracts.md#m08-独立导航核心准备)。

基线 `b34485e90b0a0acb414f4a4e3e2ee2b3e233f14f`，分支 `codex/ui-studio-m00-core`，2026-11-02；Task `task_57732f99c668` / Dispatch `ctx_917874d1ba23`。本轮仅完成可独立消费的核心准备；M05 前端仍在实施，M00～M07 整体前置未标为满足，M08 全应用集成、默认首页与完整旅程尚未开始。`App.tsx` 仍返回原 MembersPage。

## 解析地址不等于打开项目

```ts
import { parseStudioHash, formatStudioHash } from './navigation/routes';

const parsed = parseStudioHash('#/project/旧项目%2F甲/edit');
if (parsed.status === 'ready') {
  console.log(parsed.route); // {page:'edit', projectId:'旧项目/甲'}
  console.log(formatStudioHash(parsed.route)); // 规范化 URI 编码路径
} else {
  console.log(parsed.problem.message);
  console.log(formatStudioHash(parsed.problem.recovery)); // #/gallery，由用户选择恢复
}
```

`StudioRoute` 的 page 为 gallery/projects/favorites/members 或携带 projectId 的 cart/compare/edit。收藏唯一形式 `#/favorites`；旧成员入口 `#/examples/members`。空 hash 或 `#` 得到 gallery 解析结果，不改变浏览器或现有默认页。格式化只放界面路径与编码 ID；解析只解码一次，旧非 UUID、中文、斜杠、空格、百分号、问号和井号均可通过编码往返。坏 ID 编码返回 invalid-encoding，未知路径（包括查询串、额外段、空 ID）返回 unknown-path；两者均有可展示消息及 gallery 恢复目标。格式化空 ID 或不可 URI 编码的字符串抛出可展示错误，不截断或替换项目 ID。

## 切换成功后才替换 UI 状态

先将当前完整提交稿传给既有 `saver.schedule(project, metadata?)`。表单/拖拽预览先完成或取消，再请求导航；不把 pointermove 当提交。下面是未来消费模块的接线片段，`currentSession/currentRoute/saver` 是该模块已有状态，`onSaveState` 是其保存状态呈现回调：

```ts
import { switchProject } from './navigation/switch-project';
import type { ProjectRoute } from './navigation/routes';
import { formatStudioHash } from './navigation/routes';
import { createProjectSaver } from './storage/autosave';
import { serializeProject } from './storage/projects';

async function requestDifferentProject(target: ProjectRoute) {
  const result = await switchProject(target, saver);
  if (result.status === 'failed') {
    // 呈现 result.message；当前项目、history 和已提交路径都不替换。
    // flush 失败：用户重试时先 await saver.retry()，成功后再调用本函数。
    // load 失败或项目不存在：可直接重试本函数或选择其他项目。
    return result;
  }
  currentSession = result.session;
  currentRoute = result.route;
  saver = createProjectSaver(onSaveState);
  // 仅在这里提交 UI 所选项目和地址；hashchange 的失败恢复由 UI 接线。
  location.hash = formatStudioHash(currentRoute);
  return result;
}

// 写库失败仍可用当前内存稿备份；不依赖目标项目加载成功。
const backupJson = serializeProject(currentSession.project);
```

`switchProject(target,currentSaver,load=openProject)` 返回 ready(session,route) 或 failed(phase,message)。函数只 flush 已调度稿、加载 session、处理重确认路由、在成功后 dispose 原 saver；无保存器时用于首次打开。load 为测试显式注入边界，生产默认复用 M07 openProject（包括其 lastOpenProject 行为），不额外造存储服务。

目标 `requiresReconfirmation=true` 时 ready 仍传递完整目标 session，但 route.page 改为 cart；UI 展示 confirmationIssue 并要求分组确认，不以 planConfirmed 单独放行 compare/edit。恢复 metadata.alternatives，不创建候选或工作稿。保留已有 workingDoc、sourceVariantId（允许当前候选已无该 ID）及 generationHistory。新项目的 history 仅在消费者接收成功的 session 后按已有 workingDoc 创建一次；同项目页面/设备切换不调用本函数、不重载 session、不重建 history。

失败时原 saver 未 dispose、内存稿与原 history 仍归调用者；写库可能已成功而目标加载失败，这时依然停留原项目。UI 在导航请求进行中禁用重复点击；浏览器前进/后退若先改变地址，UI 负责失败时恢复已提交路径。本函数不提供并发框架或持久化 session。

## 验证证据

新增 [navigation.test.ts](../../showcase/app/src/features/studio/navigation/navigation.test.ts) 共 **22 项通过**：全部路径的格式化/解析、URI 编码和旧 ID、旧成员路径、无 hash、坏路径/坏编码，以及真实命令/history/saver 消费的失败保留与成功会话传递。

消费测试以真实 executeBatch 修改工作稿并 schedule 到真实 createProjectSaver；只注入存储写入/加载边界。先模拟 flush 失败并核对未 load、原项目/hash/history 和 JSON 备份；通过 saver.retry 提交成功后模拟读取失败及项目不存在，核对原 saver 未 dispose；最后加载 parseProjectRecord 解析的目标，核对完整未改动的 workingDoc、缺失候选来源 ID、重确认提示及 cart 路由。另验证真实边界解析后的有效 metadata 与已确认路由按原引用传递。此测试验证的是导航次序与调用者提交条件，真实 IDB/关闭重开证据复用 [M07](ui-studio-m07-core.md) 和 [核心接线报告](ui-studio-core-wiring.md)。

原始命令日志位于 [navigation-core](../../tests/manual/ui-studio/navigation-core/README.md)。focused Vitest 22 项通过；首次 typecheck 发现测试 saved 变量推断过窄（非空 workingDoc），改为已有 StudioProject 类型后复测 exit 0，断言及实现均未改变。新增目录 targeted lint exit 0；最初无输出未生成日志，改用明确的 oxlint.cmd 复核并记录。未重跑 M05～M07 套件、build、浏览器或旧成员入口测试。无 UI 实现变动，渲染/截图与浏览器环境不适用；Node v22.23.4 / Windows / zh-CN / Asia/Shanghai。`.mimosa/` 与 `showcase/app/storybook-static-m03/` 保留原状态。

后续由协调者决定何时交给 ZCode 接 hash 事件、全局导航、项目/收藏 UI 及默认首页；完整旅程和 M08 验收仍按原规格推进。
