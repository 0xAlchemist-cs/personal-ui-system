# M04 核心接口｜供前端消费

状态：接口已实现并完成核心 focused 验证（2026-11-02），实现提交 `8f8ebc7`；[完整证据与交接](ui-studio-v1-review.md)。范围仅 M04，项目仍为 schemaVersion 1.0。

## 从真实分组事件生成

```ts
import { generateCandidates, acceptCandidateBatch, candidateCountMessage } from '../../features/studio/layouts/generate';
import { groupingInput } from '../../features/studio/cart/transitions';
import { createWorkingDoc } from '../../features/studio/document/working-doc';

const batch = generateCandidates(event.project, seed, { alternatives: event.alternatives });
// 仅用户接受显示非空批次时提交；空批次返回原 project，保留旧候选和工作稿。
const next = acceptCandidateBatch(event.project, batch);
const notice = candidateCountMessage(batch);
// 用户选择当前可用候选时传其 id；用户选择自行拼装时传 null。
const select = (candidateId: string | null) => createWorkingDoc(next, candidateId);
```

- `generateCandidates(project, seed, options?: { alternatives?: Record<string,string[]> }): Candidate[]`：纯函数、最多三项；无冲突旧两参继续可用。
- 入口拒绝空车、未确认、待分配、主导航冲突与无效备选；错误为可展示的 `Error.message`。备选缺失但仍有导航冲突时明确要求重新确认。
- 备选是 M03 会话数据，按 pageId 指定不启用的导航 cartId；保留全部 sourceCart 快照，页面只渲染启用导航，explanation 说明未启用备选。M07 持久化本轮不实施。
- `groupingInput` 递归排序对象键，按 id 排序 cart，排序 assignments 与 alternatives 的集合成员；保留页面顺序与 props 内数组顺序。输入标识包含风格、props、页面/归属及备选语义；不要另写 JSON.stringify 判断过期。
- `acceptCandidateBatch(project,batch)`：非空时替换候选，按 inputKey 合并去重历史签名；不动 workingDoc/sourceVariantId。生成器自身不追加历史。
- `candidateCountMessage(batch)`：数量不足或耗尽的可展示原因；0 项不替换旧批次。先显示新批次再追加历史，不要在 render 时生成/提交。

## 文档树和设备布局

前端必须递归遍历 `page.rootNodeId`、`node.children`，普通叶子复用注册表业务 renderer。不能直接调用目前返回空 div 的容器 render 并丢弃 children。

- `layout.column` / `layout.row` 的旧 props 为 `{}`；`layout.grid` 为 `{columns:1..4}`。gap/padding/尺寸来自 resolveStyle(node,device)。所有容器 sourceCartId=null。
- **经协调者批准的最小扩展**：row 可选 `mainRatio:2|3`、`mainIndex:0|1`，两者同时出现，旧 `{}` 不变。主辅 row 恰好两个子区，桌面按该比例在扣除 gap 后分配可用宽度（2:1 或3:1），不是 px 近似。mainIndex 指主区在 children 的位置；平板/手机主区在前、单列。该字段同时进入注册表 layoutFields 和结构签名。
- 普通 row 为桌面横向、平板/手机纵向；grid 手机一列、平板最多两列；mainRatio row 平板/手机单列，主区在前。导航侧列桌面 240px，tablet/mobile 覆盖 fill，普通 row 也在这两个设备堆叠，不让导航占半幅；移动导航由叶子组件折叠/抽屉显示。所有子区 min-width:0，表格允许自身局部滚动。
- article 根容器 base widthMode=fill，desktop 覆盖 fixed width=720/960；按实际预览宽度计算并上限为可用空间，居中。设备覆盖不串联继承。容器树无坐标随机化。
- Hero 保留 `stack`/`split`，分别对应规格 stacked/text-media；新增 `media-text` 表达媒体在前。原默认、旧变体与文案/媒体内容保持。ZCode 实现第三值的真实顺序及窄屏堆叠，核心只扩元数据选项。

## 核心生成与签名

`layouts/rules.ts` 定义适用决策及最多256组合预算；只改变 layoutFields 白名单与外层容器。主导航只选 top/side；Hero 只在有Hero时变；FeatureGrid列数只改变该组件；article阅读宽仅 article；辅助角色或结果筛选工具才启用主辅分栏；有概览和结果时允许顺序变化，筛选/结果/分页保持相邻组合。

`layouts/signature.ts` 导出 `structuralSignature(doc)`：忽略 doc/page/node/cart ID、颜色和文案；包括页面 kind、容器类型/嵌套/顺序、间隙、尺寸/设备覆盖及组件 layoutFields。同 seed 重现，先过滤历史，三项必须彼此至少两个适用决策不同；不足时返回一/两套实际不同结构（单一可变决策也可比较两套），不填充第三个重复品。每套给两条说明，第一条按页面汇总，第二条说明内容保留与设备规则。

`document/working-doc.ts` 导出 `createWorkingDoc`：选择候选深拷贝为独立文档，sourceVariantId=候选ID；null 创建全部确认页面的空根容器且保留购物车来源，sourceVariantId=null。不覆盖候选原稿，也不实现编辑器。

## 固定材料

`layouts/fixtures.ts` 导出 `fixtureA()` / `fixtureB()` / `fixtureC()` / `fixtureD()`，每次返回独立项目。A 单官网 Header/Hero/FeatureGrid/Pricing/Footer；B 单后台 Sidebar/SearchFilters/Stats/DataTable/Pagination；C 单Button；D 多页面用于共享页头及空白稿测试。使用现有默认演示 props，无新增业务数字或外部图片。

前端消费者负责 CandidateComparison、Stories、树 renderer、工作台接入与实际三设备验收；核心报告只证明纯逻辑测试。协调者负责集成验收。
