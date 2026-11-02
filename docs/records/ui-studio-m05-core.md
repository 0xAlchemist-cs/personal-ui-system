# M05 核心交付｜真实命令、设备重置与原子历史

## 结果与消费入口

任务 `task_cc98a51d55aa` / Dispatch `ctx_0e04f8cf6fdc`，2026-11-02。起点为 `codex/ui-studio-m00-core@d9b8d58`，接口检查点为 `7735127e68e648e1ee35fe0b24d100e466d5ab96`，已通过本 Dispatch 提前交付协调者。最终交付提交由 worker_done 给出，亦可用 `git log -1 --format=%H -- docs/records/ui-studio-m05-core.md` 定位。

[前端接口说明](ui-studio-m05-interface.md) 可以直接消费；[唯一契约](../superpowers/plans/2026-11-01-ui-studio/contracts.md) 同步新增命令和历史语义。核心完成，M05 前端及整体旅程仍待实施/验收；M04 整体也尚未通过。协调者最新消息说明 ZCode 因额度不足暂停，前端不转交本核心任务。

## 复用与新增

复用原六种 EditCommand、applyEdit/execute、100步 history、undo/redo、resolveStyle、parseProject 和 M04 createWorkingDoc；没有重写候选/空白工作稿创建。旧两参命令入口无新增注册表前置条件，项目仍为 schemaVersion 1.0，无新增存储字段。

| 文件 | 实际能力 |
| --- | --- |
| `document/types.ts` | LayoutMode；新增 reset-style、reset-node-style、set-layout、insert-container、set-preset |
| `document/commands.ts` | 字段删除/设备重置、全部设备节点默认样式、四种容器模式、内部容器插入、工作稿风格切换、applyEdits/executeBatch 原子历史 |
| `editor/free-layout.ts` | 父内容区 CSS px 原始几何的越界/重叠诊断，返回节点 ID，原样复制 rects |
| `document/m05-commands.test.ts` | 12项 focused 核心语义测试，使用真实 COMPONENTS、分组及候选路径 |
| `editor/free-layout.test.ts` | 3项原始坐标、越界、相交、边缘相接和超大节点诊断测试 |

全部编辑只返回新文档/历史，调用者把 present 写回 workingDoc；候选、项目生成风格、来源快照不跟着修改。跨页移动、复制删除与层级直接使用既有树协议：move 指向目标容器，children 后项绘制在上层；不新增 zIndex。结构对所有设备生效，单设备几何写 overrides。交互中的鼠标位置留在会话，完成时才执行一次命令或 batch。

reset-style 删除指定 scope/字段，空设备覆盖移除，fixed/free 必需尺寸不允许删成无效数据。reset-node-style 恢复 renderer/preset 默认并清空全部设备覆盖；free 容器仅保留必需 base width/height。模式切换保留子树及数值样式，清除旧模式 props，grid 默认2列；free 必须显式提供或已有正尺寸。没有默默更改旧 schema 或公共 Token/default props。

表单边界用已有 registry.validateProps 校验合并后的 props 一次，再传类型化 set-props；命令内部不重复完整 parseProject。现有 CATALOG.fields 已提供组件专属字段标签、类型和范围，无需改变注册表或前端面板。

## 审阅决定：预览必须保留保存的几何

接口检查点最初将自由节点显示坐标 clamp 到容器内。协调者在消息 `msg_2f92637dd527` 指出这会让预览与文档不同，并改变有意构图；已改为保持原始 resolved rects，只诊断原始越界与重叠。唯一契约原来的“设备切换后先约束”也按该决定改为原始几何诊断，前端只在用户明确操作时发送设备编辑命令修正。focused 用例明确断言越界节点不会被隐式移入后制造重叠。

## 实际检查与证据

Windows PowerShell，Node `v22.23.4`，npm `11.16.0`，Asia/Shanghai。已核对现有安装与锁文件：React/ReactDOM `19.3.1`、Ant Design `6.6.7`、TypeScript `6.0.3`、Vite `8.3.5`、Vitest `5.0.5`、oxlint `1.88.0`；无安装或锁文件修改。纯核心测试为 Node 环境，浏览器/字体/viewport 不适用。

以下从仓库根执行，原始输出和退出码在 [m05-core 证据目录](../../tests/manual/ui-studio/m05-core/README.md)：

| 命令 | 实际结果 |
| --- | --- |
| `npm.cmd run test --prefix showcase/app -- src/features/studio/document/m05-commands.test.ts src/features/studio/document/commands.test.ts src/features/studio/editor/free-layout.test.ts` | exit 0；3文件 / 22项通过（15项 M05 + 原命令7项必要回归） |
| `npm.cmd run typecheck --prefix showcase/app` | exit 0 |
| `npm.cmd run lint --prefix showcase/app` | exit 0 |
| `git diff --check` | exit 0 |

断言覆盖实际值和完整 JSON：删除某个设备字段后恢复 base、其他设备不变；默认样式清除/必需 free 尺寸保留；四种布局切换和模式 props；内部容器身份及来源；非法目标/尺寸/列数/索引拒绝；三预设保留树与数值覆盖；跨页 move+resize 一步历史；层级顺序及完整子树复制移动删除；失败原子操作不提交；空 batch 不增历史；100步上限及 redo 分支；候选原稿/来源深比较不变；工作稿位置、组件参数、设备覆盖和树层级经 JSON.stringify/JSON.parse/parseProject 完整往返。

本轮没有失败检查。没有重跑全套 M01～M04、成员页、封面或 Storybook，也没有应用构建、浏览器或视觉回归声明；这些不是本次纯核心改动的检查。

## 前置依据与后续责任

已读取任务卡/需求/契约/验收、M01与M04核心报告及实际代码和直接测试。M00 决策原文在相邻保留目录 `ui-studio-m00-acceptance-20261101/REVIEW-FINAL.md`，后续核心验收为 `REVIEW-A4.md`；也只读核对了 `ui-studio-m00-ui/docs/records/2026-11-01-ui-studio-m00.md`。结论是只复用部分方法与受限按钮子集，不整体接入供应方编辑器；这些是历史依据，不是本次重跑的证据。本项目不依赖相邻目录运行。

ZCode 后续负责 DOM/React、面板/树/画布接线、真实拖拽缩放、preview运行态隔离、快捷键与焦点、诊断提示定位及三设备浏览器检查；协调者负责恢复分派与整体验收。快捷键输入框/IME/preview门禁在接口说明中明确。跨页结构层级不提供设备独立顺序；设备覆盖用于样式和几何。

JSON 往返已证明可保存的数据完整，但真浏览器关闭重开、实际本机保存及导入新项目 ID 仍归 M07。没有另造本地存储或声称完成该验收。没有进入 M06/M07/M08、修改前端文件或其他 Worktree；保留 `.mimosa/`、`showcase/app/storybook-static-m03/`、本分支和会话 Worktree。无 push/PR/merge/清理操作。
