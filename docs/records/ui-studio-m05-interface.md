# M05 核心接口｜前端消费

在工作稿上编辑：复用 `document/working-doc.createWorkingDoc(project,candidateId|null)`，为其 workingDoc 调用 `createHistory`。候选和 sourceCart 快照不更新。本接口实现位于 `showcase/app/src/features/studio/`，唯一命令定义见 [contracts](../superpowers/plans/2026-11-01-ui-studio/contracts.md)。

## 一次拖拽，一步撤销

```ts
import { createHistory, execute, executeBatch, undo, redo } from '../../features/studio/document/commands';
const history = createHistory(project.workingDoc!);
// pointermove 仅更新会话预览；pointerup 才提交，取消则丢弃中间状态。
const next = executeBatch(history, [
  { type: 'move', nodeId, parentId: targetContainerId, index: 0 },
  { type: 'set-style', nodeId, device: 'mobile', patch: {
    position: 'free', x: 16, y: 24, widthMode: 'fixed', width: 240,
    heightMode: 'fixed', height: 80,
  } },
]);
const edited = { ...project, workingDoc: next.present };
// undo(next) 精确恢复拖拽前；redo(undo(next)) 恢复完成态。
```

`applyEdit(doc,command)`、`execute(history,command)` 旧入口不变。`applyEdits(doc,commands)` 与 `executeBatch(history,commands)` 原子提交，revision +1；失败抛 Error.message，不替换当前历史。空数组不产生历史；history 上限100步，执行新命令清除 redo。跨页历史不重建，切换设备/缩放/选中/预览不入历史。只有 `present` 写回 workingDoc，history 不序列化。

## 命令与重置

- 原有 set-props、set-style、insert、move、duplicate、remove 均可复用。set-props 是合并；表单入口先用 `getDefinition(componentId).validateProps({...node.props,...patch})` 校验一次。`gallery/catalog.CATALOG[].fields` 已有字段标签/类型/options/min/max，可消费，不新增另一份字段表。
- 桌面默认写 `device:'base'`；tablet/mobile 写对应覆盖。旧 desktop 覆盖可能遮住 base（例如阅读宽），要显式编辑该覆盖或 reset-style，不能静默清掉它。resolveStyle 仅 base + 当前设备，无跨设备继承。
- `reset-style` 的 keys 为可选字段列表；省略时删除该 scope 全部字段。空设备覆盖移除。有效 fixed/free 尺寸若缺失则拒绝，可在一个 set-style 中同时改 mode 或在 batch 中按有效顺序操作。
- `reset-node-style` 清空 base/全部 overrides，回到 renderer/preset 默认；free 容器仅保留必需 base width/height，不替换画布尺寸。props、children、来源不动。这会同时清除设备微调，UI 应标成“恢复节点默认样式（全部设备）”。
- `set-layout`：nodeId、mode（row/column/grid/free）、可选 columns/style；保留子树与设备样式，替换模式 props。grid 默认2列，允许1～4；其他模式 props={}。旧 row 主辅参数清除。进入 free 要提供或已有正 width/height，例如 `style:{width:960,height:600}`。布局模式是结构，作用全部设备；孩子自由坐标保留，flow 容器忽略它们。
- `insert-container`：pageId/parentId/index/mode/columns?/style?；创建内部空容器，返回文档中父 children[index] 为新 ID。free 尺寸要求同上。
- `set-preset`：只更改 workingDoc.presetId，所有内容/结构/数值样式/来源不变，可撤销。项目生成用 project.presetId 独立；候选仍按已有 groupingInput 判断过期，原稿不修改。
- move 可跨容器跨页，目标由 parentId 确定；同父 index 是移除后索引。duplicate 复制完整子树并生成新 ID，仍引用原来源；可 batch duplicate + move 调整复制品位置。remove 删除子树不删除来源快照。页面根不可 move/remove/duplicate。
- 层级不新增 zIndex：父 children 后项绘制在上层；升降层用 move。结构层级各设备共享，尺寸/位置才有设备覆盖。

## 自由区域的实际预览

`editor/free-layout.ts` 导出 `projectFreeLayout(bounds,rects)`、FreeRect、FreeLayoutIssue。bounds 是当前设备父容器内容区域实际宽高，rects 是同一父容器下的自由节点（已 resolveStyle，缺失大小由 DOM 测量）；坐标均为父内容区 CSS px，先去掉画布 zoom，不传浏览器坐标。

返回 rects 保留原始 resolved 坐标和尺寸，不自动 clamp；原位置越界给 clipped/nodeIds，原始几何相交给 overlap/nodeIds，刚好接触不算重叠。比容器大的节点保留真实尺寸和警告；不是自动响应式成功。前端渲染原始几何并把提示连接到选中节点，仅在用户明确操作时用单设备 set-style 或 reset-style 修正。按 children 顺序绘制并保持定位父上下文，避免嵌套节点覆盖到其他容器。

## 前端接线与验收责任

- DOM 事件/React/面板/页面树/实际拖拽缩放、真实 375/768/1440 预览由 ZCode 实施。编辑点击只选中；preview 业务交互不发命令，退出重挂载运行态回初始 props。
- 快捷键先判断 mode、焦点和组合输入：preview 禁止编辑快捷键；input/textarea/select/contenteditable（包括其子元素）或 IME composing 中，不截获 Delete/Backspace、Ctrl/Cmd+Z/Y。只有编辑画布有焦点且有选中节点时 Delete 删除；Ctrl/Cmd+Z 撤销，Shift+Z/Y 重做。Esc 退出 preview 并恢复原选中节点焦点，不入历史。原生编辑菜单、面板表单仍归浏览器/控件。
- 用键盘移动上下/移入目标容器或页面时发同样 move；不要另造 DOM-only 排序。比例 row 被结构编辑后若不再是两孩子，前端按普通 row 退回显示，或先 set-layout row 清除主辅参数。
- 项目仍是 schema1.0，无存储模型字段扩展。JSON 经 parseProject 往返只证明数据恢复；M07 才负责本地保存、真浏览器关闭重开及导入新 ID，协调者负责完整旅程验收。M04 前端待修项不是本接口依赖，M04 整体尚未验收。

接口就绪与最终 focused 验证状态由 [核心报告](ui-studio-v1-review.md) 及 Dispatch 通知记录。
