import { constants } from 'node:fs';
import { copyFileSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const app = fileURLToPath(new URL('..', import.meta.url));
const previous = join(app, 'dist-s03', 'ui-studio');
const candidate = join(app, process.argv[2] ?? 'dist-local-acceptance', 'ui-studio');

function addFile(source, destination) {
  try { copyFileSync(source, destination, constants.COPYFILE_EXCL); }
  catch (error) {
    if (error.code !== 'EEXIST' || !readFileSync(source).equals(readFileSync(destination))) throw error;
  }
}

// Both versions use the same /ui-studio/ URL prefix and browser database, on the test port only.
readFileSync(join(candidate, 'index.html'));
for (const entry of readdirSync(join(previous, 'assets'), { withFileTypes: true })) {
  if (entry.isFile()) addFile(join(previous, 'assets', entry.name), join(candidate, 'assets', entry.name));
}
addFile(join(previous, 'index.html'), join(candidate, 'index-acceptance-previous.html'));
