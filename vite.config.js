import { defineConfig } from 'vite';
import { resolve } from 'path';
import { copyFileSync } from 'fs';

const root = resolve(__dirname, 'src');
const outDir = resolve(__dirname, 'dist');
const entryPath = resolve(__dirname, 'src/js/core/Scrollbar.js');

export default defineConfig({
    root,
    publicDir: 'public',
    plugins: [
      {
        name: 'copy-types',
        apply: 'build',
        closeBundle() {
          copyFileSync(resolve(__dirname, 'src/types/index.d.ts'), resolve(outDir, 'index.d.ts'));
        },
      },
    ],
    build: {
      lib: {
        entry: entryPath,
        name: 'Scrollbar',
        cssFileName: 'style',
        formats: ['es', 'umd'],
        fileName: (format) => (format === 'umd' ? 'Scrollbar.umd.cjs' : 'Scrollbar.es.js'),
      },
      outDir,
      emptyOutDir: true,
    },
    css: {
      preprocessorOptions: { scss: { api: 'modern-compiler' } },
    },
    resolve: {
      alias: {
        '@': resolve(__dirname, './src'),
        '@js': resolve(__dirname, './src/js'),
        '@scss': resolve(__dirname, './src/scss'),
        '@assets': resolve(__dirname, './src/assets'),
      },
    },
});
