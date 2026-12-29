import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      { test: { name: 'monolito', environment: 'node', include: ['src/**/*.test.ts'] } },
      './pwa/vite.config.ts',
    ],
  },
});
