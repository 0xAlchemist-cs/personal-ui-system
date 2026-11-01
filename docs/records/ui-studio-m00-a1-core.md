# M00 A1 — core and upstream button delivery

Date: 2026-11-01. Scope: supervised A1 only, based on accepted A0 `8b689fc`.
Branch: `codex/ui-studio-m00-core`; local delivery commit is reported in the
worker completion payload. This report is not M00 integration acceptance.

## Delivered behavior

The frozen `src/contracts.ts` and `fixture-manifest.json` remain unchanged.
Core has real implementations for all TrialCore methods and all six EditCommand
variants; no production stub or test double stands in for a core operation.

- Import accepts decoded unknown input, reports field paths, rejects unknown
  fields/components/props, missing source/page/child references, duplicate IDs,
  cycles, multiple parents, orphan nodes, invalid dimensions/colors and invalid
  Tabs keys. It follows the frozen manifest, preserves source snapshots and
  clones accepted data away from the caller.
- Commands produce a new document with revision + 1. They validate the change
  at the command boundary, without re-parsing the whole document internally.
  Props and style patches merge; edited values are cloned. Rendering/style
  resolution and serialization do not repeat import validation.
- Mobile/desktop/tablet style resolution merges only base + requested override.
  It does not clamp free coordinates or invent responsive layout. B owns the
  visible free-overflow warning/correction and mobile flow presentation.
- Move rejects page roots, self/descendant destinations and non-containers.
  Same-parent index means the list **after removal**. Cross-container and
  cross-page moves retain node/source IDs. Insert validates the target page,
  copies a new leaf source snapshot and generates an available local node ID.
  Reusing a source ID requires the same snapshot; internal layout IDs are not
  cart entries. Duplicate recursively copies a non-root subtree with fresh IDs;
  remove recursively removes it. Source snapshots stay available after removal.
- Only design data is serialized. Runtime/session fields are rejected at import;
  preview runtime state is outside the core. The frozen command union has no
  reset-override command; this delivery does not invent an extra public method.

The real React `M3ButtonPreview` now renders the extracted label-only medium
filled upstream M3 button subset with native disabled/click semantics and supplied
CSS style. [Vendor notes](../../showcase/experiments/canvas-adapter/src/vendor/README.md)
contain exact original file/blob inventory, retained source excerpts, changes,
license/NOTICE and the direct Editor/M3Node/Preview/tokens/prompt/Next coupling.
No dependency/config/lock change was needed or made; coordinator was notified
before implementation and confirmed baseline dependencies remain sufficient.

## Verification and evidence

Windows PowerShell; Node v22.23.4; npm 11.16.0. Commands were executed against
`showcase/experiments/canvas-adapter` with `--prefix` from repository root.
[Evidence directory](../../tests/manual/ui-studio/m00/a1/) includes raw logs.

| Check | Final result |
| --- | --- |
| `npm ci --prefix showcase/experiments/canvas-adapter` | exit 0; 116 packages, 0 reported vulnerabilities |
| `npm run typecheck --prefix showcase/experiments/canvas-adapter` | exit 0 |
| `npm run lint --prefix showcase/experiments/canvas-adapter` | exit 0 |
| `npm test --prefix showcase/experiments/canvas-adapter` | exit 0; 28 tests passed |
| `npm run test:contract --prefix showcase/experiments/canvas-adapter` | exit 0; same 28 tests, real core |
| `npm run build --prefix showcase/experiments/canvas-adapter` | exit 0; 18 modules; A0 shell build |
| Browser/device interactions/screenshots | not executed in A1; B/coordinator scope |

The first 25-test run, typecheck, lint and build passed before clean installation.
A subsequent check attempt was mistakenly launched while npm ci was replacing
node_modules; all five checks exited 1 with missing tool binaries. Those outputs
are retained as `initial-overlap-*.txt`; they do not represent code failures or
successful final checks. After observing npm ci exit 0, the entire final sequence
above ran serially and passed; final logs include explicit exit codes.

Unit coverage includes port wiring, JSON roundtrip, actual label/background
edits, import cloning, immutable edits, mobile isolation, container movement and
ordering, nested descendant rejection, insertion, recursive duplication/removal,
invalid command/reference/style/props cases, Tabs keys, runtime-field rejection,
conflicting source snapshots and SSR of the real extracted M3 boundary. The SSR
check confirms React markup and applied styling; it does not prove browser
interaction or visual fidelity. No test-double integration claim is made.

## Feasibility boundary and remaining work

A1 recommendation: **only reuse selected methods**, not the entire upstream editor.
Its closed Kind/Item model, rendering dispatch, geometry/theme and preview slots
require substantial replacement to host this document contract and arbitrary
React components. The extracted static button and measured geometry, separation
of saved/runtime state, accessible preview hit targets and deterministic layout/
prompt methods are useful bounded references. No Next migration or Puck/Craft
installation occurred. Full M00 decision remains the coordinator's responsibility.

M3 omissions are explicit: no icons, other variants/sizes, global shape scaling,
animated corners, press/ripple animation, screen navigation or upstream global
CSS/theme/i18n. Label-only fixed medium filled content is real extracted code;
it is not full M3Node behavior. Loading animation remains B's separate fixture.

Frontend `main.tsx` and `CanvasTrial.tsx` intentionally remain A0 shell files;
adapter, fixtures, UI, styles and B browser tests were not implemented/edited.
Per coordinator's latest message B1 is blocked by Orca `agent_unconfigured`;
this delivery does not resolve that blocker. Actual Ant Design/Tabs/dialog/
loading behavior, edit versus preview isolation, drag/resize mapping, two themes,
desktop/mobile layout, free overflow correction and screenshots are unverified.
No M00 pass, M01–M08 implementation, public asset maturity change or full-editor
reuse guarantee is claimed. Showcase/app tracked files, public Tokens, consumer
pilot and unrelated worktrees remain untouched; no remote Git operation or
branch/worktree cleanup is performed.

Installed direct versions verified with `npm ls --depth=0`: React/ReactDOM 19.3.1,
AntD 6.6.7, TypeScript 6.0.3, Vite 8.3.5, Vitest 5.0.5, Playwright 1.62.1,
plugin-react 6.1.2, oxlint 1.88.0, types/node 22.20.5 and types/react/react-dom
19.3.0. No browser, font, viewport or interaction-language results are claimed;
CLI local timezone is Asia/Shanghai and the unit/SSR fixtures use English labels.
