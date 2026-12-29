import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

// Prova que cada regra do ADR 0011 falha quando violada. Cada exemplo é um repositório
// mínimo numa pasta temporária, conferido com a configuração de verdade.

const raiz = resolve(import.meta.dirname, '..');
let pasta: string;

beforeAll(async () => {
  pasta = await mkdtemp(join(tmpdir(), 'fronteiras-'));
});
afterAll(() => rm(pasta, { recursive: true }));

interface Resultado {
  summary: { totalCruised: number; violations: { rule: { name: string }; from: string }[] };
}

async function conferir(arquivos: Record<string, string>): Promise<Resultado['summary']> {
  const exemplo = await mkdtemp(join(pasta, 'exemplo-'));
  for (const [caminho, texto] of Object.entries(arquivos)) {
    const destino = join(exemplo, 'src', caminho);
    await mkdir(dirname(destino), { recursive: true });
    await writeFile(destino, texto);
  }
  const saida = await new Promise<string>((pronto, falhou) => {
    execFile(
      join(raiz, 'node_modules/.bin/depcruise'),
      [
        'src',
        '--config',
        join(raiz, '.dependency-cruiser.cjs'),
        '--output-type',
        'json',
      ],
      { cwd: exemplo },
      (erro, stdout, stderr) => {
        if (stdout) pronto(stdout);
        else falhou(erro ?? new Error(stderr));
      },
    );
  });
  return (JSON.parse(saida) as Resultado).summary;
}

const alvo = 'export type Alvo = string;\n';
const usa = (de: string) => `import type { Alvo } from '${de}';\nexport type Uso = Alvo;\n`;
const importa = (pacote: string) => `import '${pacote}';\n`;

const violacoes: [regra: string, caso: string, arquivos: Record<string, string>][] = [
  ['fronteira', 'módulo importa o domínio de outro', {
    'modulos/conciliacao/adaptadores/saida/membros.ts': usa('../../../identidade/dominio/membro.js'),
    'modulos/identidade/dominio/membro.ts': alvo,
  }],
  ['fronteira', 'módulo importa a raiz de outro', {
    'modulos/conciliacao/conciliacao.module.ts': usa('../identidade/identidade.module.js'),
    'modulos/identidade/identidade.module.ts': alvo,
  }],
  ['publica-sem-implementacao', 'publica importa o domínio do próprio módulo', {
    'modulos/identidade/publica/membro.ts': usa('../dominio/membro.js'),
    'modulos/identidade/dominio/membro.ts': alvo,
  }],
  ['dominio-limpo', 'domínio importa o framework', {
    'modulos/identidade/dominio/membro.ts': importa('@nestjs/common'),
  }],
  ['dominio-limpo', 'domínio importa o ORM', {
    'modulos/identidade/dominio/membro.ts': importa('@prisma/client'),
  }],
  ['dominio-limpo', 'domínio importa a plataforma', {
    'modulos/identidade/dominio/membro.ts': usa('../../../plataforma/log.js'),
    'plataforma/log.ts': alvo,
  }],
  ['dominio-limpo', 'domínio importa a pública de outro módulo', {
    'modulos/conciliacao/dominio/gasto.ts': usa('../../identidade/publica/membro.js'),
    'modulos/identidade/publica/membro.ts': alvo,
  }],
  ['aplicacao-sem-adaptador', 'aplicação importa adaptador', {
    'modulos/identidade/aplicacao/criar-familia.ts': usa('../adaptadores/saida/familias.js'),
    'modulos/identidade/adaptadores/saida/familias.ts': alvo,
  }],
  ['plataforma-neutra', 'plataforma importa módulo', {
    'plataforma/log.ts': usa('../modulos/identidade/publica/membro.js'),
    'modulos/identidade/publica/membro.ts': alvo,
  }],
  ['orm-contido', 'controller importa o Prisma', {
    'modulos/identidade/adaptadores/entrada/eu.controller.ts': importa('@prisma/client'),
  }],
  ['orm-contido', 'aplicação importa o cliente gerado', {
    'modulos/identidade/aplicacao/criar-familia.ts': usa('../../../plataforma/postgres/gerado/client.js'),
    'plataforma/postgres/gerado/client.ts': alvo,
  }],
];

describe('cada regra reprova o que ela proíbe', () => {
  it.concurrent.each(violacoes)('%s: %s', async (regra, _caso, arquivos) => {
    const { violations } = await conferir(arquivos);
    expect(violations.map((v) => v.rule.name)).toContain(regra);
  });
});

it('o que o ADR permite passa', async () => {
  const resumo = await conferir({
    'modulos/conciliacao/adaptadores/saida/membros.ts': usa('../../../identidade/publica/membro.js'),
    'modulos/conciliacao/adaptadores/saida/gastos.ts':
      importa('@prisma/client') + usa('../../../../plataforma/postgres/gerado/client.js'),
    'modulos/conciliacao/aplicacao/anotar.ts': usa('../dominio/gasto.js'),
    'modulos/conciliacao/dominio/gasto.ts': alvo,
    'modulos/identidade/publica/membro.ts': alvo,
    'plataforma/postgres/conexao.ts': importa('@prisma/client'),
    'plataforma/postgres/gerado/client.ts': alvo,
  });
  expect(resumo.violations).toEqual([]);
  expect(resumo.totalCruised).toBeGreaterThanOrEqual(7);
});
