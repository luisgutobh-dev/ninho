# 10. Acesso a dados com o Drizzle, atrás dos repositórios, e migrações em SQL pela CLI do Supabase

Data: 10/12/2026

## Status

Proposta (issue #70)

## Contexto

O monólito NestJS precisa de uma forma de falar com o Postgres (RNT-03). É a decisão D3 do [design doc da Memória de gastos](../design/memoria-de-gastos-design-doc.md#d3-acesso-a-dados-no-nestjs-adr-antes-da-etapa-3), e vale para todos os módulos, a começar pela Identidade e família no walking skeleton.

Forças em jogo:

- **Hexagonal** (RNT-02): o domínio não conhece framework nem ORM. Os repositórios são portas da aplicação, e o adaptador Postgres mapeia linha para objeto de domínio. A fitness function do RNT-20 quebra o build se o domínio importar algo de fora.
- **SQL que o desenho exige** (design doc, seções 4 a 6 e 9): `SELECT … FOR UPDATE` no fechamento do mês; `FOR UPDATE SKIP LOCKED` no relay da outbox e na versão simplificada da fila (RNT-06, RNT-07); índices parciais e restrições `check` e `unique` condicionais; o `PUT` idempotente da anotação (RNF-G-06), que provavelmente vira `ON CONFLICT DO NOTHING`; a mudança e o evento da outbox na mesma transação.
- **Migrações:** o Supabase é o Postgres em todos os ambientes, pela CLI ([ADR 0005](0005-ambiente-local-espelha-a-nuvem.md)), e o [ADR 0006](0006-mvp-roda-no-pc-de-casa-antes-da-nuvem.md) diz que a pilha da casa só migra com `supabase migration up`, que aplica arquivos SQL de `supabase/migrations/`. A migração é a mesma na nuvem.
- **Testes** ([ADR 0007](0007-ordem-de-desenvolvimento-de-cada-card.md)): o adaptador real é testado contra o Supabase local e o Testcontainers, com a mesma suíte de contrato do adaptador em memória.
- **Agentes escrevem a maior parte do código:** ferramenta conhecida e tipos que pegam erro de coluna ajudam.
- **Fato (10/12/2026):** o Drizzle está na versão 1.0 em release candidate (rc.6, de 20/11/2026), ainda sem a 1.0 estável ([versões](https://orm.drizzle.team/docs/latest-releases)).

## Alternativas consideradas

| Opção | Prós | Contras |
| --- | --- | --- |
| **Drizzle, com o drizzle-kit gerando SQL para `supabase/migrations/`** | Tipado e perto do SQL; `for update` e `skip locked` no próprio construtor de consultas; transações explícitas; gera migração em SQL puro, que a CLI do Supabase aplica; leve | A 1.0 ainda não é estável; o esquema em TypeScript é uma segunda descrição das tabelas, ao lado do domínio; o mapeamento para o domínio é escrito à mão |
| Prisma | O mais produtivo e o mais conhecido pelos agentes; migrações e tipos prontos | As migrações têm formato e histórico próprios (`prisma migrate`), que disputam com o `supabase migration up` da casa; `FOR UPDATE` e `SKIP LOCKED` só por SQL cru; o modelo gerado tende a vazar para o domínio |
| Kysely, com migrações SQL escritas à mão e tipos gerados do banco (kysely-codegen) | SQL explícito, ótimo para estudar; migração é só SQL do Supabase; nenhum esquema em TypeScript para manter | Toda migração escrita à mão; mais código de mapeamento; menos conhecido pelos agentes |
| TypeORM | O mais comum em projetos NestJS | Decorators e Active Record puxam o domínio para o ORM, contra o RNT-02; migrações próprias, com o mesmo problema do Prisma |

## Decisão

**Usar o Drizzle como construtor de consultas tipado, só dentro dos adaptadores de saída Postgres, com as migrações geradas em SQL pelo drizzle-kit em `supabase/migrations/` e aplicadas sempre pela CLI do Supabase.**

- **Onde mora:** o esquema Drizzle de cada módulo fica em `<modulo>/adaptadores/saida/postgres/` e só descreve as tabelas desse módulo (a posse das tabelas é do [ADR 0011](0011-fronteira-entre-modulos.md)). O repositório recebe e devolve objetos do domínio; nenhum tipo do Drizzle passa pelas portas.
- **Migrações:** o drizzle-kit gera o SQL a partir do esquema, com o nome no formato de data que a CLI do Supabase espera (`migrations.prefix: "supabase"` no `drizzle.config.ts`, opção da versão 0.31; conferir na 1.0), e a migração é revisada no PR como SQL. Quem aplica é sempre a CLI: `supabase db reset` no desenvolvimento e nos testes, `supabase migration up` na casa, `supabase db push` na nuvem. O drizzle-kit nunca aplica nada (`push` e `migrate` dele ficam fora dos scripts). O que o gerador não sabe escrever (função, gatilho, política) entra como migração SQL escrita à mão no mesmo diretório.
- **Transação:** um contexto de transação por caso de uso, guardado no `AsyncLocalStorage` e mantido em `plataforma/postgres/` ([ADR 0011](0011-fronteira-entre-modulos.md)), que os repositórios e a outbox usam sem a transação aparecer nas portas. A mudança e o evento da outbox ficam sempre na mesma transação (RNT-07).
- **Conexão:** `node-postgres` com pool. Na nuvem, o Lightsail chega ao Supabase pelo pooler em modo sessão, que aceita `FOR UPDATE` e transações longas (conferir no primeiro deploy).
- **Versão:** a mais nova estável no início do walking skeleton; se a 1.0 ainda estiver em release candidate, a 0.x estável, com a migração para a 1.0 como card próprio.

## Consequências

- O SQL que o desenho pede (bloqueios, `skip locked`, `on conflict`, índices parciais) fica tipado e legível, sem SQL cru espalhado.
- Uma fonte de migração só, em SQL, a mesma em dev, casa e nuvem; e a regra do ADR 0006 (a casa só migra com `supabase migration up`) continua valendo.
- O mapeamento linha → domínio é escrito à mão em cada repositório. É mais código, mas é o que mantém o domínio limpo, e a suíte de contrato do ADR 0007 o testa.
- Passa a ser obrigatório: a fitness function do RNT-20 proibir `drizzle-orm` fora de `adaptadores/saida/` e de `plataforma/postgres/`; o CI conferir que o esquema e as migrações não divergem (o `drizzle-kit generate` não gera nada novo); e nenhum script chamar `drizzle-kit push` ou `migrate`.
- Risco aceito: a 1.0 do Drizzle pode trazer mudança que quebre o que foi escrito na 0.x. A troca fica contida nos adaptadores e nos testes de contrato.

**Revisar quando:** o drizzle-kit deixar de gerar migração que a CLI do Supabase aceite; a 1.0 estável mudar o construtor de consultas de um jeito que custe mais que trocar de ferramenta; ou o Ninho deixar o Supabase.
