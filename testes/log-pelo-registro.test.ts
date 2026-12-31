import { ESLint } from 'eslint';
import { resolve } from 'node:path';
import { beforeAll, expect, it } from 'vitest';

// Prova que o lint barra os caminhos que contornam a máscara do Registro (RNT-15).

const raiz = resolve(import.meta.dirname, '..');
const eslint = new ESLint({ cwd: raiz });

async function regras(codigo: string) {
  // O lint com tipos pede um arquivo do projeto: o texto de exemplo é lido no lugar do main.ts, que não muda.
  const [resultado] = await eslint.lintText(codigo, { filePath: resolve(raiz, 'src/main.ts') });
  return resultado?.messages.map((m) => m.ruleId);
}

// A primeira leitura carrega o ESLint e os tipos do projeto: leva uns 5 segundos, o limite de um teste.
beforeAll(() => regras(''), 30_000);

it.each([
  ['o Logger do Nest', "import { Logger } from '@nestjs/common';\nnew Logger().warn('x');\n", 'no-restricted-imports'],
  ['o ConsoleLogger do Nest', "import { ConsoleLogger } from '@nestjs/common';\nnew ConsoleLogger().warn('x');\n", 'no-restricted-imports'],
  ['a saída padrão', "process.stdout.write('x');\n", 'no-restricted-properties'],
  ['a saída de erro', "process.stderr.write('x');\n", 'no-restricted-properties'],
  ['a saída importada', "import { stdout } from 'node:process';\nstdout.write('x');\n", 'no-restricted-imports'],
  ['o console', "console.log('x');\n", 'no-console'],
])('o lint barra %s', async (_, codigo, regra) => {
  expect(await regras(codigo)).toEqual([regra]);
});

it('o lint aceita o Registro', async () => {
  const codigo = "import { Registro } from './plataforma/observabilidade/registro.js';\nnew Registro('nest').info('x');\n";
  expect(await regras(codigo)).toEqual([]);
});
