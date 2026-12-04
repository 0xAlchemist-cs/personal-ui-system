# cobe0.6.4 map-ready redraw

Source: npm cobe@0.6.4 dist/index.esm.js, MIT. Keep its embedded map and rendering algorithm.

Original bundled map upload never repaints a paused renderer, leaving reduce as a blank sphere. After the existing successful texImage2D callback, mark the actual map-ready canvas state and render once only if shouldRender=false. No polling, synthetic map or continuous reduced-motion loop. Vite aliases the exact cobe import to this snapshot; package types/version/lock remain0.6.4.

The published minified expression statements were expanded with the installed TypeScript AST printer (evidence/s03/format-webgl-deps.cjs) into explicit blocks/if statements, retaining evaluation order and passing the existing lint rules without suppression.
