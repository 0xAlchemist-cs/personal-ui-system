# phenomenon1.6.0 local cleanup patch

Source: npm phenomenon@1.6.0 dist/phenomenon.mjs, MIT, copyright2019 Colin van Eenige. Used only by pinned cobe0.6.4.

The original anonymous window resize listener remains after renderer.destroy(); the actual Globe visibility-unmount probe recorded2 listeners before and1 after. Keep that same callback as resizeListener and remove it on destroy; rendering algorithms/API are unchanged. Vite resolves only the exact phenomenon module to this snapshot. Original bytes and failing/passing probe records are in evidence/s03. No node_modules mutation or global hook.

The published minified expression statements were expanded with the installed TypeScript AST printer (evidence/s03/format-webgl-deps.cjs) into explicit blocks/if statements, retaining evaluation order and passing the existing lint rules without suppression.
