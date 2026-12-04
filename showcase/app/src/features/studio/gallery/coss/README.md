# coss ui snapshot

Source: [cosscom/ui @ b2336c45](https://github.com/cosscom/ui/tree/b2336c45f2b7355c42678ce786b6f14d62b819be/apps/ui/registry/default/ui), under the accompanying MIT license. Button, Input Group, Segmented Control and Sheet are used in the gallery. Input, Textarea, Spinner and Scroll Area are their registry dependencies. The copied components rewrite import paths and keep unused variant constants private; `utils.ts` supplies the local class merger. Gallery styling omits Tailwind preflight.

The second batch adds Avatar, Badge, Checkbox, Progress, Separator, Slider and Switch from the same commit. The collection runs local, interactive examples; Avatar, Badge, Checkbox, Separator, Slider and Switch can also be selected and rendered in page documents. The shared workspace uses source components in its own controls without replacing Ant Design previews or the renderer for user designs.

Input Group, Textarea and Progress now also have editable page renderers. Input Group retains its static Input and Textarea imports; the export source manifest includes both when a document uses Input Group.

Button, Segmented Control and Sheet complete the 12 editable page components. Segmented Control uses Base UI Tabs for focus and panel selection; Sheet uses the upstream portal and returns focus to its trigger. Export includes Sheet's Button and Scroll Area imports and Button's Spinner, plus the pinned Lucide dependency.
