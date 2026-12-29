import { Test } from '@nestjs/testing';
import { afterEach, expect, inject, it, vi } from 'vitest';
import { AppModule } from '../../app.module.js';
import { Postgres } from './postgres.js';

afterEach(() => vi.unstubAllEnvs());

const subir = async () => {
  const modulo = await Test.createTestingModule({ imports: [AppModule] }).compile();
  return modulo.createNestApplication({ logger: false }).init();
};

it('o monólito sobe conectado ao Postgres, com o esquema da Identidade', async () => {
  vi.stubEnv('DATABASE_URL', inject('urlDoBanco'));
  const app = await subir();
  const esquemas = await app.get(Postgres).$queryRaw`select 1 from pg_namespace where nspname = 'identidade'`;
  expect(esquemas).toHaveLength(1);
  await app.close();
});

it('o monólito não sobe sem o banco, e diz o que fazer', async () => {
  vi.stubEnv('DATABASE_URL', 'postgresql://postgres:postgres@127.0.0.1:1/postgres');
  await expect(subir()).rejects.toThrow('scripts/dev-up');
});
