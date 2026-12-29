import { Injectable, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { ErroDeAmbiente } from '../observabilidade/erro-de-ambiente.js';
import { PrismaClient } from './gerado/client.js';

/** O cliente do Prisma. Fora desta pasta, só os adaptadores de saída o usam (ADR 0010). */
@Injectable()
export class Postgres extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor() {
    // Sem limite, o pg esperaria para sempre por um banco que não responde.
    super({ adapter: new PrismaPg({ connectionString: process.env['DATABASE_URL'], connectionTimeoutMillis: 5000 }) });
  }

  /** Sem banco, o monólito não sobe: melhor falhar já do que no primeiro pedido. */
  async onModuleInit() {
    if (!process.env['DATABASE_URL']) throw new ErroDeAmbiente('Falta a DATABASE_URL: veja o .env.example.');
    try {
      await this.$queryRaw`select 1`;
    } catch (causa) {
      throw new ErroDeAmbiente('O Postgres não respondeu. No desenvolvimento, suba o ambiente com scripts/dev-up.', { cause: causa });
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
