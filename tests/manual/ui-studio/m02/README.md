# M02 evidence

Open [the implementation report](../../../../docs/records/ui-studio-m02.md) for source revisions, commands and the acceptance handoff.

- `gallery-{375,768,1440}.png`: final gallery with real public covers.
- `detail-table-{375,768,1440}.png`: real member-table detail at each viewport.
- `covers-{minimal-saas,developer-editorial,enterprise-data}-{1..4}.png`: nine-up contact sheets, all 36 items per preset. Individual Minimal captures are in `showcase/app/public/studio-covers/`; individual alternate captures are in the named preset subdirectories here.
- `style-focus-*.png` and `style-focus.json`: keyboard-visible focus and local three-preset mapping.
- `browser-results.json`: successful focused behavior run. `browser-failure*.json/png` retain earlier failures; the unqualified failure screenshot is the reduced-motion nested-dialog defect before its repair.
- [Cover provenance](../../../../showcase/app/public/studio-covers/provenance.json): final pinned source and fixed capture inputs for every image.

All screenshots are inspection evidence, not approved pixel baselines. Existing M01/member test evidence was reused, not rerun.
