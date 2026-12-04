import type { SourceRef } from '../../contracts';

export const magicuiSource = {
  repository: 'https://github.com/magicuidesign/magicui',
  commit: '37ce829f18dd7d0a7219531a4249b664419933ea',
  license: 'MIT',
  licenseUrl: 'https://github.com/magicuidesign/magicui/blob/37ce829f18dd7d0a7219531a4249b664419933ea/LICENSE.md',
} satisfies Omit<SourceRef, 'files'>;

// Pure preview facts, not a second progress registry or an S02 gallery catalog.
export const previewComponents = {
  'magicui/aurora-text': {
    title: 'Aurora Text', subtitle: '让标题流动起来。',
    file: 'apps/www/registry/magicui/aurora-text.tsx', demo: 'apps/www/registry/example/aurora-text-demo.tsx',
  },
  'magicui/magic-card': {
    title: 'Magic Card', subtitle: '把光感交给你的指针。',
    file: 'apps/www/registry/magicui/magic-card.tsx', demo: 'apps/www/registry/example/magic-card-demo.tsx',
  },
  'magicui/confetti': {
    title: 'Confetti', subtitle: '给完成的那一刻一点仪式感。',
    file: 'apps/www/registry/magicui/confetti.tsx', demo: 'apps/www/registry/example/confetti-demo.tsx',
  },
} as const;
