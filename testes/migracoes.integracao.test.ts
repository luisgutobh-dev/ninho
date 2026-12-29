import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, inject, it } from 'vitest';

const raiz = resolve(import.meta.dirname, '..');
const pastas: string[] = [];

afterEach(() => {
  for (const pasta of pastas.splice(0)) rmSync(pasta, { recursive: true });
});

/** Compara o banco migrado com o esquema do Prisma. Sai com 0 se forem iguais e com 2 se houver diferença. */
function comparar(esquema: string) {
  const { status, stdout, stderr } = spawnSync(
    join(raiz, 'node_modules/.bin/prisma'),
    ['migrate', 'diff', '--from-config-datasource', '--to-schema', esquema, '--script', '--exit-code'],
    { cwd: raiz, encoding: 'utf8', env: { ...process.env, DATABASE_URL: inject('urlDoBanco') } },
  );
  return { status, saida: stdout + stderr };
}

describe('esquema do Prisma e migrações (ADR 0010)', () => {
  it('não divergem', () => {
    const { status, saida } = comparar('prisma/schema');
    expect(status, `Falta gerar a migração:\n${saida}`).toBe(0);
  });

  it('a comparação falha e mostra a diferença quando falta a migração', () => {
    const pasta = mkdtempSync(join(tmpdir(), 'esquema-'));
    pastas.push(pasta);
    cpSync(join(raiz, 'prisma/schema'), pasta, { recursive: true });
    writeFileSync(join(pasta, 'sem-migracao.prisma'), 'model SemMigracao {\n  id Int @id\n\n  @@schema("identidade")\n}\n');

    const { status, saida } = comparar(pasta);

    expect(status).toBe(2);
    expect(saida).toContain('CREATE TABLE "identidade"."SemMigracao"');
  });
});
