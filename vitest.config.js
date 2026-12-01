import { defineConfig } from 'vitest/config';

export default defineConfig({
    css: {
        preprocessorOptions: { scss: { api: 'modern-compiler' } },
    },
    test: {
        environment: 'jsdom',
        include: ['tests/**/*.test.js'],
    },
});
