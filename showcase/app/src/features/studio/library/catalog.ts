import type { EffectId, EffectSourceId } from './contracts';
import type { ComponentPromptFacts } from './prompt';
import { magicuiSource, previewComponents } from './sources/magicui/metadata';
import { expansionEntries } from './sources/magicui/expansion-metadata';

export const EFFECT_CATEGORIES = { text: '文字动效', background: '背景', interaction: '交互反馈', cards: '卡片光效', media: '媒体', navigation: '导航', data: '数据' } as const;
export interface EffectEntry extends ComponentPromptFacts {
  id: EffectId;
  category: keyof typeof EFFECT_CATEGORIES;
  cover: string;
  tags: string[];
}
export interface EffectFilter { keyword: string; source: EffectSourceId | 'all'; category: EffectEntry['category'] | 'all' }
const common = ['当前受检环境为 React 19.3.1 + Vite 8.3.5 + Tailwind 4.1.13；目标框架不同需适配，不迁移框架。', '本地 demo / vendor 适配固定于 https://github.com/0xAlchemist-cs/personal-ui-system/tree/b58201d2ba2cd0fd426af745ea6e706164c44b6e/showcase/app/src/features/studio/library；若提交尚未发布，取得该项目快照，不切换 main。', '保留上游 MIT 与本地修改记录；Tailwind reset、主题和 portal 只在独立预览文档加载，不导入宿主全局 CSS。', '验证移动端可读性、键盘操作与减少动态效果；无需账号、后端或外部网络素材。', '当前只支持真实预览与提示词，不支持本工作台画布或购物车。'];
const cn = [{ name: 'clsx 2.1.1 + tailwind-merge 3.3.1', usage: '来源 cn 工具，保留局部相对路径。' }];
const initialMagicuiEntries: readonly EffectEntry[] = [
  {
    id: 'magicui/aurora-text', title: previewComponents['magicui/aurora-text'].title,
    purpose: '让标题中的关键词呈现流动渐变，文字仍然可选择、可阅读。', category: 'text', tags: ['渐变', '标题', '动画'], cover: '/library-covers/magicui-s01/aurora-text.png',
    source: { ...magicuiSource, files: [previewComponents['magicui/aurora-text'].file, previewComponents['magicui/aurora-text'].demo, 'apps/www/registry/registry-ui.ts'] },
    dependencies: [{ name: 'react 19.3.1 + Tailwind 4.1.13', usage: 'animate-aurora 及 registry keyframes；本地 preview.css 基础动画为 8s，speed=1 时内联 duration=10s；此源码不依赖 cn。' }],
    parameters: [{ name: 'children', meaning: '渐变文字', example: 'beautiful' }, { name: 'colors', meaning: '渐变色数组', example: '["#d12c8b","#8b5cf6","#2563eb"]' }, { name: 'speed', meaning: '速度，duration=10/speed 秒', example: '1' }, { name: 'className', meaning: '局部样式类', example: '""（本 demo 未额外设置）' }],
    sampleUsage: '<h2>Ship <AuroraText colors={["#d12c8b", "#8b5cf6", "#2563eb"]} speed={1}>beautiful</AuroraText><br />things.</h2>',
    constraints: ['当前适配示例：showcase/app/src/features/studio/library/sources/magicui/aurora-text-demo.tsx；动画定义：library/preview/preview.css。', '不能只复制 TSX 而漏掉 aurora keyframes；本地 reduce 媒体查询停止动画，保留静态渐变。', '源码保留 aurora 8s 基础类，但 speed=1 的实际内联动画时长为 10s。', ...common],
  },
  {
    id: 'magicui/magic-card', title: previewComponents['magicui/magic-card'].title,
    purpose: '为卡片提供跟随指针的径向光斑和边缘高光，内部表单仍可正常操作。', category: 'cards', tags: ['光感', '悬停', '卡片'], cover: '/library-covers/magicui-s01/magic-card.png',
    source: { ...magicuiSource, files: [previewComponents['magicui/magic-card'].file, previewComponents['magicui/magic-card'].demo, 'apps/www/components/ui/button.tsx', 'apps/www/lib/utils.ts'] },
    dependencies: [...cn, { name: 'motion 12.23.12', usage: 'motion/react motion values 与径向渐变。' }, { name: 'next-themes 0.4.6', usage: '局部 ThemeProvider；本地适配读取 forcedTheme，无需 Next.js。' }, { name: '@radix-ui/react-slot 1.2.3 + class-variance-authority 0.7.1', usage: '本地示例的来源 Button 闭包，不是 MagicCard 自身算法依赖。' }, { name: 'react 19.3.1 + Tailwind 4.1.13', usage: '布局及 hover opacity 样式。' }],
    parameters: [{ name: 'children', meaning: '卡片内容', example: '标题、输入框与保存按钮' }, { name: 'gradientColor', meaning: '光斑颜色，随主题变化', example: '浅色 #D9D9D955；深色 #262626' }, { name: 'gradientSize', meaning: '光斑尺寸', example: '200' }, { name: 'gradientFrom / gradientTo', meaning: '高光两端颜色', example: '#9E7AFF / #FE8BBB' }, { name: 'gradientOpacity', meaning: '光斑不透明度', example: '0.8' }, { name: 'mode', meaning: 'gradient 或 orb', example: 'gradient（本次实测分支）' }],
    sampleUsage: '<MagicCard gradientColor={forcedTheme === "dark" ? "#262626" : "#D9D9D955"}>\n  {/* 复用本地 magic-card-demo.tsx 的输入和提交反馈 */}\n</MagicCard>',
    constraints: ['当前适配示例：showcase/app/src/features/studio/library/sources/magicui/magic-card-demo.tsx；含本地表单与提交确认。', '当前 demo 使用默认 gradient 模式；orb 分支有额外 glow 参数但本次未验收，不据此声称验证。', '浅/深 forcedTheme 两态已实测；本地去掉上游延迟挂载判断，读取 forcedTheme 保持 iframe 主题一致。', '保存只在本次预览中确认，不写项目；触屏无 hover 时仍可填写和提交。减少动态效果不禁止直接指针反馈。', ...common],
  },
  {
    id: 'magicui/confetti', title: previewComponents['magicui/confetti'].title,
    purpose: '在完成操作后由按钮触发真实 canvas 彩纸，并给出可读的成功或失败反馈。', category: 'interaction', tags: ['庆祝', '彩纸', '按钮'], cover: '/library-covers/magicui-s01/confetti.png',
    source: { ...magicuiSource, files: [previewComponents['magicui/confetti'].file, previewComponents['magicui/confetti'].demo, 'apps/www/components/ui/button.tsx', 'apps/www/lib/utils.ts'] },
    dependencies: [...cn, { name: 'canvas-confetti 1.9.3', usage: 'canvas 发射；@types/canvas-confetti 1.9.0 为开发类型。' }, { name: '@radix-ui/react-slot 1.2.3 + class-variance-authority 0.7.1', usage: '本地来源 Button 的最小闭包。' }, { name: 'react 19.3.1 + Tailwind 4.1.13', usage: 'ref、交互状态、局部按钮样式。' }],
    parameters: [{ name: 'manualstart', meaning: '只由 fire() 手动触发', example: 'true' }, { name: 'globalOptions', meaning: 'canvas 实例选项', example: '{ resize: true, useWorker: false }' }, { name: 'options', meaning: '发射参数', example: '{ particleCount: 110, spread: 75, origin: { y: 0.62 }, disableForReducedMotion: true }' }, { name: 'ref.fire()', meaning: '异步触发并等待结束', example: 'await ref.current.fire()' }],
    sampleUsage: '<Confetti ref={ref} manualstart globalOptions={{ resize: true, useWorker: false }} options={{ particleCount: 110, spread: 75, origin: { y: 0.62 }, disableForReducedMotion: true }} />\n// 点击时 try { await ref.current.fire() } catch { 显示可重试反馈 } finally { 恢复按钮可用 }',
    constraints: ['当前适配示例：showcase/app/src/features/studio/library/sources/magicui/confetti-demo.tsx；使用 ref.fire 而非自动发射。', 'canvas 限于 iframe；卸载 reset 实例。reduce 时只确认、不播放彩纸；useWorker:false 不创建 worker。', '本地 vendor 让 fire 拒绝可观察，demo 使用 catch/finally 恢复按钮；同一 canvas 失败后可重试，不能靠卸载冒充恢复。', 'ConfettiButton 是上游另一导出，不是本次主 demo；不要换成任意全屏全局发射。', ...common],
  },
];

export const magicuiEntries: readonly EffectEntry[] = [...initialMagicuiEntries, ...expansionEntries];

export function filterEffects(entries: readonly EffectEntry[], filter: EffectFilter): EffectEntry[] {
  const words = filter.keyword.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  return entries.filter(entry => (filter.source === 'all' || entry.id.startsWith(`${filter.source}/`)) && (filter.category === 'all' || entry.category === filter.category) && words.every(word => `${entry.id} ${entry.title} ${entry.purpose} ${entry.tags.join(' ')}`.toLocaleLowerCase().includes(word)));
}
