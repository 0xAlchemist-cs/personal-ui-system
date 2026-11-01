# M00 A4 — independent local core closeout

Date: 2026-11-01. Assigned task: `task_5340b46a7d29`, dispatch
`ctx_1e3ae163c851`. Initial HEAD was exactly
`71ea5d7dc232ca6b5f26baf4516aab206a5a78cb`, branch
`codex/ui-studio-m00-core`, with a clean tracked/untracked status.
The final delivery SHA is reported in the required Orca completion payload;
`git log -1 --format=%H -- docs/records/ui-studio-m00-a4-core-closeout.md`
also identifies the local closeout commit.

## Conclusion and correction

The M00 local document/command/serialization core was already implemented.
Independent inspection found one concrete insert defect: two valid source
snapshots with identical JSON values but different object field order were
rejected as conflicting, because equality used JSON.stringify output.
For example, importing a Button source with props `{label: 'Save', disabled:
false}` then inserting the same source with props `{disabled: false, label:
'Save'}` failed at `command.insert.item.id`.

The insert branch now compares JSON values recursively, ignoring object field
order while preserving array order and exact primitive values. This comparison
is local to source reuse. CartItem validation still runs once at the command
boundary; no full-document revalidation, canonical serialization, new interface,
dependency or registry was introduced. Different variant IDs, nested Tabs content
and tab ordering still conflict. Successful reuse keeps one source snapshot,
creates the new node, increments revision, preserves input and roundtrips.

Two regression tests were added to the existing real-core suite. The
[pre-fix run](../../tests/manual/ui-studio/m00/a4/regression-before-fix.txt)
exited 1 with exactly 2 failed and 49 passed; both failures were the source
conflict error above. The log includes PowerShell's native stderr formatting.
After the fix, all 51 pass, including the unchanged original 49.

## Requirement inspection

Read the project entry instructions, frontend control document, master plan,
UI Studio outline, M00 specification, requirements/contracts/acceptance, frozen
trial README/contracts/manifest, historical A1/A2/A3 reports and actual core/tests.
The trial README's A0 stub descriptions are historical: the current source is
the authority for implemented core behavior; this task does not rewrite frozen
or historical documents.

| Area | Independently inspected behavior and evidence |
| --- | --- |
| Parse boundary | Accepts decoded unknown input, checks known fields/components/props, typed enums, ranges/paints, source references, pages, root containers, child ownership, cycles and orphans; field-path errors and cloned accepted input. Existing tests cover representative invalid imports and A2 enum cases. |
| Serialize | JSON.stringify of the typed DesignDoc only; roundtrip tests preserve source snapshots, page references, nodes, styles and overrides. Runtime/session fields are rejected on import; runtime state is owned outside core. |
| Style resolution | Base plus requested device only; mobile isolation tested against desktop/tablet. No hidden cross-device inheritance or geometry clamping. |
| set-props | Merges and validates resulting manifest props once, clones values, rejects unknown runtime props and invalid Tabs/loading values. |
| set-style | Validates patch/device and resulting fixed/free dimensions, clones edited node, preserves other device overrides. |
| move | Checks target container, page-root and descendant constraints, valid insertion index; same-parent index uses list after removal. Moves preserve source/node identity. |
| insert | Checks target page ownership and CartItem, copies a new source or compares existing snapshot values, generates available node ID, validates index. This is the only production change. |
| remove | Rejects page-root deletion, removes subtree and parent reference immutably; retains source snapshots. |
| duplicate | Rejects page roots, copies subtree with available fresh node IDs, retains source references and inserts beside original. |
| Immutable command history input | Commands return a new DesignDoc and revision + 1; original input preservation and edited-document parse/serialize checks are exercised. The core supplies commands, not a UI undo stack. |

No additional missing behavior within the assigned frozen M00 interfaces was
confirmed. Internal methods rely on an already parsed DesignDoc and typed command
envelope; this task does not add a second unknown-input command parser or repeat
document validation in serialization/rendering.

## Actual verification

Windows PowerShell, Node v22.23.4, npm 11.16.0, timezone Asia/Shanghai.
Installed dependencies already existed; no installation was repeated. Direct
versions observed: React/ReactDOM 19.3.1, AntD 6.6.7, TypeScript 6.0.3, Vite
8.3.5, Vitest 5.0.5, Playwright 1.62.1, plugin-react 6.1.2, oxlint 1.88.0,
types/node 22.20.5 and types/react/react-dom 19.3.0.

Commands ran serially from this worktree root, after dependencies were available.
Each raw log includes the actual process exit code. These are fresh A4 results.

| Command | Result | Log |
| --- | --- | --- |
| `npm.cmd run typecheck --prefix showcase/experiments/canvas-adapter` | exit 0 | [typecheck](../../tests/manual/ui-studio/m00/a4/typecheck.txt) |
| `npm.cmd run lint --prefix showcase/experiments/canvas-adapter` | exit 0, 0 warnings/errors | [lint](../../tests/manual/ui-studio/m00/a4/lint.txt) |
| `npm.cmd run test --prefix showcase/experiments/canvas-adapter` | exit 0, 1 file, 51 passed | [test](../../tests/manual/ui-studio/m00/a4/test.txt) |
| `npm.cmd run test:contract --prefix showcase/experiments/canvas-adapter` | exit 0, same 51 real-core tests | [contract](../../tests/manual/ui-studio/m00/a4/test-contract.txt) |
| `npm.cmd run build --prefix showcase/experiments/canvas-adapter` | exit 0, 18 modules; A0 shell build only | [build](../../tests/manual/ui-studio/m00/a4/build.txt) |
| Existing quality check with this worktree as `--root` | exit 0; syntax, links, Briefs and Token graph | [quality](../../tests/manual/ui-studio/m00/a4/quality.txt) |

Quality command: `npm.cmd run check --prefix` the existing installed
`p02-t5/tools/quality` directory, followed by `-- --root` this worktree. The raw
log records full paths and counts. No checker or quality configuration changed.

## Delivery scope and remaining work

Exact changed paths: `showcase/experiments/canvas-adapter/src/core/index.ts`,
`showcase/experiments/canvas-adapter/src/core/contract-smoke.test.ts`, this report,
and seven logs under `tests/manual/ui-studio/m00/a4/`:
`regression-before-fix.txt`, `typecheck.txt`, `lint.txt`, `test.txt`,
`test-contract.txt`, `build.txt`, `quality.txt`.

Read-only inspection of the newer UI-worktree reports established that the
coordinator previously tested a fixed combination of core 71ea5d7 and UI b87231c
with 14 passing Chromium checks. Those are historical coordinator results, not
new A4 browser execution. This worktree still contains the A0 frontend shell;
its build provides no integrated UI acceptance. The coordinator must inspect
this diff and rerun its real snapshot integration against the changed core.

The trial remains a bounded M00 experiment: no server/API, persistence, general
registry, undo system, gallery, cart UI, candidate generation or M01–M08 work.
Free-layout overflow warnings, responsive presentation, actual React interactions
and runtime reset are adapter/UI responsibilities; no new browser, viewport,
font, screenshot or performance claim is made here. No public assets or maturity
levels were promoted. Frozen interfaces, packages/locks/configs, vendor, UI,
showcase/app, original reports, public Tokens and other worktrees were untouched.
Only assigned files are locally committed; no push, PR, merge/cherry-pick/rebase,
branch/worktree/session cleanup, global configuration change or helper agent.
