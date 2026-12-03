import { PAGE_CATALOG, gridPatternBlock } from '../gallery/catalog';
import { magicuiSource } from '../library/sources/magicui/metadata';
import app from '../../../../package.json';
import type { ExportSnapshot } from './snapshot';

// Public source identity only: no local paths, renderer functions or vendor objects.
export const SOURCES = [
  { id: 'personal-ui-system', source: 'https://github.com/0xAlchemist-cs/personal-ui-system', license: 'MIT', licenseSource: 'LICENSE', files: ['showcase/app/src/features/studio/gallery/catalog.ts', 'showcase/app/src/features/studio/gallery/registry.tsx', 'showcase/app/src/features/studio/gallery/components/', 'showcase/app/src/features/members/', 'design-system/'] },
  { id: 'react', version: app.dependencies.react, source: 'https://github.com/facebook/react', license: 'MIT', licenseSource: 'https://github.com/facebook/react/blob/main/LICENSE' },
  { id: 'react-dom', version: app.dependencies['react-dom'], source: 'https://github.com/facebook/react', license: 'MIT', licenseSource: 'https://github.com/facebook/react/blob/main/LICENSE' },
  { id: 'antd', version: app.dependencies.antd, source: 'https://github.com/ant-design/ant-design', license: 'MIT', licenseSource: 'https://github.com/ant-design/ant-design/blob/master/LICENSE' },
  { id: 'dayjs', version: '1.11.23', source: 'https://github.com/iamkun/dayjs', license: 'MIT', licenseSource: 'https://github.com/iamkun/dayjs/blob/dev/LICENSE', usage: 'DatePicker 演示日期；版本来自应用锁文件' },
  { id: 'fflate', version: app.dependencies.fflate, source: 'https://github.com/101arrowz/fflate', license: 'MIT', licenseSource: `https://github.com/101arrowz/fflate/blob/v${app.dependencies.fflate}/LICENSE`, usage: 'ZIP 打包，不是页面依赖' },
  { id: 'modern-screenshot', version: app.dependencies['modern-screenshot'], source: 'https://github.com/qq15725/modern-screenshot', license: 'MIT', licenseSource: 'https://github.com/qq15725/modern-screenshot/blob/main/LICENSE', usage: '真实 DOM 转 PNG，不是目标页面依赖' },
] as const;

export function exportSources(inventory: ReturnType<typeof componentInventory>) {
  const usedCoss = new Set(inventory.filter(row => row.componentId.startsWith('coss/')).map(row => row.componentId.slice(5)));
  // Input Group imports both fields via static imports, even for a single-line instance.
  if (usedCoss.has('input-group')) {
    usedCoss.add('input');
    usedCoss.add('textarea');
  }
  if (usedCoss.has('sheet')) {
    usedCoss.add('button');
    usedCoss.add('scroll-area');
  }
  if (usedCoss.has('button')) usedCoss.add('spinner');
  return [
    ...SOURCES,
    ...(inventory.some(row => row.componentId === gridPatternBlock.id) ? [{
      id: gridPatternBlock.id, source: magicuiSource.repository, version: magicuiSource.commit,
      license: magicuiSource.license, licenseSource: magicuiSource.licenseUrl,
      files: ['apps/www/registry/magicui/grid-pattern.tsx'],
    }] : []),
    ...(usedCoss.size ? [{
      id: 'coss-ui', source: 'https://github.com/cosscom/ui', version: 'b2336c45f2b7355c42678ce786b6f14d62b819be',
      license: 'MIT', licenseSource: 'https://github.com/cosscom/ui/blob/b2336c45f2b7355c42678ce786b6f14d62b819be/LICENSE',
      files: [...usedCoss].sort().map(name => `apps/ui/registry/default/ui/${name}.tsx`),
      usage: '复用目标项目中对应版本的 coss ui；保留 Tailwind CSS 4 utilities 和语义色。cn 只合并类名，可用 clsx / tailwind-merge 实现；Button、Badge 和 Input Group 另需 class-variance-authority。不要将原始 coss 展示站整套复制进项目。',
    }, {
      id: '@base-ui/react', version: app.dependencies['@base-ui/react'], source: 'https://github.com/mui/base-ui',
      license: 'MIT', licenseSource: 'https://github.com/mui/base-ui/blob/master/LICENSE', usage: 'coss ui 交互原语。',
    }] : []),
    ...(usedCoss.has('spinner') ? [{
      id: 'lucide-react', version: app.dependencies['lucide-react'], source: 'https://github.com/lucide-icons/lucide',
      license: 'ISC AND MIT', licenseSource: 'https://github.com/lucide-icons/lucide/blob/main/LICENSE', usage: 'Spinner 使用 Loader2Icon，Sheet 的关闭按钮使用 XIcon。',
    }] : []),
  ];
}

export function componentInventory(snapshot: ExportSnapshot) {
  return snapshot.documents.flatMap(({ variantId, edited, doc }) => doc.pages.flatMap(page => {
    const rows: {
      variantId: string | null; edited: boolean; docId: string; revision: number; pageId: string;
      nodeId: string; componentId: string; title: string; roles: readonly string[];
      sourceCartId: string | null; variant: string | null; props: unknown;
      children: readonly string[]; style: unknown; overrides: unknown;
      interactions: readonly { id: string; action: string; expected: string }[];
    }[] = [];
    function visit(id: string) {
      const node = doc.nodes[id]!;
      const definition = PAGE_CATALOG.find(entry => entry.id === node.componentId);
      rows.push({
        variantId, edited, docId: doc.id, revision: doc.revision, pageId: page.id,
        nodeId: id, componentId: node.componentId, title: definition?.title ?? node.componentId,
        roles: definition?.roles ?? ['main'], sourceCartId: node.sourceCartId,
        variant: node.sourceCartId === null ? null : doc.sourceCart.find(item => item.id === node.sourceCartId)!.variantId,
        props: node.props, children: node.children, style: node.style, overrides: node.overrides,
        interactions: definition?.interactions ?? [],
      });
      node.children.forEach(visit);
    }
    visit(page.rootNodeId);
    return rows;
  }));
}

const runtimeInitial: Record<string, string> = {
  'coss/button': '执行次数为 0；禁用状态与外观来自 disabled、variant，操作仅产生本地反馈。',
  'coss/segmented-control': 'Base UI Tabs 按 initialTab 选择对应标签和面板；first/second 是独立于显示文案的稳定值。',
  'coss/sheet': '侧栏初始关闭；side 决定逻辑左右位置。Escape 先关闭侧栏并归还焦点，不退出页面预览。',
  Button: '计数 0；disabled 来自 props。', IconButton: '未收藏。',
  DatePicker: '未选择日期，日历默认定位 2026-01。', Tooltip: '提示关闭。',
  Progress: '暂停；进度来自 initialValue。', Skeleton: 'initialLoading 控制设计的加载示例。',
  SiteHeader: '概览选中；移动菜单关闭。', SidebarNavigation: '概览选中。',
  Hero: '手动轮播第一项；反馈为空。', FaqSection: '问题折叠。',
  DataTable: '固定30条成员；DEFAULT_QUERY 初始筛选/排序/页码；弹窗关闭。',
  SearchFilters: '固定30条成员；DEFAULT_QUERY 初始筛选。',
  EditDialog: '弹窗关闭，打开时编辑第一个固定示例成员。',
  SettingsForm: '示例用户；通知开启；反馈为空。',
  LoginForm: '邮箱/密码为空；反馈为空。', NewsletterForm: '邮箱为空；反馈为空。',
};

export function interactionsFromSnapshot(snapshot: ExportSnapshot): string {
  const lines = [
    '# 真实交互、状态与动效',
    'PNG 只表达一个静态时刻；导入 project.json 后可在工作台重新运行真实预览。业务数据仅为本地演示，运行态不写入设计历史或持久化项目。',
    '恢复：退出并重新挂载运行预览，按同一设计 props 回到初始状态；不修改设计文档。以下触发/结果来自注册表共用 catalog，不承诺真实后台行为。',
  ];
  for (const row of componentInventory(snapshot)) {
    if (!row.interactions.length) continue;
    lines.push(`\n## ${row.componentId} · ${row.docId}@${row.revision} / ${row.pageId} / ${row.nodeId}`,
      `初始设计属性：${JSON.stringify(row.props)}`,
      `初始运行态：${runtimeInitial[row.componentId] ?? '按设计属性初始化；无操作反馈。'}`);
    for (const interaction of row.interactions) lines.push(`- 触发：${interaction.action}；结果：${interaction.expected}。`);
    if (row.componentId === 'Progress') lines.push('动效：启动且预览 active、非 reducedMotion、未满100%时，每500ms加5；暂停/离屏停止计时；手动推进每次10%；减少动态时仅手动推进。来源：gallery/components/PrimitiveDemo.tsx。');
    else if (row.componentId === 'coss/segmented-control') lines.push('动效：滑块跟随选中项；减少动态效果时取消滑块过渡。');
    else if (row.componentId === 'coss/sheet') lines.push('动效：沿 side 的一侧进入；减少动态效果时取消进入、退出与背景遮罩过渡。');
    else if (row.componentId === 'Tabs') lines.push('动效：animated = !reducedMotion；固定时长/缓动未在 renderer 声明，遵循当前 Ant Design 版本。');
    else if (row.componentId === 'Skeleton') lines.push('动效：active && !reducedMotion 时允许闪动；初始加载是该演示自身状态，不代表导出资源尚未就绪。固定时长/缓动未在 renderer 声明。');
    else lines.push('动效参数：renderer 未声明固定时长/缓动；使用已锁定组件库默认行为，不推定动画数值。');
  }
  return lines.join('\n\n');
}
