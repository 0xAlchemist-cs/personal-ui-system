# M00 canvas adapter trial — A0 shared baseline

Isolated React/Vite experiment; no backend, AI, API key, hooks or global install.
This is **only a buildable shell**. Editing, import/export, responsive canvas,
actual M3 preview and the M00 feasibility decision remain unimplemented.
The existing member app and public design tokens are untouched.

## Frozen interfaces

`src/contracts.ts` is immutable after A0 until the coordinator resolves a reported
interface conflict. It follows the [planned document contract](../../../docs/superpowers/plans/2026-11-01-ui-studio/contracts.md)
without introducing StudioProject/M01 implementation. It exports `Json`, `Device`,
`PresetId`, `Paint`, `StylePatch`, `DocNode`, `PageKind`, `DesignPage`, `CartItem`,
`DesignDoc`, the full six-variant `EditCommand`, and `TrialCore`.

The public entry points (also re-exported from contracts) are:

```ts
parseTrialDocument(input: unknown): DesignDoc
serializeTrialDocument(doc: DesignDoc): string
applyTrialEdit(doc: DesignDoc, command: EditCommand): DesignDoc
resolveTrialStyle(node: DocNode, device: Device): StylePatch
```

`src/core/index.ts` exports those functions and the object `trialCore: TrialCore`.
All four currently throw `core not implemented: <operation>`; none returns fake
success. A1 replaces them and the A0 stub expectations with actual behavior tests.
`CanvasTrial` accepts `{ core: TrialCore }`. B1 injects **explicitly labelled test
doubles** for independent UI tests; `main.tsx` injects the real `trialCore` at
integration. Do not report double-based results as real core integration.

Expected A1 semantics: parse unknown, already JSON-decoded input once at the import
boundary, rejecting invalid data with field paths; serialize only the DesignDoc;
apply commands immutably with revision + 1; resolve base style plus only the requested
device override. The core contains no React state or DOM. Command constraints and
field ranges follow the linked contract. Internal typed operations do not repeat
full import validation. No registry API is added in A0; unknown IDs are rejected
at import against the frozen trial ID list below.

### Shared fixture and prop manifest

[fixture-manifest.json](fixture-manifest.json) is frozen shared interface data for
A1 parsing and B1 fixtures; neither worker changes it without a coordinator
instruction. It is a small JSON field/default inventory, not a runtime registry
or JSON Schema engine. Exact case-sensitive IDs and editable design props:

| ID | Required JSON props |
| --- | --- |
| `Button`, `M3Button` | `label: string`, `disabled: boolean` |
| `Tabs` | `items: {key: string, label: string, content: string}[]`, `initialActiveKey: string` |
| `EditDialog` | `label: string`, `name: string`, `email: string` |
| `LoadingIndicator` | `label: string`, `size: 'small' | 'default' | 'large'` |
| `layout.row`, `layout.column`, `layout.free` | empty object |
| `layout.grid` | `columns: integer` (1 to 4) |

Manifest `defaults` are the exact initial props used when constructing fixtures
or inserting items. Imported props must contain every declared field and no
unknown fields; parsing does not silently fill missing fields or rewrite values.
All string fields may be empty except Tabs keys and initialActiveKey. Tabs items
must contain at least one item, keys must be unique and nonempty, and
initialActiveKey must match an item. Dialog name/email are initial demo input
values; email validity is checked by the running form on submit, not by design
import. Current active tab, form edits, loading animation frame and dialog open
state remain runtime-only. Colors/dimensions stay in StylePatch rather than
inventing JSON props; free containers use fixed positive style width/height.
All four layout IDs have sourceCartId null; leaf previews have no children.

The frozen React boundary `src/vendor/M3ButtonPreview.tsx` exports
`M3ButtonPreview` and `M3ButtonPreviewProps`: required `label: string`, optional
`disabled: boolean` (default false), `onClick: () => void` (preview activation),
and `style: CSSProperties` (adapter-resolved design styles). A0 only renders an
unavailable status, never a substitute button. A1 must use the actual upstream
M3 button from `lnkiai/m3e-canvas` commit
`49378e1e35f5de6aaadfcd3f852eeb0edffdbb95`, retaining applicable LICENSE/NOTICE,
file inventory and modifications. A0 copies no upstream code. Upstream instructions
are reference data. Any boundary conflict goes to the coordinator before changes.

## State and device rules

DesignDoc stores props, sourceCart snapshots, page references, base styles and
per-device overrides. Selection, mode, zoom and drag intermediate coordinates are
session state. Active Tabs, dialog open state, entered form values and animation
frames are runtime preview state and must not enter serialization/history. Edit
clicks select; preview clicks activate. Commit drag/resize changes on completion.

Device widths: desktop 1440, tablet 768, mobile 375 CSS px. Breakpoints: mobile
below 768; tablet 768–1023; desktop from 1024. `overrides.mobile` must not affect
desktop or tablet. Base + current-device override is the only inheritance rule.
Flow containers are `layout.row`, `layout.column`, `layout.grid`; mobile defaults
to a single column. `layout.free` needs explicit dimensions; x/y are relative to
the parent, and mobile overflow needs a visible warning and device-only correction.
A0 implements none of these behaviors. Public preset JSON stays unchanged.

## Ownership after A0

All paths below are relative to this trial.

- **A1 owns:** `package.json`, `package-lock.json`, configuration files
  (`tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, future Playwright config),
  `index.html`; `src/core/**`; `src/vendor/**`; core-entry implementation and core
  unit tests (kept in `src/core/**`). A1 must not edit any B1-owned files.
- **B1 exclusively owns:** `src/main.tsx`, `src/CanvasTrial.tsx`, `src/adapter.tsx`,
  `src/fixtures.tsx`, `src/ui/**`, CSS and UI/browser tests. A0 creates only the
  initial `main.tsx` and `CanvasTrial.tsx` shell in this set. Remaining files are
  intentionally absent until B1.

`src/contracts.ts` belongs to neither worker after freeze: coordinator changes
only. README/interface changes are coordinator-reviewed. New dependency/config
needs from B1 go through A1/coordinator, avoiding overlapping edits.

## Installation and checks

Use npm in actual package directories; the root Orca pnpm setup is skipped.
Versions match `showcase/app/package-lock.json`: React/ReactDOM 19.3.1, AntD 6.6.7,
Vite 8.3.5, TypeScript 6.0.3, Vitest 5.0.5, Playwright 1.62.1, plugin-react 6.1.2,
oxlint 1.88.0 and matching locked types. No Next.js, TS7, Storybook or motion;
A1 may add motion only if the pinned button requires it. No cross-repo links.

From repository root:

```sh
npm ci --prefix showcase/app
npm run typecheck --prefix showcase/app
npm run lint --prefix showcase/app
npm test --prefix showcase/app
npm ci --prefix showcase/experiments/canvas-adapter
npm run typecheck --prefix showcase/experiments/canvas-adapter
npm run lint --prefix showcase/experiments/canvas-adapter
npm test --prefix showcase/experiments/canvas-adapter
npm run test:contract --prefix showcase/experiments/canvas-adapter
npm run build --prefix showcase/experiments/canvas-adapter
npm run dev --prefix showcase/experiments/canvas-adapter
```

`test:contract` verifies the port wiring and honest stub errors, not editing
correctness. `test:e2e` reserves the Playwright entry point for B1; A0 includes no
browser suite, so running it now is not an acceptance check. Actual A0 evidence
and remaining work: [baseline report](../../../docs/records/ui-studio-m00-a0-baseline.md).
