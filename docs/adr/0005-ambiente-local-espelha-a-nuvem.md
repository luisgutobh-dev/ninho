# 5. Ambiente local espelha a nuvem, trocando só configuração

Data: 04/12/2026

## Status

Aceita em 10/12/2026. Substitui em parte o [ADR 0002](0002-hospedagem-e-infraestrutura.md): a menção ao LocalStack como emulador local de SNS e SQS (regra "Hexagonal"). O resto do ADR 0002 continua valendo. Substituída em parte pelo [ADR 0014](0014-perfil-casa-roda-em-ubuntu.md): a regra "Windows".

## Contexto

O mantenedor quer rodar a Memória de gastos na própria máquina antes de colocá-la na nuvem. O [ADR 0002](0002-hospedagem-e-infraestrutura.md) só diz que "localmente, o Docker Compose sobe Postgres, MongoDB, Redis e o LocalStack", e o [desenho de infraestrutura](../infraestrutura.md) tem uma linha só para o ambiente local. Faltam três respostas: o que roda localmente no lugar de cada peça de nuvem, como o ambiente sobe e o que muda entre local e nuvem.

As forças em jogo:

- **O que o MVP usa (fato):** pelo [design doc](../design/memoria-de-gastos-design-doc.md) (seção 3 e plano de entrega), o MVP usa só PWA, monólito NestJS, Postgres e Storage do Supabase. SNS, SQS, MongoDB, Redis e Notificações entram na fase 2.
- **Hexagonal (RNT-02):** cada peça externa fica atrás de uma porta. O ganho do ambiente local é testar o **mesmo adaptador** de produção. Trocar de adaptador fica para a versão simplificada (seção 9 do design doc), não para o ambiente local.
- **Testes de integração com containers reais** (seção 13 do design doc): Postgres, MongoDB e o emulador de SNS e SQS, também no CI do GitHub Actions.
- **Custo:** a regra do ADR 0002 (tudo grátis, AWS só onde não houver opção) vale também para as ferramentas locais. Nenhuma pode exigir plano pago nem cartão.
- **Mudança no LocalStack (fato, fev. a mar./2026):** a edição Community deixou de ser atualizada, e a imagem única exige conta e token de autenticação. Existe um plano gratuito para uso pessoal, com cadastro. Fontes: [InfoQ](https://www.infoq.com/news/2026/02/localstack-aws-community) e o [anúncio do LocalStack](https://blog.localstack.cloud/the-road-ahead-for-localstack/).
- **Máquina do mantenedor (fato):** Windows 64 bits. Docker no Windows roda pelo Docker Desktop com WSL 2.
- **Supabase local (fato):** a CLI do Supabase (`supabase start`) sobe em Docker as mesmas imagens da nuvem: Postgres, a API de Storage (com URL assinada), o Auth, o Studio e um servidor de e-mail de teste. Os serviços que não usamos podem ser desligados no `supabase/config.toml`.

## Alternativas consideradas

### Postgres e Storage

| Opção | Prós | Contras |
| --- | --- | --- |
| **CLI do Supabase (`supabase start`)** | Mesmas imagens e mesma versão do Postgres da nuvem; a API de Storage é a mesma, então o adaptador de fotos e a URL assinada são testados de verdade; migrações no formato que o Supabase aplica; já traz o Auth, se o ADR do login (D8) escolher Supabase Auth | Sobe vários containers (cerca de 1,5 a 2 GB de RAM com os extras desligados, estimativa); fica num projeto Docker próprio, fora do nosso `compose.yaml`; mais uma CLI para instalar |
| Imagem `postgres` pura e MinIO no lugar do Storage | Leve; tudo num `compose.yaml` só | O adaptador de fotos local fala S3 e o de produção fala com a API do Supabase: o adaptador que vai para produção nunca roda localmente. Versão e extensões do Postgres podem divergir do Supabase |
| Supabase auto-hospedado (`docker-compose` oficial do Supabase) | Mesmas imagens, controle total | Mais de dez serviços e segredos para manter; é o que a CLI já faz, com mais trabalho |

### SNS e SQS (fase 2)

| Opção | Prós | Contras |
| --- | --- | --- |
| **Floci** (MIT) | Sem conta, sem token; porta 4566, a mesma do LocalStack, então o SDK da AWS só muda o endpoint; SNS com entrega para SQS, SQS com DLQ e visibility timeout; também emula S3 | Projeto jovem; o suporte a filter policy do SNS não está documentado e precisa de spike |
| LocalStack com conta gratuita | O mais maduro e conhecido; filter policy e redrive conhecidos | Conta e token obrigatórios, inclusive no CI; o plano gratuito é para uso pessoal e pode mudar de novo |
| AWS Emulator (oficial da AWS, nov./2026) | Da própria AWS; testes de fidelidade públicos por serviço | No Windows exige construir a imagem a partir de um Dockerfile; a entrega entre serviços (SNS → SQS) não está confirmada; não avalia políticas de IAM |
| ElasticMQ | Estável, leve, só SQS | Não tem SNS: o fan-out não seria testado |

### Como subir o resto

| Opção | Prós | Contras |
| --- | --- | --- |
| **`compose.yaml` com perfis, mais a CLI do Supabase** | Um comando por peça; perfis ligam a fase 2 só quando ela existir; o CI usa as mesmas imagens pelo Testcontainers | Dois comandos para subir (Supabase e Compose), juntados num script |
| Tudo como processos instalados no Windows | Sem Docker | Versões diferentes da nuvem e do CI; nada se repete na máquina de outra pessoa ou de um agente |

## Decisão

**O ambiente local roda as mesmas peças da nuvem em Docker, e só a configuração muda: endpoints, chaves e flags. O adaptador é o mesmo de produção.**

| Peça na nuvem | Local | Como sobe | Fase |
| --- | --- | --- | --- |
| Postgres (Supabase) | Postgres da CLI do Supabase, mesma versão | `supabase start` | MVP |
| Storage (Supabase), bucket `cupons` | Storage da CLI do Supabase, mesmo bucket criado por migração | `supabase start` | MVP |
| Auth (se o ADR do login escolher Supabase Auth) | Auth da CLI do Supabase | `supabase start` | MVP, depende do ADR D8 |
| Monólito NestJS (Lightsail) | Processo no host com recarga (`npm run start:dev`) para desenvolver; a mesma imagem Docker do Lightsail no perfil `app`, para conferir o que vai para produção | `npm` ou `docker compose --profile app` | MVP |
| PWA (Vercel) | Servidor do Vite em `localhost`; o service worker e o Web Push funcionam em `localhost` sem HTTPS | `npm run dev` | MVP |
| Grafana Cloud | Imagem `grafana/otel-lgtm` (coletor OpenTelemetry, Grafana, Loki, Tempo e Prometheus); o monólito exporta por OTLP do mesmo jeito, só o endpoint muda | `docker compose --profile obs` | MVP, opcional |
| Sentry e PostHog | Desligados: sem DSN e sem chave, os SDKs não enviam; os eventos de produto vão para o log | Configuração | MVP |
| SNS e SQS | Floci, com tópicos, filas, DLQs e assinaturas criados pelo mesmo código de infraestrutura da AWS, apontado para o endpoint local | `docker compose --profile fase2` | Fase 2 |
| MongoDB Atlas | Imagem `mongo` na mesma versão maior do Atlas | `docker compose --profile fase2` | Fase 2 |
| Upstash Redis | Imagem `redis` (o Upstash fala o protocolo do Redis) | `docker compose --profile fase2` | Fase 2 |
| E-mail (Resend ou Brevo) | Mailpit, que recebe e mostra os e-mails sem enviar | `docker compose --profile fase2` | Fase 2 |
| S3 de backups | Não roda localmente: o dump semanal é do ambiente de produção | | |

Regras:

- **Mesmo adaptador, outra configuração.** Cada adaptador lê endpoint e credenciais de variáveis de ambiente. O arquivo `.env.example` versionado lista todas, com os valores locais; o `.env` real não entra no repositório.
- **Um comando para subir.** Um script (`scripts/dev-up`) roda `supabase start` e `docker compose up` com os perfis pedidos, e cria as filas e os tópicos no emulador quando o perfil `fase2` está ligado.
- **Versões fixadas.** As imagens têm tag fixa, igual à versão da nuvem quando houver (Postgres, MongoDB, Redis). Atualizar uma versão é um PR.
- **Serviços que não usamos ficam desligados** no `supabase/config.toml` (por exemplo Realtime, Edge Functions e Analytics), para caber na memória.
- **CI igual ao local.** Os testes de integração usam as mesmas imagens pelo Testcontainers no GitHub Actions.
- **Windows.** Docker Desktop com WSL 2, e o repositório clonado dentro do sistema de arquivos do WSL, não em `C:\`, para os volumes não ficarem lentos.
- **Spike antes da fase 2:** confirmar no Floci a filter policy por tipo de evento, o redrive da DLQ e o `maxReceiveCount`. Se algum falhar, o emulador passa a ser o LocalStack com conta gratuita, e isso entra como ADR novo, que substitui esta parte.

## Consequências

- O adaptador de fotos e a URL assinada são testados localmente contra a mesma API do Supabase da nuvem; as diferenças entre local e nuvem ficam só no `.env`.
- O MVP sobe com uma CLI e um script. A fase 2 é ligar um perfil, sem refazer o ambiente.
- O ambiente local pede mais memória: a pilha do Supabase mais o Docker Desktop disputam a RAM com o editor. Se faltar, o primeiro corte é o perfil `obs`.
- Duas ferramentas sobem o ambiente (CLI do Supabase e Docker Compose), em vez de um arquivo só.
- O emulador de SNS e SQS é um projeto jovem. Um comportamento diferente da AWS pode passar nos testes locais e falhar em produção; o spike e o primeiro deploy da fase 2 reduzem esse risco, e as filas de produção têm os alarmes do [desenho de infraestrutura](../infraestrutura.md).
- Emuladores não avaliam IAM como a AWS. As permissões mínimas de produção são conferidas no deploy, não localmente.
- Passam a ser obrigatórios na fundação (passo 10 do [processo](../processos.md)): `compose.yaml`, `supabase/config.toml`, `.env.example` e `scripts/dev-up`, com um README de como subir.

**Revisar quando:** o Floci falhar no spike ou for abandonado; o Supabase mudar a CLI local de um jeito que tire o Storage ou o Auth; a máquina não aguentar a pilha; ou o Ninho trocar o Postgres ou o Storage de fornecedor.
