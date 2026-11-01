# M01 review correction - strict string enums and readable history

2026-11-01. Task `task_787bc38d96d3`, dispatch `ctx_1fe5de30e148`.
Reviewed base: `49006d870eef75aac58958b2447042f9bb884f68`.
Delivery is the commit containing this report (`git log -1 --format=%H -- docs/records/ui-studio-m01-review-fix.md`); the exact final SHA is also sent to the coordinator.

## Result

parseProject now requires real strings for project.presetId and project.pagePlan.pages[i].kind before checking allowed enum values. It uses the same direct typeof + includes pattern already present in DesignDoc validation, preserving the existing error paths and messages. Only these two production expressions changed; the schema and shared contracts remain unchanged.

Added 29 regression cases: 20 invalid-input cases across both fields (singleton/nested/empty/multi-value arrays, null, boolean, number, object, undefined and unknown string), plus all 3 valid presets and all 6 valid page kinds. Invalid cases assert the exact field-path prefix; valid cases compare the complete JSON roundtrip. The tests exercise parseProject with the existing minimal registry.

The initial M01 report contained 1067 literal question marks and no Han characters. Its original text is preserved in [original-report-corrupt.txt](../../tests/manual/ui-studio/m01-review/original-report-corrupt.txt). [ui-studio-m01.md](ui-studio-m01.md) is now readable UTF-8 English reconstructed from actual source and historical logs, retaining initial check counts and failed attempts separately from this correction.

## Reproduction and cause

The coordinator's independent probe was run against this exact worktree before production edits:

```powershell
node C:/Users/Lenovo/orca/workspaces/personal-ui-systerm/ui-studio-m01-acceptance-20261101/contract-probe.cjs C:/Users/Lenovo/orca/workspaces/personal-ui-systerm/ui-studio-m00-core
```

The base failed with exit 1: the static schema rejected arrays, while parseProject accepted ['minimal-saas'] as a project preset and ['dashboard'] as a planned-page kind. String(value) also turned nested singleton arrays into allowed strings. WorkingDoc enums already rejected these inputs. The original red probe is [probe-before.txt](../../tests/manual/ui-studio/m01-review/probe-before.txt).

Tests were added before the production fix. The focused run failed with exactly 4 failures (singleton and nested arrays at both fields), with 58 passing cases out of 62. That red result remains in [regression-before.txt](../../tests/manual/ui-studio/m01-review/regression-before.txt).

## Checks on the corrected source

Windows PowerShell; Node v22.23.4; npm 11.16.0; Asia/Shanghai. Existing app node_modules and lockfile versions were used, with no installation. UI/browser/font/viewport checks are not applicable to these parser-only changes; no UI code changed.

Evidence directory: [m01-review](../../tests/manual/ui-studio/m01-review/). Every log records its own exit code.

| Actual command from worktree root | Exit / result | Log |
| --- | --- | --- |
| `npm.cmd run test --prefix showcase/app -- src/features/studio/document` | 0; 2 files / 62 tests passed | focused-test.txt |
| `npm.cmd run typecheck --prefix showcase/app` | 0 | typecheck.txt |
| `npm.cmd run lint --prefix showcase/app` | 0 | lint.txt |
| `npm.cmd run test --prefix showcase/app` | 0; 5 files / 140 tests passed | test.txt |
| `npm.cmd run build --prefix showcase/app` | 0; 1507 modules transformed; large-chunk warning | build.txt |
| Coordinator probe command above, repeated after correction | 0; acceptedInvalid is empty | probe-after.txt |

The final probe also confirms static schema compilation, empty-project schema/parser roundtrip, retained working-document source snapshots independent of the current global cart/page plan, allowed stale sourceVariantId, and rejection of unknown versions. All four tested array enum boundaries now reject with their actual field paths. The build warning concerns the existing app bundle exceeding 500 kB after minification; it does not fail the build.

## Handoff

Scope: project.ts, project.test.ts, the restored initial M01 report, this review report and new m01-review evidence only. The original initial M01 evidence remains unchanged. No plans, contracts, schema, dependencies, configuration, other source/UI, M00 evidence or public assets changed. There are no additional discovered defects awaiting a scope decision.

The coordinator owns the independent final source/check review. Keep the local branch and worktree; no push, PR or merge is part of this delivery. M02-M08 remain outside this correction.
