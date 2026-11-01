# Pinned M3 button extraction

Source: https://github.com/lnkiai/m3e-canvas/tree/49378e1e35f5de6aaadfcd3f852eeb0edffdbb95

`upstream/inventory.json` records the exact original Git blobs inspected and the
line ranges retained verbatim in `.txt` source excerpts. Excerpts are evidence,
not compilation units. `LICENSE` and `NOTICE` are byte-for-byte originals.
The upstream project is MIT (Copyright 2026 lnkiai); NOTICE also identifies Apache
loading-indicator and Google shape assets. Those loading/shape files are not
copied or used by this button port; retaining NOTICE does not claim their inclusion.

`UpstreamButtonContent.tsx` adapts `ButtonContent` in M3Node.tsx: it retains the
label presence rule, inline-flex alignment, box sizing, label spacing, padding
formula and label span. It specializes `buttonMetrics(buttonHeightOf(item))` to
the exact medium BUTTON_SIZES entry (56/24/8/24/16). Icon, item-size, theme emphasis,
class-based size easing and the Item type are removed. Width/height fill the native
button and supplied design font properties win. This is extracted upstream
rendering, not an independently drawn substitute advertised as upstream.

`M3ButtonPreview.tsx` specializes upstream `M3Static` and `boxStyle`'s button path:
filled variantStyle, purple palette primary/onPrimary, no shadow and the default
round radius (height / 2). It combines the drawing and Preview's native button
hit-target method into one native button, adding disabled semantics, callback and
adapter CSS override. The disabled opacity is a local addition. It does not stop
click propagation; edit-mode selection/preview activation belongs to B's adapter.
The browser's native focus indicator remains enabled.

Omissions: other variants/sizes, icons/fonts, global shape scaling, M3Node animated
corner/press/ripple treatment, Preview screen navigation/slot overlays, upstream
Theme/i18n contexts and CSS classes. No motion, Next, material color utility or
other package was added. This is a **label-only medium filled upstream M3 subset**,
not a claim that the full animated M3Node/Preview has been integrated. Loading
animation remains the trial's separate real component, owned by B.

## Direct coupling observed at the pinned commit

- The canvas is implemented in `app/Editor.tsx`, not a standalone Canvas export.
  It imports M3Node/M3Static/MeasuredContent, Preview, tokens' Item/Doc/Group/Frame,
  prompt builders, motion and html-to-image; its inspector and palette know Kind.
- M3Node imports tokens, motion, Loading, Pickers, i18n, theme and color. Its Body
  dispatch and sizing assume the closed upstream Kind/Item model.
- Preview imports M3Node drawing/ripple functions, tokens, motion, i18n, rail,
  tidy and railView. Runtime interaction uses upstream actions/screens/slots;
  it is not an arbitrary React component registry.
- tokens imports i18n and color; geometry, component defaults, theme and Item/Doc
  share one module. prompt imports tokens, i18n and rail, and describes upstream
  frames, coordinates and kinds. Its output is not the trial DesignDoc contract.
- `app/page.tsx` imports `next/dynamic` with SSR disabled for Editor. The app
  layout/global CSS provide fonts, theme, motion and icon styles. These are direct
  Next entry/style couplings, not a requirement of the extracted button itself.

Decision for A1: **only reuse selected methods**. Copying the whole editor would
require replacing document/model, rendering dispatch, interaction mapping and
style/theme assumptions, plus a Next shell migration. Reuse candidates are the
separation of saved design from runtime preview, native accessible preview hit
areas, measured button geometry and deterministic layout/prompt methods after
explicit adaptation. A1 does not prove drag/resize or generic component editing
through the upstream canvas. No Next migration, Puck/Craft installation, or M01
implementation is performed; the coordinator decides M00 after B integration.
