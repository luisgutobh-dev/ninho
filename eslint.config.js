import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig(
  { ignores: ['**/dist/**', '**/node_modules/**', 'docs/**', 'src/plataforma/postgres/gerado/**'] },
  js.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: {
        projectService: { allowDefaultProject: ['vitest.config.ts', 'prisma.config.ts'] },
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    // Todo log passa pelo Registro, que mascara dado pessoal (RNT-15).
    files: ['src/**/*.ts'],
    rules: {
      'no-console': 'error',
      'no-restricted-imports': ['error', {
        paths: [
          { name: '@nestjs/common', importNames: ['Logger', 'ConsoleLogger'], message: 'Use o Registro.' },
          ...['node:process', 'process'].map((name) => ({ name, importNames: ['stdout', 'stderr'], message: 'Use o Registro.' })),
        ],
      }],
    },
  },
  {
    files: ['src/**/*.ts'],
    ignores: ['src/plataforma/observabilidade/registro.ts', '**/*.test.ts'],
    rules: {
      'no-restricted-properties': ['error', ...['stdout', 'stderr'].map((property) => ({ object: 'process', property, message: 'Use o Registro.' }))],
    },
  },
  {
    files: ['pwa/src/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat.recommended],
    languageOptions: { globals: globals.browser },
  },
);
