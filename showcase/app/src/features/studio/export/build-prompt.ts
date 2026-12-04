import type { ExportScope, StudioProject } from '../document/types';
import { componentInventory, interactionsFromSnapshot } from './content';
import { prepareExport } from './snapshot';
import type { ExportSnapshot } from './snapshot';

export function buildPrompt(project: StudioProject, scope: ExportScope = 'final'): string {
  return promptFromSnapshot(prepareExport(project, scope));
}

/** Reuse this text for copy and ZIP when a dialog has already frozen a transaction. */
export function promptFromSnapshot(snapshot: ExportSnapshot): string {
  const { project } = snapshot;
  const inventory = componentInventory(snapshot);
  const stack = project.targetStack
    ? `框架：${project.targetStack.framework}；语言：${project.targetStack.language}；UI：${project.targetStack.ui}。`
    : '先检查目标项目，沿用既有栈；不要默认切换框架或组件体系。';
  const lines = [
    '# UI System 实施参考',
    '## 项目目标与目标栈',
    `项目：${project.title}\n实际用途：${project.purpose}\n${stack}`,
    '本包是目标项目实施参考，不是可部署的生产网站；多页/自定义样式不是 UI Brief 1.0 校验结果。',
    ...snapshot.notices,
    '## 所选组件及变体',
    ...inventory.filter(row => row.sourceCartId !== null).map(row => `- ${row.docId}@${row.revision} / ${row.pageId} / ${row.nodeId}：${row.title} (${row.componentId})，来源变体 ${row.variant}；当前属性以页面结构为准，可能已编辑。`),
    '## 页面与导航',
    ...snapshot.documents.flatMap(({ variantId, edited, doc }) => [
      `方案 ${variantId ?? '自由稿'}；文档 ${doc.id}@${doc.revision}；${edited ? '工作稿（已编辑版本）' : '候选原稿'}。`,
      ...doc.pages.map(page => `- ${page.title} [${page.id}] / ${page.kind} / 根 ${page.rootNodeId}；导航节点：${inventory.filter(row => row.docId === doc.id && row.pageId === page.id && row.roles.includes('navigation')).map(row => row.nodeId).join('、') || '无'}。`),
    ]),
    '已配置的站点页头按 nav1PageId / nav2PageId 匹配同一文档 pages[].id，标签为空时显示页面标题。工作台运行预览可切页；不存在的目标不可用。未配置的页头及其他示例导航只切本地演示状态。实施时请在目标项目绑定实际路由，PNG 只记录各页初始状态。',
    '## 每页结构/主次',
    'children 为顺序/嵌套，后项在自由区域绘制在上层；row.mainIndex 指主区，mainRatio 为桌面主辅比例。所有业务文字/数据与布局属性如下，不能只照图片猜测：',
    '```json', JSON.stringify(inventory, null, 2), '```',
    '## 风格与用户覆盖',
    ...snapshot.documents.map(({ doc }) => `- ${doc.id}@${doc.revision}：${doc.presetId}。style 是基础覆盖，overrides 只作用对应设备；保留用户颜色/字体/尺寸/位置，不改公共 Token。`),
    '三套预设沿用现有成熟度；minimal-saas 仅限定成员页组合 validated，其余 draft，不自动晋级。',
    '## 三个设备的布局差异',
    'desktop 1440 / tablet 768 / mobile 375 CSS px；小于768为mobile，768–1023为tablet，1024起为desktop。每个设备只合并 base + 自己的 overrides。',
    '普通 row 窄屏堆叠；主辅 row 平板/手机主区在前；grid 手机一列、平板最多两列；导航折叠/抽屉；表格局部横向滚动。自由定位保留真实几何，不静默 clamp，检查重叠/裁切并由用户显式调整。',
    '```json', JSON.stringify(inventory.map(row => ({ docId: row.docId, revision: row.revision, pageId: row.pageId, nodeId: row.nodeId,
      devices: Object.fromEntries((['desktop', 'tablet', 'mobile'] as const).map(device => [device, {
        ...row.style as object, ...(row.overrides as Record<string, object>)[device],
      }])),
    })), null, 2), '```',
    '## 真实交互/动效/状态', interactionsFromSnapshot(snapshot).replace(/^#/gm, '###'),
    '## 数据和持久化边界',
    '业务数据为固定演示数据；表单不建立账户、不发送邮件，成员修改只保留在当前运行预览。project.json 保存设计 props/来源/结构/设备覆盖，不保存输入值、弹窗开关等临时运行态；不包含后端或生产持久化实现。',
    '## 已有组件复用',
    '先检查目标项目已有组件和规范。预览实现来自本库 React/Ant Design renderer；成员区复用既有成员组件。其他栈应实现对应结构与行为，不承诺直接复制兼容；来源与许可证见 manifest.sources。',
    ...(inventory.some(row => row.componentId.startsWith('coss/')) ? ['本稿含 coss ui 组件：按 manifest.sources 固定版本接入，并保留 Base UI 键盘行为及本地初始状态。'] : []),
    '## 验收条件',
    '逐文档 id/revision、页面、设备对照 project.json/manifest/PNG；核对文字、颜色、层级、顺序、手机覆盖与真实交互。验证加载/空/错误/成功/禁用、键盘焦点与 reducedMotion。PNG 是静态帧，不代替交互验收；任一截图失败须重试整包，不接受缺图成功。',
    '## 参考文件清单',
    'prompt.md；project.json（完整冻结项目）；components.json；interactions.md；manifest.json（实际导出文档、来源与截图身份）；previews/（以下实际请求）。',
    ...snapshot.requests.map(request => `- ${request.path}：${request.docId}@${request.revision} / ${request.pageId} / ${request.device}，宽 ${request.viewportWidth}px。`),
  ];
  return lines.join('\n\n') + '\n';
}
