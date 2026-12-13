import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { aliases } from '../aliases.ts';

// The CLI's version (the root package), shown in the header and on the changelog page.
const { version } = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

export default defineConfig({
  define: { __SUNROOM_CLI_VERSION__: JSON.stringify(version) },
  // GitHub Pages serves the site under /sunroom/ (DOCS_BASE=/sunroom/).
  base: process.env.DOCS_BASE || '/',
  root: fileURLToPath(new URL('.', import.meta.url)),
  // The built registry (public/r) is served next to the docs.
  publicDir: fileURLToPath(new URL('../public', import.meta.url)),
  plugins: [react(), tailwindcss()],
  resolve: { alias: aliases },
  server: { port: 5199, strictPort: true },
  preview: { port: 5199, strictPort: true },
  build: { outDir: fileURLToPath(new URL('../dist', import.meta.url)), emptyOutDir: true },
});
