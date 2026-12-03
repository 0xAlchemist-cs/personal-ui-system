import { copyFileSync } from 'node:fs';

copyFileSync(
  new URL('../../../tools/ui-studio-project-backup.html', import.meta.url),
  new URL('../dist-phase05/ui-studio/project-backup.html', import.meta.url),
);
