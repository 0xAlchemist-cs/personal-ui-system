# M05–M07 核心接线：编辑、保存恢复、冻结导出

已确认分组的项目可以直接走通「选择候选 → 一次 batch 编辑 → 保存完整项目与导航 sidecar → 关闭浏览器再恢复 → 同一冻结事务生成提示词与 ZIP」。本轮未发现需要修改的核心合同或产品实现；前端可继续消费现有接口。

基线：`codex/ui-studio-m00-core@1cfe1022fc99ae0ff7c7ee1001a1485a0f7125f8`，2026-11-02，任务 `task_4ac6ebe71b58` / Dispatch `ctx_0b5fa93b54e0`。唯一接口仍见 [contracts](../superpowers/plans/2026-11-01-ui-studio/contracts.md)；分模块说明：[M05](ui-studio-m05-interface.md)、[M06](ui-studio-m06-interface.md)、[M07](ui-studio-m07-interface.md)。历史报告里的前端暂停、M04 未验收描述是当时状态；本轮输入已确认 M04 整体验收，ZCode 正恢复 M05，后继 UI 仍未完成。

## 前端：提交完整工作稿，而不是节点碎片

下面片段放在 `src/features/studio/` 的消费模块中，沿用当前 UI 的状态更新方法，不新增 session 框架。打开项目后恢复 `metadata.alternatives`；若 `requiresReconfirmation` 为 true，先呈现原因并要求重新确认，不能只检查 `project.planConfirmed`。每个打开项目保留一个 saver，切换前 await flush，成功后再 dispose。

```ts
import type { EditCommand } from './document/types';
import { createWorkingDoc } from './document/working-doc';
import { createHistory, executeBatch, undo } from './document/commands';
import { openProject } from './storage/projects';
import { createProjectSaver } from './storage/autosave';

const session = await openProject(projectId);
if (!session) throw new Error('项目不存在');
if (session.requiresReconfirmation) throw new Error(session.confirmationIssue ?? '请重新确认分组');
let project = session.project;
const saver = createProjectSaver(onSaveState);
// 恢复已有稿时保留它；只有用户明确选择候选时才创建新的工作稿。
if (selectedCandidateId !== undefined) project = createWorkingDoc(project, selectedCandidateId);
let history = createHistory(project.workingDoc!);
saver.schedule(project, session.metadata ?? undefined);

// pointerup 或表单确认后才调用；表单 props 先在入口 validateProps 一次。
function commit(commands: readonly EditCommand[]) {
  const next = executeBatch(history, commands); // 抛错则不替换当前状态
  history = next;
  project = { ...project, workingDoc: next.present };
  saver.schedule(project); // 保留库内 sidecar；不把 history/选中态写入项目
  // 同步到当前 UI state
}
function undoDesign() {
  history = undo(history);
  project = { ...project, workingDoc: history.present };
  saver.schedule(project); // revision 可以降低，仍是更新的用户意图
  // 同步到当前 UI state
}

// 新分组确认后应同时提交确认事件的 project 和 metadata，不能只存 alternatives。
// saver.schedule(event.project, {
//   alternatives: event.alternatives, confirmedInputKey: event.inputKey,
// });
// 关闭/切换前：await saver.flush(); saver.dispose(); 失败时保留内存稿并给重试/JSON备份。
```

`saveProject`/saver 按调用顺序写入，**revision 是设计历史版本，不是写入时间戳**。不要用最大 revision 过滤 undo，也不要在每次渲染重建 history/saver。加载 sidecar 不用它改写候选；重新生成时才把已恢复的 alternatives 传给 `generateCandidates`。同一 batch 可包含文字、颜色、容器切换、自由几何、手机覆盖与 move 层级；后项 children 在上层，同父 move 的 index 是移除自身后的索引。嵌套节点移到根时，目标孩子数量会改变，索引须按实际目标树计算。

## 导出：提示词和截图只读同一快照

```ts
import { prepareExport } from './export/snapshot';
import { promptFromSnapshot } from './export/build-prompt';
import { packageExport } from './export/bundle';
import type { Capture, CaptureResult } from './export/snapshot';

// project 是当前内存提交稿（写库失败也能导出），capture 由前端提供真实实现。
async function exportCurrent(capture: Capture, showText: (text: string) => void) {
  const snapshot = prepareExport(project, 'all', ['desktop', 'tablet', 'mobile']);
  const text = promptFromSnapshot(snapshot);
  showText(text); // 在 capture 之前显示，失败也保留复制内容
  const captures: CaptureResult[] = [];
  for (const request of snapshot.requests) captures.push(await capture(request));
  const zip = packageExport(snapshot, captures);
  return { text, zip, filename: snapshot.filename };
}
```

捕获失败时保留已显示的 text，ZIP 不标成功；capture 只能渲染 request.doc/page，不回读变化中的 UI state。`all` 用工作稿替换 sourceVariantId 对应的一项，其他两项仍是候选原稿；`final` 只导出工作稿。包内 project.json 始终保留全部项目及未选候选，manifest.documents 才是有截图的实际版本集合。JSON 备份不含 sidecar，不能用导出的文件替代本地导航确认元数据。

## 这条组合路径实际验证了什么

可重跑入口：[browser-check.mjs](../../tests/manual/ui-studio/core-wiring/browser-check.mjs)。复用 M07 独立 Vite/Chrome harness 方法，临时随机 origin、新建专用 profile，无产品 React 改动，也不访问用户真实库。最终 [browser-results.json](../../tests/manual/ui-studio/core-wiring/browser-results.json) 为 exit 0、4组组合断言通过：

1. 从真实 registry 的 marketing 材料加 SidebarNavigation 备选，confirmPlan → generateCandidates → acceptCandidateBatch → createWorkingDoc，确实三候选；备选保留于 sourceCart、不渲染成主导航。一次 batch 改 Hero 标题、base 色、自由坐标尺寸、mobile 色/坐标/宽、树层级，只增加一次 revision/history，原候选、来源和生成历史不变。
2. 用真实 saver/IndexedDB 保存，loadProjectSession 与完整编辑稿、有效 sidecar 逐项相等；连续 flush 编辑稿与 undo 稿，较低 revision 最终落盘，单参保存仍保留 sidecar；redo 后保存完成。
3. 关闭 persistent context/浏览器进程，在同专用 profile/origin 重新启动 Chrome；openProject 返回完整编辑稿及有效 alternatives，requiresReconfirmation=false。
4. 从恢复稿分别冻结 final/all；随后再编辑内存稿，两个快照与库记录均不受影响。解 ZIP 对比完整 project、实际文档集合、每节点 props/children/style/overrides/sourceCartId/来源变体、提示词 JSON 与设备解析、manifest 图像身份及宽度。all 只替换选中项，未选候选保持原值。

ZIP 使用现有 **fixtureCaptures 显式测试适配器**，生成透明像素条，1440/768/375×1；验证的是冻结、集合与打包，并非真实页面 PNG。前端真实 capture、实际拖拽/属性面板/响应式、产品保存状态/关闭提示及产品完整旅程仍由 ZCode 与协调者验收；本结果不将 M06 整体记为通过。

## 文件、检查与复用证据

证据均位于 [core-wiring](../../tests/manual/ui-studio/core-wiring/README.md)：edited-session.json、final/all-fixture.zip、final/all-manifest.json 和执行记录。环境 Windows，Node v22.23.4，Chrome 156.0.8078.74，zh-CN / Asia/Shanghai，harness viewport 1000×700；它不渲染产品页面，字体不参与断言。PNG 尺寸仅为 fixture 捕获请求值。

本轮只新增接线文档和组合 harness/证据，无核心 API、schema1.0、六旧命令或存储入口变化。复用 M05 22项、M06 22项、M07 18项既有证据，未重跑这些成熟 suite，也未做 Build/hash/旧数据导入全套。新增 mjs 执行 Node 语法检查与 targeted oxlint；没有 TS 实现变更，不重复全应用 typecheck。初次 harness 的 Playwright CJS import 解包错误和第二次嵌套移入根后的测试索引计算错误分别保留 attempt-1/2，修正 harness 后保持末项必须为 Hero 的原断言。
