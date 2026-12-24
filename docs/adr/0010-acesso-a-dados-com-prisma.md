# 10. Acesso a dados com o Prisma, atrás dos repositórios, e migrações em SQL pela CLI do Supabase

Data: 10/12/2026

## Status

Aceita em 24/12/2026 (issue #70)

## Contexto

O monólito NestJS precisa de uma forma de falar com o Postgres (RNT-03). É a decisão D3 do [design doc da Memória de gastos](../design/memoria-de-gastos-design-doc.md#d3-acesso-a-dados-no-nestjs-adr-antes-da-etapa-3), e vale para todos os módulos, a começar pela Identidade e família no walking skeleton.

Forças em jogo:

- **Hexagonal** (RNT-02): o domínio não conhece framework nem ORM. Os repositórios são portas da aplicação, e o adaptador Postgres mapeia linha para objeto de domínio. A fitness function do RNT-20 quebra o build se o domínio importar algo de fora.
- **SQL que o desenho exige** (design doc, seções 4 a 6 e 9): `SELECT … FOR UPDATE` no fechamento do mês; `FOR UPDATE SKIP LOCKED` no relay da outbox e na versão simplificada da fila (RNT-06, RNT-07); índices parciais e restrições `check` e `unique` condicionais; o `PUT` idempotente da anotação (RNF-G-06), que provavelmente vira `ON CONFLICT DO NOTHING`; a mudança e o evento da outbox na mesma transação.
- **Migrações:** o Supabase é o Postgres em todos os ambientes, pela CLI ([ADR 0005](0005-ambiente-local-espelha-a-nuvem.md)), e o [ADR 0006](0006-mvp-roda-no-pc-de-casa-antes-da-nuvem.md) diz que a pilha da casa só migra com `supabase migration up`, que aplica arquivos SQL de `supabase/migrations/`. A migração é a mesma na nuvem.
- **Um esquema Postgres por módulo** ([ADR 0011](0011-fronteira-entre-modulos.md)).
- **Testes** ([ADR 0007](0007-ordem-de-desenvolvimento-de-cada-card.md)): o adaptador real é testado contra o Supabase local e o Testcontainers, com a mesma suíte de contrato do adaptador em memória.
- **Agentes escrevem a maior parte do código:** ferramenta conhecida e tipos que pegam erro de coluna ajudam.
- **Fatos (10/12/2026):** o Prisma 7 tirou o motor em Rust, exige um adaptador de driver (`@prisma/adapter-pg` no Postgres) e passou a configuração da CLI para o `prisma.config.ts` ([guia da v7](https://www.prisma.io/docs/guides/upgrade-prisma-orm/v7)); vários esquemas Postgres num mesmo projeto são recurso estável desde a 6.13 ([anúncio](https://www.prisma.io/blog/orm-6-13-0-ci-cd-workflows-and-pgvector-for-prisma-postgres)). O Drizzle está na 1.0 em release candidate ([versões](https://orm.drizzle.team/docs/latest-releases)).

## Alternativas consideradas

| Opção | Prós | Contras |
| --- | --- | --- |
| **Prisma 7, com o SQL das migrações gerado pelo `prisma migrate diff` em `supabase/migrations/`** | O mais produtivo e o mais conhecido pelos agentes; cliente tipado; esquema legível; vários esquemas Postgres; `createMany` com `skipDuplicates` cobre a inserção idempotente | `FOR UPDATE` e `SKIP LOCKED` só por SQL escrito à mão; o fluxo padrão de migração (`prisma migrate dev` e `deploy`) disputa com a CLI do Supabase e precisa ficar de fora; um cliente gerado único enxerga as tabelas de todos os módulos; o modelo gerado tende a vazar para o domínio |
| Drizzle, com o drizzle-kit gerando SQL para `supabase/migrations/` | Tipado e perto do SQL; `for update` e `skip locked` no próprio construtor de consultas; gera migração no formato do Supabase | A 1.0 ainda não é estável; menos conhecido pelos agentes; o esquema em TypeScript é uma segunda descrição das tabelas |
| Kysely, com migrações SQL escritas à mão e tipos gerados do banco (kysely-codegen) | SQL explícito, ótimo para estudar; migração é só SQL do Supabase | Toda migração escrita à mão; mais código de mapeamento; menos conhecido pelos agentes |
| TypeORM | O mais comum em projetos NestJS | Decorators e Active Record puxam o domínio para o ORM, contra o RNT-02; migrações próprias |

## Decisão

**Usar o Prisma 7, só dentro dos adaptadores de saída Postgres, com as migrações geradas em SQL pelo `prisma migrate diff` em `supabase/migrations/` e aplicadas sempre pela CLI do Supabase.** (Escolha do mantenedor em 10/12/2026.)

- **Esquema:** a pasta `prisma/schema/` tem um arquivo por módulo (`identidade.prisma`, `conciliacao.prisma`, …), e cada modelo declara o esquema Postgres do módulo (`@@schema`). Os modelos de um módulo não têm relação com os de outro: a referência é só o id (ADR 0011).
- **Cliente:** um cliente gerado, com o adaptador `@prisma/adapter-pg`, criado em `plataforma/postgres/`. Cada repositório usa só os modelos do próprio módulo e devolve objetos do domínio; nenhum tipo do Prisma passa pelas portas.
- **Migrações:** o SQL sai do `prisma migrate diff`, comparando o banco local (já com as migrações aplicadas) com o esquema, gravado num arquivo novo de `supabase/migrations/` com o nome no formato de data da CLI, e revisado no PR como SQL. Quem aplica é sempre a CLI: `supabase db reset` no desenvolvimento e nos testes, `supabase migration up` na casa, `supabase db push` na nuvem. `prisma migrate dev`, `prisma migrate deploy` e `prisma db push` ficam fora dos scripts. O que o Prisma não descreve (índice parcial, `check`, `unique` condicional, função, política) entra como SQL escrito à mão na mesma migração, e o esquema do Prisma só repete o que ele entende.
- **SQL fino:** bloqueios (`FOR UPDATE`, `FOR UPDATE SKIP LOCKED`) por consultas SQL tipadas do próprio Prisma (TypedSQL, em `prisma/sql/`) ou por `$queryRaw` com parâmetros, sempre dentro do repositório. Nunca concatenação de texto.
- **Transação:** a interativa do Prisma, aberta por caso de uso e guardada num contexto no `AsyncLocalStorage` em `plataforma/postgres/`, que os repositórios e a outbox usam sem a transação aparecer nas portas. A mudança e o evento da outbox ficam sempre na mesma transação (RNT-07).
- **Conexão:** o pool do `pg`, com tempo limite de conexão configurado (o `pg` não tem um por padrão). Na nuvem, o Lightsail chega ao Supabase pelo pooler em modo sessão, que aceita `FOR UPDATE` e transações interativas (conferir no primeiro deploy).

## Consequências

- O código de acesso a dados é o que os agentes mais conhecem, e o cliente tipado pega erro de coluna na compilação.
- Uma fonte de migração só, em SQL, a mesma em dev, casa e nuvem; a regra do ADR 0006 (a casa só migra com `supabase migration up`) continua valendo.
- O SQL de bloqueio fica fora do construtor de consultas, em arquivos `.sql` ou `$queryRaw`. É pouco (fechamento do mês, relay da outbox, versão simplificada da fila), mas cada um precisa de teste de integração com o banco real.
- O mapeamento linha → domínio é escrito à mão em cada repositório. É mais código, mas é o que mantém o domínio limpo, e a suíte de contrato do ADR 0007 o testa.
- Passa a ser obrigatório: a fitness function do RNT-20 proibir o cliente do Prisma fora de `adaptadores/saida/` e de `plataforma/postgres/`; o CI conferir que o esquema do Prisma e as migrações não divergem (o `prisma migrate diff` contra o banco migrado sai vazio); e nenhum script chamar `prisma migrate dev`, `deploy` ou `db push`.
- Risco aceito: o cliente gerado é um só, então um repositório pode consultar a tabela de outro módulo sem o dependency-cruiser ver. A revisão do PR e um teste que confere os modelos usados por cada módulo ficam como reforço (ADR 0011).
- Risco aceito: o Prisma muda o fluxo de migração e de configuração entre versões maiores (a v7 trocou flags do `migrate diff`). A troca fica contida nos scripts e nos adaptadores.

**Revisar quando:** o `prisma migrate diff` deixar de gerar SQL que a CLI do Supabase aceite; o SQL escrito à mão passar a dominar os repositórios (sinal de que um construtor perto do SQL serviria melhor); ou o Ninho deixar o Supabase.
