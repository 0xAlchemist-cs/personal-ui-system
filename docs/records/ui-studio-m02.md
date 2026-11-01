# M02 — Real component gallery and dynamic previews

2026-11-01 · task `task_fff543275205` · dispatch `ctx_339f2a7271fe`.

## Use the gallery

Open Storybook → **Studio / 组件图库 / Gallery**. Search by name, purpose, ID or initial content; combine category and scene filters. Open a card to try the component, change its preset or design defaults, reset the runtime, and emit an add event. The Story displays the actual `{componentId, variantId, props}` event; M03 owns the future cart consumer.

Live review server: <http://127.0.0.1:6012/?path=/story/studio-gallery--gallery>. It is retained for coordinator acceptance. Reopen locally with `npm run storybook` from `showcase/app` (default port 6006). Default member application routes remain unchanged.

Stories: `studio-gallery--gallery`, `studio-gallery--detail`, `studio-gallery--broken-cover`, `studio-gallery--cover-capture`. Capture example: `/iframe.html?id=studio-gallery--cover-capture&viewMode=story&component=Hero&variant=default&preset=developer-editorial`.

## Delivered

- Exactly 36 public IDs, in the specified order: 16 primitives and 20 sections. `PUBLIC_COMPONENTS` and `CATALOG` exclude the four internal containers; `COMPONENTS` includes all 40 parseable definitions. Every entry has purpose, explicit editable fields, validated default/variant props, scenes, roles, supported presets, layout fields and an actual renderer. Static entries declare an empty interaction list.
- `registry.tsx` implements the frozen M01 `ComponentDefinition` without changing the kernel. External property parsing rejects missing, unknown, mistyped, invalid-enum and out-of-range fields. The catalog validates defaults once during initialization. Runtime rendering does not repeat boundary validation.
- `GalleryPage.tsx` provides AND filters, empty recovery, keyboard-operable cover cards, explicit cover failure and a working real-preview fallback. Only the selected detail mounts a live renderer. Closing returns focus to the originating card.
- `ComponentDetail.tsx` exposes initial design props separately from runtime state and emits copied design values. Switch, Tabs, slider, forms, member table/dialog, manual Hero carousel, Skeleton and automatic/manual Progress have real local state. Reset remounts the preview from the design defaults. Preview progress pauses when offscreen or the document is hidden; reduced motion disables its automatic advance and Skeleton shimmer. It remains manually operable.
- `StudioPreviewProvider.tsx` uses the existing resolver and `createAntdTheme` with all three existing presets. It scopes CSS variables and Ant Design themes locally, maps Progress to the preset accent, and preserves readable editorial link decoration. Both draft presets remain draft; the old Minimal SaaS validation remains limited to its existing member-page scope.
- 36 real 640×400 PNG covers in `showcase/app/public/studio-covers/`, plus 72 alternate-preset captures and 12 nine-up inspection sheets in [m02 evidence](../../tests/manual/ui-studio/m02/). No external artwork or generated concept images.

## Reuse and file ownership

New production files are limited to `showcase/app/src/features/studio/gallery/**` and `StudioPreviewProvider.tsx`. `MemberDemos.tsx` directly reuses `MemberFilters`, `MemberTable`, `EditMemberDialog`, `queryMembers`, `DEFAULT_QUERY` and the fixed 30-row member fixture. Dialog boundaries reuse `containDialogTab`. Existing members, theme resolver/mapping, document kernel, app entry, dependencies/configuration and public Token/Brief JSON were not edited.

Gallery-specific tests, Stories and executable capture/browser scripts live beside the gallery. Evidence and this report are the only other changes. No M03–M08 feature was implemented, and no fake cart count or account/backend submission was added.

## Source and capture provenance

Starting HEAD was clean `ee9bac0d19eba179ea190a3767338c721f9a63ac` on `codex/ui-studio-m00-core`.

Final renderer/capture source: **`64987c2c0d26cb81ae7b618ac881d0d7d50bd04f`**. The later evidence-delivery commit changes only the review helper, report and image/evidence files, not renderer behavior. Obtain the exact delivery SHA with `git log -1 --format=%H -- docs/records/ui-studio-m02.md`; it is also sent to the coordinator.

[`provenance.json`](../../showcase/app/public/studio-covers/provenance.json) records each component ID, default variant, preset, actual props, source commit, viewport, fixed demo-data source and output location. Capture environment: Windows, Node v22.23.4, Chrome 156.0.8078.74, DPR 1, 640×400 CSS px, zh-CN, UTC, reduced motion. `PreviewStage` and the registry renderer are shared by details and cover capture. Cover-only magnification improves primitive readability; the wide member table is a cropped/scaled thumbnail, while detail uses its full scrollable implementation.

An initial capture invocation followed a failed relative-path `git add`, so its old-HEAD provenance was invalid and was discarded. The capture helper now rejects both tracked and untracked Studio changes. Final 108 captures were regenerated from the committed source above after visual fixes. Only this final provenance is delivered.

The first browser helper also resolved its evidence directory one level above the worktree. Its two failure files were copied into this task's evidence and the originals removed; the helper path was corrected before later runs. Empty parent directories may remain outside the worktree because the final empty-directory cleanup command was denied by execution policy; no task files remain there.

## Checks actually executed

Existing dependencies were reused: React 19.3.1, Ant Design 6.6.7, Vite 8.3.5, Storybook 10.6.3, Vitest 5.0.5 and Playwright 1.62.1. AntD APIs and demos were queried through the project official CLI Skill for the pinned version. The CLI advertised an update, but no global upgrade was performed because this dispatch prohibits global changes.

Commands below ran from `showcase/app` unless stated otherwise. This is a local implementation handoff: no remote CI, push or PR was run.

| Command | Exit and evidence |
| --- | --- |
| `npm test -- src/features/studio/gallery/registry.test.ts` | Initial exit 1, 3 passed / 1 failed: search did not include useful initial content. Search indexing was corrected; targeted rerun exit 0, **4 tests passed**. Tests cover full inventory, all variants/renderers/import roundtrips, strict prop semantics and AND filtering. |
| `node src/features/studio/gallery/browser-check.mjs` | Initial failures retained in the evidence directory; final exit 0. [browser-results.json](../../tests/manual/ui-studio/m02/browser-results.json) lists the seven completed behavior groups and empty page-error list. |
| `npm run lint` | Exit 0 on implemented gallery source. |
| `npm run build` | Exit 0; includes `npm run typecheck` exit 0; 1507 transformed modules. Existing application chunk-size warning retained. App entry graph remains unchanged. |
| `npm run typecheck` | Initial development run exit 1 for local nullability/type inference and a wrong Slider ARIA prop; corrected using installed declarations. Final source check after the visual theme fix exit 0. |
| `antd lint ./showcase/app/src/features/studio/gallery --format json` (root) | Exit 0, zero issues. |
| `antd lint ./showcase/app/src/features/studio/StudioPreviewProvider.tsx --format json` (root) | First reported deprecated `autoInsertSpaceInButton`; replaced with `button={{ autoInsertSpace: false }}`. Targeted rerun exit 0, zero issues. |
| `node src/features/studio/gallery/capture-covers.mjs` | Final exit 0; **36 public covers / 108 total style captures**, no page errors, source SHA above. |
| `node src/features/studio/gallery/review-render.mjs` | Exit 0; final cover-loaded gallery screenshots at 375/768/1440, keyboard focus screenshots for each preset and backward Tab wrap. [style-focus.json](../../tests/manual/ui-studio/m02/style-focus.json) records 2px solid focus outlines in each style. |
| `npm run build-storybook` | Exit 0 on final renderer and covers; **1555 transformed modules**. Gallery bundle produced, cover assets present in `storybook-static/studio-covers`. Chunk-size and plugin-timing warnings are non-failing. |

The accepted M01 140 tests and unchanged old member browser suite were **not rerun**. No installation, full regression matrix, pixel baseline or extra review chain was added.

## Browser and visual findings

The focused browser run exercised combined filters and empty recovery; Enter/Escape and focus return; actual emitted design props after runtime changes; reset; Tabs; slider keyboard adjustment; reduced-motion/manual progress; automatic progress and offscreen pause; manual Hero carousel; Skeleton completion; reused member dialog save/focus return; login error/success; reused table sorting, paging and filtering; broken-cover fallback; and no global overflow at 375/768/1440 for gallery and wide-table detail.

Actual screenshot inspection covered all 36 items across all three presets using `covers-{preset}-{1..4}.png`, plus full-size representative details and final gallery screenshots. Findings repaired before delivery:

1. Primitive thumbnails were initially too small; capture-only magnification makes their labels readable. Tag initially stretched across its flex column; it now hugs its label.
2. `animation: none` prevented the reused nested dialog from finishing its close lifecycle under reduced motion. The rule now uses a one-iteration .01ms duration, retaining the animation-end event. The original [browser-failure-dialog.json](../../tests/manual/ui-studio/m02/browser-failure-dialog.json) and [failure screenshot](../../tests/manual/ui-studio/m02/browser-failure.png) remain; the final browser run passed save/close/focus return.
3. Dark Progress initially retained default blue; its component token now uses the shared preset accent. Editorial links are underlined.
4. Initial browser harness selectors incorrectly assumed an English close label and ignored AntD two-character spacing; those harness failures are retained separately. The provider now disables automatic Chinese button spacing using the current API. A first focus screenshot used mouse modality; the final screenshots use real Tab/Shift+Tab and show visible focus for every preset.

The gallery uses static covers rather than 36 mounted demos. Section covers retain purposeful hierarchy and fixed, clearly identified demonstration content; StatsOverview computes 30/20/10 directly from the fixture rather than inventing business metrics. Mobile uses one gallery column, wrapping filters and a locally scrollable member table. Tall details intentionally scroll vertically.

## Acceptance and next owner

M02 implementation, focused checks, cover generation and implementer visual inspection are complete. The coordinator owns final independent visual/source acceptance using the retained 6012 server and this evidence. Chrome/Windows evidence is not a cross-browser guarantee; no remote CI result or screen-reader audit is claimed.

Next dependency-table module after acceptance is **M03 — cart and editable page grouping**. Its consumer can import `GalleryPage`, receive `GallerySelection`, and use `COMPONENTS` / `getDefinition` without changing M01. Runtime preview state is not part of the event or saved props. Retain this branch/worktree; no merge, push, cleanup or further module work is included.
