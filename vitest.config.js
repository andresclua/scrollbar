import { defineConfig } from 'vitest/config';

export default defineConfig({
    css: {
        preprocessorOptions: { scss: { api: 'modern-compiler' } },
    },
    test: {
        globalSetup: ['./tests/global-setup.js'],
        environment: 'jsdom',
        include: ['tests/**/*.test.js'],
    },
});
