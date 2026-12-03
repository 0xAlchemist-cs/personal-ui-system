import type { CatalogEntry } from '../gallery/catalog';
import type { Json } from '../document/types';
import type { SourceRef } from './contracts';

export interface ComponentPromptFacts {
  title: string;
  purpose: string;
  source: SourceRef;
  dependencies: { name: string; usage: string }[];
  parameters: { name: string; meaning: string; example: string }[];
  sampleUsage: string;
  constraints: string[];
  supportFiles?: { path: string; provenance: string; content: string }[];
}

export function buildComponentPrompt(entry: ComponentPromptFacts): string {
  const { source } = entry;
  if (!source.files.length || !/^[a-f0-9]{40}$/.test(source.commit) || !source.licenseUrl) throw new Error('提示词缺少固定来源');
  return [
    `请在目标页面复用 ${entry.title}：${entry.purpose}`,
    '先阅读目标项目已有组件、框架和锁文件，保留原框架，不安装 latest，不覆盖全局样式。',
    `\n【固定来源与许可】\n${source.repository}@${source.commit}\n${source.files.map(file => `${file}\n${source.repository}/blob/${source.commit}/${file}`).join('\n')}\n保留 ${source.license} 声明：${source.licenseUrl}`,
    `\n【实际依赖与样式】\n${entry.dependencies.map(d => `${d.name}：${d.usage}`).join('\n')}`,
    `\n【公开参数与本次示例】\n${entry.parameters.length ? entry.parameters.map(p => `${p.name}：${p.meaning}；示例 ${p.example}`).join('\n') : '没有公开参数。'}`,
    `\n【准确用法】\n${entry.sampleUsage}`,
    `\n【接入与验收】\n${entry.constraints.map(c => `- ${c}`).join('\n')}`,
    ...(entry.supportFiles?.length ? [`\n【可直接保存的接入文件】\n${entry.supportFiles.map(file => `${file.path}\n${file.provenance}\n\`\`\`\n${file.content}\n\`\`\``).join('\n\n')}`] : []),
  ].join('\n');
}

// Only renderer-specific facts live here. Field names, values and interactions stay in CATALOG.
const notes: Record<string, string> = {
  Button: '计数只在当前挂载中累加；disabled 变体禁止执行，反馈使用 role=status。',
  IconButton: '星标使用 aria-pressed 和可访问名称；这是预览内切换，不是图库收藏存储。',
  TextInput: 'initialValue 仅作为本次挂载初值，输入与回显同步；不持久化。',
  TextArea: '保留多行输入及回显，initialValue 不是外部受控 value。',
  Select: '选项固定为设计、工程、内容；提取时让选项与校验共享同一数据源。',
  Checkbox: 'initialChecked 是初始勾选值，后续状态由本地组件管理。',
  RadioGroup: '选项固定为舒适、紧凑；验证方向键与单一选中状态。',
  Switch: '开关与开启/关闭文字同步；不连接通知服务。',
  Slider: '数值范围 0–100，支持方向键和 output 回显；保留 ariaLabelledByForHandle。',
  DatePicker: 'defaultPickerValue 仅决定展开日历月份（2026-01），不是已选择日期；没有公开初始日期参数。',
  Tabs: 'overview/details 两个面板，页签与内容同步；减少动态效果时禁用切换动画。',
  Tag: '静态标签，不虚构点击、删除或颜色参数。',
  Avatar: '本地文字头像，无图片、上传或网络依赖。',
  Tooltip: '悬浮和键盘聚焦都能显示 description；不能只支持鼠标。',
  Skeleton: '切换加载/完成状态；通过 PreviewRuntime 的 active/reducedMotion 控制闪动。',
  Progress: '自动每 500ms 增加 5，手动增加 10，上限 100；离屏/隐藏暂停，reduce 时仅手动推进。',
  SiteHeader: '历史来源快照只有演示栏目；当前交付的工作稿可以用现有文档页面 ID 配置两个预览目标。移动菜单可展开收起；缺失目标标为不可用。目标站点需自行绑定实际路由。',
  SiteFooter: '说明按钮显示本地内容；没有远程页脚链接请求。',
  Hero: '三项手动轮播；composition 为 stack/split/media-text，后者交换媒体与文字顺序；没有自动播放。',
  FeatureGrid: '三条固定功能内容，columns 整数 1–3；手机改为单列，静态展示。',
  PricingSection: '固定示例方案；选择只产生本地反馈，不创建订单或支付。',
  FaqSection: '用 Collapse 展开/收起固定问答，保留键盘可操作性。',
  ArticleList: '三条文章；选择显示摘要，不连接 CMS 或文章路由。历史来源快照只含示例内容；若要复用当前可编辑的标题与摘要字段，请取本次交付中的 renderer 和 catalog。',
  ArticleDetail: 'body 作为普通段落文字，不是 Markdown/HTML 解析器。',
  AuthorProfile: '文字头像与简介静态展示，无外部头像资源。',
  NewsletterForm: '邮箱必填并校验格式；仅本地确认，不发送邮件。',
  SidebarNavigation: '选择本地栏目并更新面板，不构建新路由或权限系统。',
  BreadcrumbBar: '上级入口只更新本地层级反馈，保留层级语义。',
  StatsOverview: '数量由固定 30 条 mockMembers 计算（20 active / 10 disabled），不是实时业务指标。',
  SearchFilters: '复用 MemberFilters/queryMembers，固定 30 条成员样本，本地姓名/邮箱/状态筛选。',
  DataTable: '复用 MemberTable、MemberFilters、EditMemberDialog；本地排序/分页/编辑 30 条样本，无服务器。',
  PaginationBar: '三页固定文章结果，initialPage 为 1–3；不是远程分页接口。',
  EditDialog: '复用 EditMemberDialog；验证姓名/邮箱、取消不保存、保存仅影响本预览并恢复触发焦点。',
  LoginForm: '邮箱格式及至少 8 位密码校验；只本地确认，不建立账户、登录会话或令牌。',
  SettingsForm: '本地表单初值示例用户/通知开启；保存只显示确认，不写个人设置。',
  ActivityFeed: '三条带固定日期的活动记录，静态展示，不接实时推送。',
};

export function legacyPromptFacts(entry: CatalogEntry, values: Record<string, Json> = entry.defaults): ComponentPromptFacts {
  const root = 'showcase/app/src/features/studio/';
  const member = ['SearchFilters', 'DataTable', 'EditDialog'].includes(entry.id);
  const renderer = entry.level === 'primitive' ? 'PrimitiveDemo' : 'SectionDemo';
  const files = ['gallery/catalog.ts', 'gallery/registry.tsx', `gallery/components/${renderer}.tsx`, 'gallery/gallery.css', 'gallery/PreviewStage.tsx', 'gallery/runtime.ts', 'StudioPreviewProvider.tsx'].map(f => root + f);
  if (member) files.push(root + 'gallery/components/MemberDemos.tsx', ...['MemberFilters.tsx', 'MemberTable.tsx', 'EditMemberDialog.tsx', 'member-query.ts', 'mock-members.ts', 'types.ts'].map(f => 'showcase/app/src/features/members/' + f), 'showcase/app/src/components/dialog-focus.ts');
  if (entry.id === 'StatsOverview') files.push('showcase/app/src/features/members/mock-members.ts');
  if (entry.id === 'SiteHeader') files.push(root + 'document/DocTree.tsx', root + 'document/project.ts');
  const commit = entry.id === 'SiteHeader' || entry.id === 'ArticleList'
    ? '863aa43eb8f3bb64fabf80440014af02c69e3c09' // First audited snapshot with both optional field sets.
    : '9e09f38bd1006a5a8b66a78986db08b40545f54c';
  const repository = 'https://github.com/0xAlchemist-cs/personal-ui-system';
  return {
    title: `${entry.title}（${entry.id}）`, purpose: entry.purpose,
    source: { repository, commit, files, license: 'MIT', licenseUrl: `${repository}/blob/${commit}/LICENSE` },
    dependencies: [
      { name: 'react 19.3.1 / react-dom 19.3.1', usage: '当前受检 React 环境；目标已有其他框架时只适配设计与行为，不迁移框架。' },
      { name: 'antd 6.6.7', usage: '复用现有 ConfigProvider / StudioPreviewProvider 与 --pui-* tokens、gallery.css；提取单个分支时去掉未使用 import。旧版 AntD 需逐项核对 API。' },
      ...(entry.id === 'DatePicker' ? [{ name: 'dayjs 1.11.23', usage: 'PrimitiveDemo 直接 import；本项目锁中由 antd 传递引入，提取到目标项目时声明直接依赖。' }] : []),
    ],
    parameters: entry.fields.map(field => ({ name: field.key, meaning: `${field.label}（${field.type}${field.optional ? '；可省略' : ''}${field.options ? `；可选 ${field.options.join(' / ')}` : ''}${field.type === 'number' ? `；整数 ${field.min}–${field.max}` : ''}）`, example: values[field.key] === undefined ? '省略：使用默认行为' : JSON.stringify(values[field.key]) })),
    sampleUsage: `// 在 StudioPreviewProvider 与 PreviewRuntime.Provider 中运行（见来源文件）。\n<${renderer} id="${entry.id}" props={${JSON.stringify(values)}} />`,
    constraints: [notes[entry.id]!, ...entry.interactions.map(i => `实际验收：${i.action} → ${i.expected}。`), ...(entry.interactions.length ? [] : ['此项为静态展示，没有声明交互。']), '这里的 props 是本库设计字段，不等同于 AntD 原生组件 API；运行时 state 不是设计参数。', '保留 label、焦点可见与移动布局；购物车、收藏和预设选择属于图库外壳，不是组件 props。', `来源提交是本地受检快照；若远端未发布该提交，向项目持有人取得该快照，不改用 main 或最新版。`],
  };
}
