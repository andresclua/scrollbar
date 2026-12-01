import { defineConfig } from 'vite';
import { resolve } from 'path';
import { readFileSync } from 'fs';

const partial = (name) => readFileSync(resolve(__dirname, `src/partials/${name}.html`), 'utf8');

// Shared <head> and nav live in src/partials and are inlined into every page (dev and build), so they are not triplicated.
const partials = {
  name: 'site-partials',
  transformIndexHtml: {
    order: 'pre',
    handler(html, ctx) {
      const page = (ctx.path.match(/\/([\w-]+)\.html$/) || [, 'index'])[1];
      const nav = partial('nav').replace(
        new RegExp(`(data-nav="${page}")`),
        '$1 aria-current="page"'
      );
      return html.replace('<!-- @head -->', partial('head')).replace('<!-- @nav -->', nav);
    },
  },
};

// Site build only: package.json "sideEffects" (meant for the library) would let Rollup drop site modules imported for their
// side effects (examples register via defineExample); a global treeshake option loses to Vite's per-module resolver value.
const keepSiteSideEffects = {
  name: 'keep-site-side-effects',
  transform(code, id) {
    if (id.includes('/src/js/site/')) return { code, map: null, moduleSideEffects: true };
  },
};

export default defineConfig({
  root: resolve(__dirname, 'src'),
  base: './',
  plugins: [partials, keepSiteSideEffects],
  build: {
    outDir: resolve(__dirname, 'dist-site'),
    emptyOutDir: true,
    rollupOptions: {
      input: {
        index: resolve(__dirname, 'src/index.html'),
        api: resolve(__dirname, 'src/api.html'),
        examples: resolve(__dirname, 'src/examples.html'),
      },
    },
  },
  css: {
    preprocessorOptions: { scss: { api: 'modern-compiler' } },
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
      '@js': resolve(__dirname, './src/js'),
      '@scss': resolve(__dirname, './src/scss'),
    },
  },
});
