# M00 A2 — enum boundary review correction

Date: 2026-11-01. Branch: `codex/ui-studio-m00-core`; accepted A1 base:
`27a1f8cd68907feedc15d4a40316e469555ebe33`. The final local commit SHA is
reported in the worker completion payload. This is a targeted core correction,
not M00 acceptance.

## Correction and scope

The review repro identified a real decoded-JSON boundary defect: `String(value)`
converted single-element arrays into valid preset IDs, page kinds and loading
sizes. Those three checks now require `typeof value === 'string'` and exact
membership in the existing allowed values. The shared LoadingIndicator prop
validator covers source snapshots, node imports, and the set-props command.
No new abstraction, dependency, public method or internal full-document
revalidation was introduced; all six commands retain their existing code.

Inspection of every `String(...)` occurrence in core found one additional use:
Tabs initialActiveKey matching. That check now matches a real string directly.
The later string-field check already rejected arrays before this correction;
this removes coercion without expanding the accepted input set. Style enums
and the set-style device check already compare original values exactly. Numeric
range checks first require integer/number values and are outside this defect.

The existing core tests were extended with 21 cases (28 to 49 total): decoded
array/nested-array/empty-array, null, boolean, numeric, object and invalid-string
options; LoadingIndicator validation at source, node and command boundaries;
unchanged input after rejected commands; and preservation of all three presets,
six page kinds and three loading sizes. Valid loading edits change the value,
increment revision and roundtrip while preserving the input. The existing Tabs
test now also rejects array keys at import and set-props. Existing tests continue
to exercise all six commands.

Only `src/core/parse.ts`, `src/core/contract-smoke.test.ts`, this report and the
A2 evidence directory changed. Frozen README/contracts/manifest, packages,
configs, lockfiles, UI, vendor, showcase/app and public design assets were not
edited. No other worktree was edited; the coordinator repro was executed from
its existing path without modification. No npm installation was needed.

## Verification

Commands ran from repository root with existing installed dependencies. Raw
logs, each with an explicit process exit code, are in
[A2 evidence](../../tests/manual/ui-studio/m00/a2/).

| Check | Actual result | Evidence |
| --- | --- | --- |
| New regression tests before production fix | exit 1; 4 failed, 45 passed, 49 total (expected reproduction) | [red run](../../tests/manual/ui-studio/m00/a2/regression-before-fix.txt) |
| `npm run typecheck --prefix showcase/experiments/canvas-adapter` | exit 0 | [typecheck](../../tests/manual/ui-studio/m00/a2/typecheck.txt) |
| `npm run lint --prefix showcase/experiments/canvas-adapter` | exit 0 | [lint](../../tests/manual/ui-studio/m00/a2/lint.txt) |
| `npm run test --prefix showcase/experiments/canvas-adapter` | exit 0; 1 file, 49 passed | [test](../../tests/manual/ui-studio/m00/a2/test.txt) |
| `npm run build --prefix showcase/experiments/canvas-adapter` | exit 0; 18 modules, existing A0 shell | [build](../../tests/manual/ui-studio/m00/a2/build.txt) |
| `node ../ui-studio-m00-acceptance-20261101/import-enum-repro.mjs` | exit 0; all 3 rejected with field paths, invalid inputs accepted 0/3 | [repro](../../tests/manual/ui-studio/m00/a2/coordinator-repro.txt) |

The four required checks ran serially and their actual exits were observed.
`test:contract` was not repeated because it targets the same sole test file.
No browser/device or UI integration validation is claimed for this core fix.

## Remaining boundary

Coordinator independent review/rerun on the final commit remains pending.
B1 remains blocked by Orca/ZCode agent recognition. This work does not resolve
that blocker or establish M00 pass, browser acceptance, public asset promotion,
or any later Studio milestone. No push, PR, merge, branch/worktree cleanup or
global configuration change was performed.
