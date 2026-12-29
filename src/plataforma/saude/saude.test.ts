import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Server } from 'node:http';
import request from 'supertest';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { AppModule } from '../../app.module.js';
import { Postgres } from '../postgres/postgres.js';

let app: INestApplication<Server>;

beforeAll(async () => {
  const modulo = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(Postgres).useValue({}).compile();
  app = modulo.createNestApplication();
  await app.init();
});

afterAll(() => app.close());

it('a rota de saúde responde 200', async () => {
  const resposta = await request(app.getHttpServer()).get('/saude');
  expect(resposta.status).toBe(200);
  expect(resposta.body).toEqual({ estado: 'ok' });
});
