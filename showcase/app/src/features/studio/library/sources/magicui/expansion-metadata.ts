import type { EffectEntry } from '../../catalog';
import type { EffectId } from '../../contracts';
import { magicuiSource } from './metadata';
import facts from './expansion-facts.json' with { type: 'json' };
import b1bFacts from './expansion-b1b-facts.json' with { type: 'json' };
import b2aFacts from './expansion-b2a-facts.json' with { type: 'json' };
import b2bFacts from './expansion-b2b-facts.json' with { type: 'json' };
import b2cFacts from './expansion-b2c-facts.json' with { type: 'json' };
import b3aFacts from './expansion-b3a-facts.json' with { type: 'json' };
import b3bFacts from './expansion-b3b-facts.json' with { type: 'json' };
import b3cFacts from './expansion-b3c-facts.json' with { type: 'json' };
import support from './prompt-support.json' with { type: 'json' };
import type { ComponentPromptFacts } from '../../prompt';

const allFacts: ((typeof facts)[number] & { dependencies?: EffectEntry['dependencies'] })[] = [...facts, ...b1bFacts, ...b2aFacts, ...b2bFacts, ...b2cFacts, ...b3aFacts, ...b3bFacts, ...b3cFacts];
const reviewedIds = new Set([...b2bFacts, ...b2cFacts, ...b3aFacts, ...b3bFacts, ...b3cFacts].map(entry => entry.id));
const componentSupport: Record<string, ComponentPromptFacts['supportFiles']> = support.components;
export const expansionEntries: readonly EffectEntry[] = allFacts.map(({ files, ...entry }) => ({
  ...entry,
  id: entry.id as EffectId,
  category: entry.category as EffectEntry['category'],
  source: { ...magicuiSource, files },
  ...(reviewedIds.has(entry.id) ? { supportFiles: [
    ...(entry.sampleUsage.includes("from './use-reduced-motion'") ? [support.shared.hook] : []),
    ...(files.includes('apps/www/lib/utils.ts') ? [support.shared.cn] : []),
    ...(componentSupport[entry.id] ?? []),
  ] } : {}),
  dependencies: entry.dependencies ?? [
    { name: 'react 19.3.1 / react-dom 19.3.1', usage: '本地独立预览；保持目标框架与已有组件，不迁移到 Next。' },
    { name: 'clsx 2.1.1 / tailwind-merge 3.3.1', usage: '复用来源目录 cn 小工具。' },
    { name: 'Tailwind 4.1.13', usage: '仅子文档加载；registry 动画见 sources/magicui/expansion.css，不能只复制 TSX。' },
    ...(entry.id === 'magicui/rainbow-button' ? [{ name: '@radix-ui/react-slot 1.2.3 / class-variance-authority 0.7.1', usage: '来源 RainbowButton 的 Slot 与变体样式闭包。' }] : []),
  ],
}));
