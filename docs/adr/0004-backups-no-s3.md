# 4. Backups num bucket S3 da AWS

Data: 03/12/2026

## Status

Aceita. Substitui, no [ADR 0002](0002-hospedagem-e-infraestrutura.md), a linha "Backups" (Cloudflare R2). O resto do ADR 0002 continua valendo.

## Contexto

O [ADR 0002](0002-hospedagem-e-infraestrutura.md) pôs os backups semanais (RNF-P-10) no Cloudflare R2 gratuito. Em 03/12/2026, a D4 do [design doc da Memória de gastos](../design/memoria-de-gastos-design-doc.md) levou as fotos dos cupons para o Supabase Storage, no lugar do R2, para não ter mais um ambiente a gerenciar. Com isso, os backups ficaram sendo a única razão para o Cloudflare existir no Ninho.

As forças em jogo:

- **Regra do ADR 0002:** tudo em plano gratuito, e a AWS é o único ambiente pago aceito, com teto de US$ 10 por mês. A AWS já está no Ninho (Lightsail, SNS, SQS).
- **Domínio de falha:** um backup só protege se não cair junto com o que ele copia. O Postgres e as fotos estão no Supabase.
- **Volume (estimativa):** dumps de poucas dezenas de megabytes por semana para uma família, com retenção limitada.

## Alternativas consideradas

| Opção | Prós | Contras |
| --- | --- | --- |
| **Bucket S3 privado na AWS** | Nenhum ambiente novo, porque a AWS já é usada; fora do Supabase; regra de ciclo de vida nativa para a retenção; acesso pelo GitHub Actions por OIDC, sem chave guardada | Pago (centavos por mês no volume estimado), dentro do teto de US$ 10 |
| Cloudflare R2 (manter o ADR 0002) | 10 GB grátis, sem custo de saída | Mais um ambiente, uma conta e um segredo só para o backup |
| Supabase Storage | Nenhum ambiente novo; grátis | **Eliminatória:** mesmo provedor do banco. Um problema na conta do Supabase leva o banco e o backup juntos. Também divide a cota de 1 GB com as fotos |

## Decisão

**Guardar os backups semanais num bucket S3 privado na AWS, na mesma conta do Lightsail.**

- O GitHub Actions roda o dump semanal do Postgres e do MongoDB, criptografa antes do envio e grava no bucket. A credencial é um papel IAM assumido por OIDC, com permissão só de escrita nesse bucket.
- O bucket bloqueia todo acesso público e tem versionamento desligado. Uma regra de ciclo de vida apaga as cópias com mais de 8 semanas.
- A chave de criptografia do dump fica fora da AWS (segredo do repositório e cópia guardada pelo administrador), para que acesso ao bucket não baste para ler os dados.
- O teste de restauração do RNF-P-10 baixa a cópia mais recente do bucket.

## Consequências

- O Cloudflare sai do Ninho: menos uma conta, um painel e um segredo.
- O backup fica num provedor diferente do banco, então uma falha no Supabase não leva a cópia junto.
- O backup passa a ser pago. O custo estimado é de centavos por mês e entra no alerta do AWS Budgets do ADR 0002.
- A conta da AWS concentra o backend e as cópias. Perder o acesso a ela não perde os dados do Supabase, mas perde as cópias até o próximo backup.
- Passa a ser obrigatório: papel IAM de escrita restrita, regra de ciclo de vida e alerta se o job semanal do GitHub Actions falhar.

**Revisar quando:** o custo do bucket passar de US$ 1 por mês, ou os dados do Ninho saírem do Supabase.
