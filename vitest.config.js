import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.js';

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.js'],
      include: ['src/**/*.test.{js,jsx}'],
      coverage: {
        provider: 'v8',
        include: ['src/**/*.{js,jsx}'],
        exclude: ['src/main.jsx', 'src/test/**', 'src/**/*.test.{js,jsx}'],
        reporter: ['text', 'html'],
        thresholds: {
          'src/utils/**': { lines: 90, functions: 90, branches: 85, statements: 90 },
          'src/store/**': { lines: 90, functions: 90, branches: 85, statements: 90 },
        },
      },
    },
  }),
);
