import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/postcss';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      { find: /^phenomenon$/, replacement: fileURLToPath(new URL('./src/features/studio/library/vendor/magicui/phenomenon-1.6.0/phenomenon.mjs', import.meta.url)) },
      { find: /^cobe$/, replacement: fileURLToPath(new URL('./src/features/studio/library/vendor/magicui/cobe-0.6.4/cobe.mjs', import.meta.url)) },
    ],
  },
  css: { postcss: { plugins: [tailwindcss()] } },
  build: {
    rolldownOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        effects: fileURLToPath(new URL('./effect-preview.html', import.meta.url)),
      },
    },
  },
  server: {
    fs: {
      allow: [
        fileURLToPath(new URL('.', import.meta.url)),
        fileURLToPath(new URL('../../design-system/', import.meta.url)),
      ],
    },
  },
});
