# M00 A0 shared baseline

Date: 2026-11-01. Worker A, task `task_991b52b6ff27`, dispatch
`ctx_f8235226e869`. Base inspected: `90a3ff389772aa4556dce18b45f6004239e9830a`;
branch `codex/ui-studio-m00-core`. Scope is A0 only, not completed M00 or M01–M08.
Delivery commit SHA is returned in the worker completion message (this report is
part of that commit). Worktree and terminal are retained for coordinator review.

## Delivered

Created [isolated trial](../../showcase/experiments/canvas-adapter/README.md) with
exact npm dependencies, lock, Vite/TS/Vitest config and a minimal React shell.
Reused compatible versions from the existing app, without modifying its files,
lock, entry or dependencies. No backend, root install, global installs, hooks,
Next.js, TS7, motion, API keys or upstream source copying.

Frozen `src/contracts.ts` matches the planned DesignDoc/DocNode/StylePatch/Device
and all six EditCommand variants. It exports a synchronous injectable TrialCore
and the four named entry functions. SHA256:
`3AA269CAEC39C27400E86EB55631FB0044EEB4946C03953B04BF35168EF1A6F2`.
Coordinator must resolve conflicts before changing this file.

`src/core/index.ts` implements only the seam: all operations throw explicit
`core not implemented: <operation>` errors. The labelled shell accepts TrialCore
through props. `src/vendor/M3ButtonPreview.tsx` freezes label/disabled/onClick/style
props but renders an unavailable status. It does not claim an actual M3 component.
The trial README specifies exact APIs, state separation, responsive semantics,
two exclusive ownership sets and testing commands for A1/B1.

Coordinator follow-up `msg_07ee17f138cf` arrived after the first local commit but
before settlement. Added a frozen `fixture-manifest.json` with nine case-sensitive
component IDs, exact editable JSON fields and initial defaults; README specifies
required fields, import behavior and runtime-only values. This is shared
interface data, not a runtime registry; contracts.ts remains unchanged. The
manifest and local Markdown links were checked before the final local commit.

## Environment and actual checks

Windows NT 10.0.26100, Node **v22.23.4**, npm **11.16.0**, host culture en-IE,
China Standard Time. Browser check: Playwright 1.62.1, Chromium **151.0.7922.34**,
headless, locale en-GB, Asia/Shanghai, deviceScaleFactor 1, reduced motion,
default browser serif font (no downloaded fonts). It checks only A0 shell output.
Runtime details and contract hash are in [environment.json](../../tests/manual/ui-studio/m00/a0/environment.json).

Direct versions: React/ReactDOM 19.3.1; antd 6.6.7; Vite 8.3.5; TypeScript 6.0.3;
Vitest 5.0.5; @playwright/test 1.62.1; @vitejs/plugin-react 6.1.2; oxlint 1.88.0;
@types/node 22.20.5; @types/react and @types/react-dom 19.3.0.

Commands ran from repository root, in the order shown within each package.
Evidence directory: [a0](../../tests/manual/ui-studio/m00/a0/).

| Actual command | Exit | Evidence/result |
| --- | --- | --- |
| `node --version` / `npm --version` | 0 / 0 | environment.json |
| `npm ci --prefix showcase/app` | 0 | app-install.txt; 249 packages installed |
| `npm run typecheck --prefix showcase/app` | 0 | app-typecheck.txt |
| `npm run lint --prefix showcase/app` | 0 | app-lint.txt |
| `npm run test --prefix showcase/app` | 0 | app-test.txt; 3 files, 78 tests passed |
| `npm install --package-lock-only --prefix showcase/experiments/canvas-adapter` | 0 | trial-lock.txt |
| `npm ci --prefix showcase/experiments/canvas-adapter` | 0 | trial-install.txt; 116 packages installed |
| `npm run typecheck --prefix showcase/experiments/canvas-adapter` | 0 | trial-typecheck.txt |
| `npm run lint --prefix showcase/experiments/canvas-adapter` | 0 | trial-lint.txt |
| `npm run test --prefix showcase/experiments/canvas-adapter` | 0 | trial-test.txt; 2 contract smoke tests passed |
| `npm run test:contract --prefix showcase/experiments/canvas-adapter` | 0 | trial-test-contract.txt; same 2 tests, explicit targeted check |
| `npm run build --prefix showcase/experiments/canvas-adapter` | 0 | trial-build.txt; includes typecheck |
| `node tests/manual/ui-studio/m00/a0/render-smoke.mjs` | 0 | render-smoke.txt; all three viewports passed |
| `git diff --exit-code -- showcase/app` | 0 | No tracked app changes |

Initial app typecheck/lint/test attempts incorrectly ran while npm ci was still
in progress; each exited 1 because tsc/oxlint/vitest were unavailable. Preserved
as `app-typecheck-initial.txt`, `app-lint-initial.txt`, `app-test-initial.txt`;
reported immediately via escalation `msg_1414c86ba945`, acknowledged coordinator
instruction `msg_bca11480ed5b`, then waited for install success and reran the
checks sequentially. Final results above are the post-install baseline; no app
source/lock changes were used to hide failures. Missing @playwright/test is not
reproduced after clean npm ci in this worktree.

App install reported 4 moderate audit findings and an allow-scripts warning for
esbuild 0.28.2; install nevertheless exited 0. No audit fix or approval command
was run. Trial install reported zero audit findings. Raw evidence retains output.

Shell render check asserts visible baseline/unavailable text, no page errors and
no horizontal overflow at 1440×900, 768×1024 and 375×812. Diagnostic screenshots:
[desktop](../../tests/manual/ui-studio/m00/a0/shell-1440.png),
[tablet](../../tests/manual/ui-studio/m00/a0/shell-768.png),
[mobile](../../tests/manual/ui-studio/m00/a0/shell-375.png).
Mobile screenshot was visually inspected: plain readable heading and pending
integration notice. These are neither style validation nor pixel baselines.

## Remaining work and limits

A1 must implement import boundary validation, serialization, immutable command
behavior, style resolution, real core tests and pinned upstream M3 button with
license/NOTICE inventory. No upstream code was fetched/copied for A0; its fixed
commit remains `49378e1e35f5de6aaadfcd3f852eeb0edffdbb95`. No conclusion about
upstream suitability, actual dependency coupling or license review is claimed.

B1 must implement adapters, fixtures, UI, real previews and browser behaviors.
Design edits/runtime separation, dual styles, Tabs/dialog/progress, drag/resize,
mobile free-layout correction and serialization round trips remain **not run /
not implemented**. A0 test doubles may be used only when labelled. No M00
feasibility decision or promotion to M01 is authorized by this baseline.

Existing app build/Storybook/e2e, quality tools, new UI behavior suite, keyboard
and 200% zoom acceptance were not run: this task requested baseline
typecheck/lint/unit checks and the isolated shell. No push, PR, merge, worktree
cleanup or terminal closure occurs.
