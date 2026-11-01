# M00 A3 — A0 evidence JSON BOM correction

Date: 2026-11-01. Branch: `codex/ui-studio-m00-core`; base:
`f150dca17f9918c164f8f3a6f3d739a8c5d45c69`. The final local SHA is reported
in the worker completion payload. This is an evidence-format correction only.

## Change and preservation

Removed only the leading UTF-8 BOM (`EF BB BF`) from
`tests/manual/ui-studio/m00/a0/environment.json`. The immediate in-memory
comparison asserted that every remaining working-copy byte was identical and
that parsing the original after skipping the BOM produced the same JSON value
as parsing the result. No serialization or broad formatting was performed.
Original raw Git bytes remain at A0 commit
`c99f5155e4e086ce87e5157379477be104b8ecf7` in the same path.

The existing working copy used CRLF, while Git stores LF. The
[repeatable verifier](../../tests/manual/ui-studio/m00/a3/verify-bom.mjs) reads
the original blob, reconstructs that CRLF representation, asserts exact byte
equality after removing the BOM, and deep-compares parsed JSON values.
[Verification output](../../tests/manual/ui-studio/m00/a3/bom-verification.txt)
records both representations; all hashes below are SHA-256.

| Representation | Before bytes | After bytes | Before hash | After hash |
| --- | --- | --- | --- | --- |
| Working copy, CRLF retained | 421 | 418 | `861e300791748f637e1756279e13ca4a1d8e1a4e182a7dac6cd7d4510bf4f8a5` | `827c444d586665e7103b66d01c784aa41cf2c859d76cbf1b5e345342c2763024` |
| Git blob, LF | 410 | 407 | `a590bac5d25d075f5ac34d37f630148abea4dd50a34f60264dd76a49fd968982` | `8751c6a4d5a013ac386b6e22b525baa56430f99b11c5b5a978870ba4d51ad5d7` |

The [initial verifier failure](../../tests/manual/ui-studio/m00/a3/verification-initial.txt)
is retained: it compared the LF Git blob directly with the CRLF working copy.
The verifier was corrected to account explicitly for that existing difference;
the target file was not reformatted. The corrected verifier exits 0.

## Existing checker

No installation or checker changes were made. Both runs used this existing
installed checker and the exact core worktree as the target:

```text
npm.cmd run check --prefix C:/Users/Lenovo/.codex/visualizations/2026/10/22/01a16433-a0fc-7a63-8b66-f7d302ad1593/p02-t5/tools/quality -- --root C:/Users/Lenovo/orca/workspaces/personal-ui-systerm/ui-studio-m00-core
```

The [before run](../../tests/manual/ui-studio/m00/a3/quality-before.txt) exited 1,
with `ok: false` and exactly one `json-syntax` error for the A0 environment
file: `Unexpected token` at the BOM. Counts: Markdown 89, JSON 94, YAML 5,
Briefs 3, presets 3, local links 783.

The [after run](../../tests/manual/ui-studio/m00/a3/quality-after.txt) exited 0,
with `ok: true` and no errors. Counts: Markdown 90, JSON 94, YAML 5, Briefs 3,
presets 3, local links 788. Additional Markdown/link counts arise from this
report's evidence links.

## Scope and remaining boundary

Only the specified A0 JSON, this report and the A3 evidence directory changed.
Application, core, UI, vendor, contracts, manifest, package/config/lock files,
public Tokens and other worktrees were not edited. Typecheck, Lint, application
tests, import repro and browser checks were not rerun for this byte-only evidence
fix; coordinator-reported earlier results are not new validation by this worker.

B1 remains blocked by ZCode agent recognition. This correction does not establish
M00 pass or UI acceptance, resolve B1, or promote public assets. No push, PR,
merge, branch/worktree cleanup, global configuration changes or subagents were
used. Independent final-commit review remains with the coordinator.
