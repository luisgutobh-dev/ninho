import { defineConfig } from 'prisma/config';

// Só para gerar o cliente e comparar o esquema com o banco. Quem aplica migração é a CLI do Supabase (ADR 0010).
export default defineConfig({
  schema: 'prisma/schema',
  datasource: { url: process.env['DATABASE_URL'] ?? '' },
});
