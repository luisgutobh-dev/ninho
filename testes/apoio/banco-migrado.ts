import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { GenericContainer, Wait } from 'testcontainers';
import type { TestProject } from 'vitest/node';

declare module 'vitest' {
  interface ProvidedContext {
    urlDoBanco: string;
  }
}

const raiz = resolve(import.meta.dirname, '../..');
const supabase = (...args: string[]) =>
  execFileSync(join(raiz, 'node_modules/.bin/supabase'), args, {
    cwd: raiz,
    encoding: 'utf8',
    env: { ...process.env, SUPABASE_TELEMETRY_DISABLED: '1' },
  });

/** Sobe um Postgres descartável, com a imagem que a CLI do Supabase usa, e aplica as migrações pela CLI. */
export default async function (projeto: TestProject) {
  const servicos = JSON.parse(supabase('services', '--output', 'json')) as { name: string; local: string }[];
  const versao = servicos.find(({ name }) => name === 'supabase/postgres')?.local;
  if (!versao) throw new Error('A CLI do Supabase não disse a versão do Postgres.');

  const banco = await new GenericContainer(`supabase/postgres:${versao}`)
    .withEnvironment({ POSTGRES_PASSWORD: 'postgres' })
    .withExposedPorts(5432)
    // A primeira vez é o servidor temporário que prepara o banco.
    .withWaitStrategy(Wait.forLogMessage(/ready to accept connections/, 2))
    .start();
  const url = `postgresql://postgres:postgres@${banco.getHost()}:${banco.getMappedPort(5432)}/postgres`;
  // A CLI pede a confirmação de uma pessoa quando um agente migra um banco por endereço. O mantenedor
  // liberou o --yes só aqui, porque este banco acabou de nascer e some no fim (29/12/2026).
  supabase('migration', 'up', `--remote=${url}`, '--yes');
  projeto.provide('urlDoBanco', url);

  return async () => {
    await banco.stop();
  };
}
