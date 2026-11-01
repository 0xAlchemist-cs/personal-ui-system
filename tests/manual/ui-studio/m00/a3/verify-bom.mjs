import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

// Run from the repository root. Read original bytes directly from Git history.
const originalCommit = 'c99f5155e4e086ce87e5157379477be104b8ecf7';
const file = 'tests/manual/ui-studio/m00/a0/environment.json';
const originalBlob = execFileSync('git', ['show', `${originalCommit}:${file}`]);
// A0's existing working copy had CRLF; the stored Git blob has LF.
const original = Buffer.from(originalBlob.toString('utf8').replace(/\r?\n/g, '\r\n'));
const resulting = readFileSync(file);
assert.equal(original.subarray(0, 3).toString('hex'), 'efbbbf');
assert.ok(resulting.equals(original.subarray(3)));
assert.deepEqual(
  JSON.parse(original.subarray(3).toString('utf8')),
  JSON.parse(resulting.toString('utf8')),
);
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
console.log(JSON.stringify({
  file,
  originalCommit,
  originalGitBlobBytes: originalBlob.length,
  originalGitBlobSHA256: sha256(originalBlob),
  resultingGitBlobBytes: originalBlob.length - 3,
  resultingGitBlobSHA256: sha256(originalBlob.subarray(3)),
  workingCopyLineEndings: 'CRLF preserved; Git stores LF',
  originalBytes: original.length,
  resultingBytes: resulting.length,
  originalSHA256: sha256(original),
  resultingSHA256: sha256(resulting),
  removedHex: original.subarray(0, 3).toString('hex'),
  remainingBytesIdentical: true,
  semanticEquality: true,
}, null, 2));
