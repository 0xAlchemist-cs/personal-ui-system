import type { ComponentDefinition, Json, PresetId } from '../document/types';

export type Field = { key: string; label: string; type: 'string' | 'boolean' | 'number'; optional?: boolean; pageNavigation?: 'label' | 'target'; options?: string[]; optionLabels?: Record<string, string>; min?: number; max?: number };
export type CatalogEntry = {
  id: string; title: string; purpose: string; level: ComponentDefinition['level'];
  scenes: ComponentDefinition['scenes']; roles: ComponentDefinition['roles'];
  page: ComponentDefinition['defaultPageKind']; fields: Field[]; defaults: Record<string, Json>;
  layoutFields: string[]; interactions: ComponentDefinition['interactions'];
};
export const PRESETS: PresetId[] = ['minimal-saas', 'developer-editorial', 'enterprise-data'];
export const PRESET_LABELS: Record<PresetId, string> = {
  'minimal-saas': 'Minimal SaaS · 限定场景 validated',
  'developer-editorial': 'Developer Editorial · draft', 'enterprise-data': 'Enterprise Data · draft',
};
export const SCENES = { website: '官网', blog: '博客', admin: '后台', webapp: 'Web App' };
const s = (key: string, label: string, options?: string[]): Field => ({ key, label, type: 'string', options });
const choice = (key: string, label: string, optionLabels: Record<string, string>): Field => ({ ...s(key, label, Object.keys(optionLabels)), optionLabels });
const b = (key: string, label: string): Field => ({ key, label, type: 'boolean' });
const n = (key: string, label: string, min: number, max: number): Field => ({ key, label, type: 'number', min, max });
export const articleSlots = [1, 2, 3] as const;
export const siteHeaderLinks = [
  { label: 'nav1Label', target: 'nav1PageId' },
  { label: 'nav2Label', target: 'nav2PageId' },
] as const;
// Single catalog owns editable design fields; runtime state stays inside renderers.
const primitive = (id: string, title: string, purpose: string, fields: Field[], defaults: Record<string, Json>, action: string, expected: string): CatalogEntry => ({
  id, title, purpose, level: 'primitive', scenes: ['website', 'blog', 'admin', 'webapp'], roles: ['main'], page: 'detail',
  fields, defaults, layoutFields: [], interactions: action ? [{ id: 'demo', action, expected }] : [],
});
const section = (id: string, title: string, purpose: string, scenes: CatalogEntry['scenes'], roles: CatalogEntry['roles'], page: CatalogEntry['page'], fields: Field[], defaults: Record<string, Json>, action = '', expected = '', layoutFields: string[] = []): CatalogEntry => ({
  id, title, purpose, scenes, roles, page, fields, defaults, layoutFields, level: 'section',
  interactions: action ? [{ id: 'demo', action, expected }] : [],
});
export const CATALOG: readonly CatalogEntry[] = [
  primitive('Button', '操作按钮', '触发一个明确操作，显示本地执行反馈。', [s('label', '按钮文字'), b('disabled', '禁用')], { label: '运行演示', disabled: false }, '点击按钮', '显示已执行次数'),
  primitive('IconButton', '图标按钮', '紧凑空间内的收藏操作，保留可访问名称。', [s('label', '可访问名称')], { label: '收藏条目' }, '点击星标', '切换收藏状态和 pressed'),
  primitive('TextInput', '单行输入', '录入简短文本，输入只保留在当前预览。', [s('label', '标签'), s('initialValue', '初始文本')], { label: '项目名称', initialValue: '个人工作台' }, '输入文字', '字段与回显同步变化'),
  primitive('TextArea', '多行输入', '录入说明或较长内容。', [s('label', '标签'), s('initialValue', '初始文本')], { label: '项目说明', initialValue: '整理可复用的界面组件。' }, '输入多行文本', '回显当前文本'),
  primitive('Select', '下拉选择', '在固定选项中选择内容分类。', [s('label', '标签'), s('initialValue', '初始分类', ['设计', '工程', '内容'])], { label: '分类', initialValue: '设计' }, '选择分类', '显示当前选择'),
  primitive('Checkbox', '复选框', '确认一个独立偏好。', [s('label', '标签'), b('initialChecked', '初始勾选')], { label: '接收更新摘要', initialChecked: true }, '勾选或取消', '勾选状态变化'),
  primitive('RadioGroup', '单选组', '在互斥的阅读密度中选择一项。', [s('label', '标签'), s('initialValue', '初始密度', ['舒适', '紧凑'])], { label: '阅读密度', initialValue: '舒适' }, '方向键切换选项', '仅选中一项'),
  primitive('Switch', '开关', '立即启用或关闭通知偏好。', [s('label', '标签'), b('initialChecked', '初始开启')], { label: '通知', initialChecked: true }, '切换开关', '开启/关闭文字同步变化'),
  primitive('Slider', '滑块', '用键盘或拖动调整百分比。', [s('label', '标签'), n('initialValue', '初始数值', 0, 100)], { label: '预览缩放', initialValue: 40 }, '拖动或按方向键', '数值与滑块位置同步变化'),
  primitive('DatePicker', '日期选择', '选择一个日历日期。', [s('label', '标签')], { label: '计划日期' }, '打开日历并选择日期', '显示所选日期'),
  primitive('Tabs', '标签页', '在相关内容之间切换。', [s('label', '概览标题'), s('initialTab', '初始页', ['overview', 'details'])], { label: '项目概览', initialTab: 'overview' }, '切换到详细信息', '页签与面板同步变化'),
  primitive('Tag', '状态标签', '以文字说明一个状态，不仅依赖颜色。', [s('label', '标签文字')], { label: '待审核' }, '', ''),
  primitive('Avatar', '文字头像', '使用本地文字标识作者，无外部图片依赖。', [s('label', '显示名称')], { label: '林' }, '', ''),
  primitive('Tooltip', '辅助提示', '通过悬浮或键盘聚焦解释操作。', [s('label', '触发文字'), s('description', '提示内容')], { label: '查看说明', description: '此操作只影响本地演示。' }, '聚焦或悬浮', '出现提示内容'),
  primitive('Skeleton', '加载骨架', '展示载入占位与完成后的内容。', [b('initialLoading', '初始加载')], { initialLoading: true }, '点击完成加载', '占位切换为已加载内容；减少动态时不闪动'),
  primitive('Progress', '进度指示', '演示可暂停、可手动推进的本地任务。', [n('initialValue', '初始进度', 0, 100)], { initialValue: 35 }, '启动或推进', '进度增加至100%；离屏暂停，减少动态时仅手动推进'),
  section('SiteHeader', '站点页头', '品牌、主导航与移动导航入口。', ['website', 'blog'], ['header', 'navigation'], 'marketing', [s('title', '站点名称'), ...siteHeaderLinks.flatMap((link, i): Field[] => [
    { ...s(link.label, `导航 ${i + 1} 标签`), optional: true, pageNavigation: 'label' },
    { ...s(link.target, `导航 ${i + 1} 目标页`), optional: true, pageNavigation: 'target' },
  ])], { title: '界面笔记' }, '选择导航或展开菜单', '配置项目页后可在运行预览切页；未配置时切换演示栏目'),
  section('SiteFooter', '站点页脚', '提供清楚的站点说明与本地内容入口。', ['website', 'blog'], ['footer'], 'marketing', [s('title', '站点名称')], { title: '界面笔记' }, '选择说明', '显示对应站点说明'),
  section('Hero', '首屏介绍', '用主标题、说明和手动轮播介绍产品用途。', ['website'], ['main'], 'marketing', [s('title', '标题'), s('description', '说明'), s('composition', '排版', ['stack', 'split', 'media-text'])], { title: '把界面想法变成可用的起点', description: '浏览真实组件，先体验，再选择。', composition: 'split' }, '点击下一项或开始了解', '轮播切换内容，操作显示本地反馈', ['composition']),
  section('FeatureGrid', '功能网格', '以有层次的短说明组织功能。', ['website', 'webapp'], ['main'], 'marketing', [s('title', '标题'), n('columns', '列数', 1, 3)], { title: '从真实体验开始', columns: 3 }, '', '', ['columns']),
  section('PricingSection', '方案比较', '比较固定示例方案；金额与权益均为演示。', ['website'], ['main'], 'marketing', [s('title', '标题')], { title: '选择适合的使用方式' }, '选择示例方案', '显示所选方案，不创建订单'),
  section('FaqSection', '常见问题', '展开与收起常见问题答案。', ['website', 'webapp'], ['main'], 'detail', [s('title', '标题')], { title: '开始之前' }, '展开问题', '显示对应答案'),
  section('ArticleList', '文章列表', '浏览三篇短文，点击标题查看摘要。', ['blog'], ['main'], 'listing', [s('title', '标题'), ...articleSlots.flatMap(slot => [
    { ...s(`article${slot}Title`, `第 ${slot} 篇标题`), optional: true },
    { ...s(`article${slot}Summary`, `第 ${slot} 篇摘要`), optional: true },
  ])], { title: '最近的界面笔记' }, '选择文章', '显示所选文章摘要'),
  section('ArticleDetail', '文章正文', '可读行宽的文章、日期和章节。', ['blog'], ['main'], 'article', [s('title', '标题'), s('body', '正文')], { title: '让组件先回答一个问题', body: '好的组件先解释用途，再让人理解如何操作。文字、状态和反馈应当形成同一条清楚的路径。' }),
  section('AuthorProfile', '作者介绍', '用文字头像和简介说明作者背景。', ['blog'], ['aside', 'main'], 'article', [s('title', '作者名称'), s('description', '简介')], { title: '示例作者', description: '记录界面设计与前端工程的练习。' }),
  section('NewsletterForm', '订阅表单', '校验邮箱并显示本地演示确认。', ['website', 'blog'], ['main', 'footer'], 'marketing', [s('title', '标题')], { title: '订阅界面笔记' }, '填写邮箱并提交', '校验错误或显示本地确认，不发送邮件'),
  section('SidebarNavigation', '侧栏导航', '切换工作区栏目并显示当前内容。', ['admin', 'webapp'], ['navigation', 'aside'], 'dashboard', [s('title', '工作区名称')], { title: '演示工作区' }, '选择栏目', '高亮当前栏目并更新面板'),
  section('BreadcrumbBar', '面包屑', '表达层级并可返回本地上级内容。', ['admin', 'webapp', 'blog'], ['navigation'], 'detail', [s('title', '当前页面')], { title: '成员详情' }, '选择上级', '显示本地层级选择'),
  section('StatsOverview', '数据概览', '汇总固定30条示例成员的数量与状态。', ['admin', 'webapp'], ['main'], 'dashboard', [s('title', '标题')], { title: '演示成员概览' }),
  section('SearchFilters', '搜索筛选', '复用成员筛选器，对固定样本执行本地筛选。', ['admin', 'webapp'], ['main'], 'listing', [s('title', '标题')], { title: '查找演示成员' }, '输入姓名或修改状态', '匹配数量与列表同步更新'),
  section('DataTable', '成员表格', '复用成员表格的排序、分页与编辑流程。', ['admin', 'webapp'], ['main'], 'listing', [s('title', '标题')], { title: '演示成员' }, '排序、翻页、编辑', '真实样本顺序、页码和姓名邮箱变化'),
  section('PaginationBar', '分页导航', '切换固定文章列表的结果范围。', ['admin', 'blog', 'webapp'], ['navigation'], 'listing', [n('initialPage', '初始页码', 1, 3)], { initialPage: 1 }, '切换页码', '显示相应结果范围'),
  section('EditDialog', '编辑弹窗', '复用成员编辑弹窗，演示校验、保存和取消。', ['admin', 'webapp'], ['overlay'], 'detail', [s('title', '区块标题')], { title: '编辑演示成员' }, '打开弹窗并保存', '校验姓名邮箱，保存本地数据并返回触发焦点'),
  section('LoginForm', '登录表单', '校验邮箱与密码，不连接账户服务。', ['webapp', 'admin'], ['main'], 'account', [s('title', '标题')], { title: '欢迎回来' }, '填写邮箱密码并提交', '显示本地校验或演示确认，不建立登录会话'),
  section('SettingsForm', '偏好设置', '保存显示名称和通知偏好到当前预览。', ['webapp', 'admin'], ['main'], 'account', [s('title', '标题')], { title: '个人偏好' }, '修改名称与通知并保存', '显示本地保存确认'),
  section('ActivityFeed', '活动记录', '浏览有明确日期的本地演示记录。', ['admin', 'webapp'], ['main', 'aside'], 'dashboard', [s('title', '标题')], { title: '近期演示活动' }),
];

// One existing exhibit gains a page renderer; it is not a second exhibit.
export const gridPatternBlock = section('magicui/grid-pattern', '浅网格标题区', '用低对比度网格衬托页面介绍。', ['website', 'blog', 'webapp'], ['main'], 'marketing',
  [s('title', '标题'), s('description', '说明'), n('spacing', '网格间距 (px)', 16, 80)],
  { title: '让内容先被看见', description: '给页面一个清晰的起点，让细节留在背景里。', spacing: 32 });
export const gridPatternCover = '/library-covers/magicui-s03/grid-pattern.png';
export const COSS_PAGE_CATALOG = [
  primitive('coss/switch', 'coss 开关', '打开或关闭一个立即生效的设置。', [s('label', '标签'), b('initialChecked', '初始开启')], { label: '邮件通知', initialChecked: true }, '点击或按空格', '切换开启与关闭'),
  primitive('coss/checkbox', 'coss 复选框', '独立选择或取消一个选项。', [s('label', '标签'), b('initialChecked', '初始勾选')], { label: '订阅更新', initialChecked: false }, '点击或按空格', '切换勾选状态'),
  primitive('coss/slider', 'coss 滑块', '用指针或键盘调整连续数值。', [s('label', '标签'), n('initialValue', '初始数值', 0, 100)], { label: '调节音量', initialValue: 40 }, '拖动或按方向键', '数值与滑块位置同步变化'),
  primitive('coss/badge', 'coss 徽标', '用短标签说明条目状态。', [s('label', '徽标文字')], { label: '已发布' }, '', ''),
  primitive('coss/avatar', 'coss 文字头像', '用简短文字标记成员，不加载外部图片。', [s('label', '头像缩写')], { label: 'UI' }, '', ''),
  primitive('coss/separator', 'coss 分隔线', '在同一区域内分隔两组内容。', [], {}, '', ''),
  primitive('coss/input-group', 'coss 输入组合', '在输入框旁持续显示单位或说明。', [s('label', '标签'), s('prefix', '前缀'), s('suffix', '后缀'), s('initialValue', '初始文本')], { label: '预算金额', prefix: '¥', suffix: '元', initialValue: '1200' }, '点击前缀或后缀后输入', '焦点进入输入框，单位和说明保持可见'),
  primitive('coss/textarea', 'coss 多行输入', '记录说明、备注或多行内容。', [s('label', '标签'), s('placeholder', '占位提示'), s('initialValue', '初始文本')], { label: '项目备注', placeholder: '写下交接信息…', initialValue: '' }, '输入多行文字', '文字在当前预览中更新，不改写设计属性'),
  primitive('coss/progress', 'coss 进度条', '用有标题和百分比的进度条表示完成度。', [s('label', '标签'), n('value', '完成度 (%)', 0, 100)], { label: '任务进度', value: 40 }, '', ''),
  primitive('coss/button', 'coss 按钮', '触发一个页面操作并展示本地反馈。', [s('label', '按钮文字'), s('feedback', '执行反馈'), choice('variant', '外观', { default: '实心', outline: '描边', secondary: '浅色' }), b('disabled', '禁用')], { label: '执行操作', feedback: '操作已完成', variant: 'default', disabled: false }, '点击或按 Enter、空格', '显示本地执行反馈和次数；禁用时不执行，不调用后端'),
  primitive('coss/segmented-control', 'coss 分段控件', '用两个紧凑的页签在相关内容之间切换。', [s('label', '控件名称'), s('firstLabel', '第一项标签'), s('firstContent', '第一项内容'), s('secondLabel', '第二项标签'), s('secondContent', '第二项内容'), choice('initialTab', '初始项', { first: '第一项', second: '第二项' })], { label: '消息视图', firstLabel: '全部', firstContent: '查看全部项目消息。', secondLabel: '未读', secondContent: '先处理尚未阅读的更新。', initialTab: 'first' }, '点击页签或按左右方向键', '仅对应内容面板显示，保留页签与面板的键盘语义'),
  primitive('coss/sheet', 'coss 侧栏', '从页面边缘打开详情，不离开当前页面。', [s('label', '打开按钮文字'), s('title', '侧栏标题'), s('description', '简短说明'), s('body', '侧栏正文'), choice('side', '展开方向', { right: '右侧', left: '左侧' })], { label: '打开侧栏', title: '通知详情', description: '查看这条工作区通知。', body: '项目已保存，可以关闭侧栏继续工作。', side: 'right' }, '打开侧栏，再点击关闭或按 Escape', '显示可滚动详情，关闭后焦点回到触发按钮'),
];
export const PAGE_CATALOG = [...CATALOG, gridPatternBlock, ...COSS_PAGE_CATALOG];

export function filterCatalog(keyword: string, level: string, scene: string, entries = CATALOG) {
  const words = keyword.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  return entries.filter(item => (level === 'all' || item.level === level) &&
    (scene === 'all' || item.scenes.some(value => value === scene)) &&
    words.every(word => `${item.id} ${item.title} ${item.purpose} ${Object.values(item.defaults).join(' ')}`.toLocaleLowerCase().includes(word)));
}
