# M01 - Design document and editing commands

2026-11-01. Initial task: task_cf9abba5a206 / ctx_84ac3112faf2.
Initial implementation commit: `49006d870eef75aac58958b2447042f9bb884f68` on `codex/ui-studio-m00-core`, following base `2cecff1fa159c1ad56b5aeff87009034e21845fb`.

This readable report was reconstructed during the M01 review correction from the implementation and original logs. The damaged original text is preserved in [original-report-corrupt.txt](../../tests/manual/ui-studio/m01-review/original-report-corrupt.txt). Current correction and verification results are in [M01 review fix](ui-studio-m01-review-fix.md); the counts below describe the initial implementation, not the correction.

## Delivered document API

The implementation lives in `showcase/app/src/features/studio/document/`:

- `types.ts`: serializable project/document types, ComponentDefinition registry interface and EditCommand union.
- `project.ts`: createProject empty defaults and parseProject external import boundary.
- `validation.ts`: JSON, field, registry, props/variant, source snapshot, style and graph validation shared by the import boundary.
- `studio-project.schema.json`: static Draft 2020-12 structure for the separate Studio project 1.0 format; existing UI Brief 1.0 stays unchanged.
- `commands.ts`: immutable applyEdit, revision increment, subtree move/insert/remove/duplicate and session history through createHistory/execute/undo/redo.
- `styles.ts`: base style plus the selected device override, without inheritance from another device.
- `project.test.ts`, `commands.test.ts`, `test-fixtures.ts`: behavior tests and a minimal registry fixture, independent of future M02 gallery code.

Documents retain their own sourceCart snapshots independently of the mutable global cart and page plan. sourceVariantId may reference an older candidate. Editing rejects root removal/movement, descendant cycles and non-container targets; duplicate allocates fresh subtree IDs. History retains the latest 100 commands, and a new command clears redo. Source snapshot equality ignores object key order while retaining array order.

## Initial verification evidence

Environment recorded for the initial run: Windows PowerShell, Node v22.23.4, npm 11.16.0, Asia/Shanghai. Existing installed dependencies were used: React 19.3.1, Ant Design 6.6.7, TypeScript 6.0.3, Vite 8.3.5 and Vitest 5.0.5.

Logs remain in [m01](../../tests/manual/ui-studio/m01/). Commands ran from this worktree root.

| Command | Exit / result | Original log |
| --- | --- | --- |
| `npm.cmd run test --prefix showcase/app -- src/features/studio/document` | 0; 2 files, 33 tests passed | focused-test.txt |
| `npm.cmd run typecheck --prefix showcase/app` | 0 | typecheck.txt |
| `npm.cmd run lint --prefix showcase/app` | 0 | lint.txt |
| `npm.cmd run test --prefix showcase/app` | 0; 5 files, 111 tests passed | test.txt |
| `npm.cmd run build --prefix showcase/app` | 0; included typecheck; large-chunk warning | build.txt |
| `npm.cmd run check --prefix <quality> -- --root <worktree>` | 0; 92 Markdown, 95 JSON, 5 YAML, 3 Brief, 3 presets, 796 links | quality.txt |
| `node tests/manual/ui-studio/m01/schema-check.mjs <quality>` | 0; strict Draft 2020-12 compilation, empty project accepted, 3 invalid shapes rejected | schema-check.txt |

The quality tool location used by that run is recorded in quality.txt. The angle-bracket arguments above describe that historical invocation, not commands to paste literally.

Initial typecheck attempts failed with TS2322 in test-fixtures.ts: the conditional props expression inferred optional undefined properties incompatible with Record<string, Json>. Both `typecheck-initial.txt` and `typecheck-fixture-inference.txt` record exit 2; `build-initial.txt` records the same type error and exit 2. The initial implementation typed fixture props as a JSON record, then obtained the successful results above.

The original tests covered version and registry errors with field paths, IDs and assignments, source snapshots, graph references, styles and device ranges; commands covered immutable updates, subtree behavior, device isolation and history. Independent review subsequently found that project.presetId and planned-page kind accepted arrays through String coercion despite the static schema rejecting them. See the review correction report for the preserved failing probe and repair.

## Acceptance boundary

M01 supplies data and commands, not a new UI. Browser/viewport/font checks, Storybook, CI and later gallery/editor/export journeys were not executed as part of this module. Existing M00 experiment and older phase evidence retain their original scope. Public Tokens, Briefs, plans and later M02-M08 implementation were not part of this correction.
