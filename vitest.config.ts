import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      { test: { name: 'monolito', environment: 'node', include: ['src/**/*.test.ts', 'testes/**/*.test.ts'], exclude: ['**/*.integracao.test.ts'] } },
      {
        // Pede Docker: só no verificar.sh --tudo.
        test: {
          name: 'integracao',
          environment: 'node',
          include: ['{src,testes}/**/*.integracao.test.ts'],
          globalSetup: 'testes/apoio/banco-migrado.ts',
          testTimeout: 30_000,
        },
      },
      './pwa/vite.config.ts',
    ],
  },
});
