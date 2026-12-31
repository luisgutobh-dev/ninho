# Infraestrutura do Ninho

03/12/2026 · Versão 0.3, com a Memória de gastos (07/12/2026: desenhos na notação de implantação do C4; 24/12/2026: Identidade e família, e peças comparadas nos três ambientes)

Um desenho único de onde roda cada peça do Ninho, montado a partir dos design docs dos módulos e dos ADRs. É a visão de implantação do C4: um diagrama por ambiente (nuvem, local e casa), com os mesmos contêineres dos níveis 1 e 2 em [`arquitetura.md`](arquitetura.md). Este arquivo não decide nada: ele junta o que os design docs e os ADRs já decidiram. Quando os dois divergirem, valem o ADR e o design doc, e este arquivo é corrigido.

**Módulos cobertos**

| Módulo | Design doc | Neste desenho |
| --- | --- | --- |
| Identidade e família | [identidade-e-familia-design-doc.md](design/identidade-e-familia-design-doc.md) | Sim |
| Memória de gastos | [memoria-de-gastos-design-doc.md](design/memoria-de-gastos-design-doc.md) | Sim |
| Rotina | Ainda não tem | Entra quando o design doc existir |
| Agenda e lembretes | Ainda não tem | Entra quando o design doc existir |
| Consumo | Ainda não tem | Entra quando o design doc existir |
| Despensa | Ainda não tem | Entra quando o design doc existir |

As peças compartilhadas (Identidade, Notificações, observabilidade, CI/CD, backup) aparecem desde já, porque a Memória de gastos depende delas. A Identidade e família é o primeiro módulo a subir, junto com a fundação.

**Fontes:** [ADR 0002](adr/0002-hospedagem-e-infraestrutura.md) (hospedagem e mensageria), [ADR 0003](adr/0003-notificacoes-recebe-so-comandos.md) (Notificações recebe só comandos), [ADR 0004](adr/0004-backups-no-s3.md) (backups no S3) [ADR 0005](adr/0005-ambiente-local-espelha-a-nuvem.md) (ambiente local), [ADR 0006](adr/0006-mvp-roda-no-pc-de-casa-antes-da-nuvem.md) (MVP no PC de casa), [ADR 0008](adr/0008-login-com-supabase-auth-atras-da-acl.md) (login), [ADR 0013](adr/0013-dependente-entra-no-tailscale-da-casa.md) (dependente no Tailscale), [ADR 0014](adr/0014-perfil-casa-roda-em-ubuntu.md) (casa em Ubuntu e deploy), [ADR 0015](adr/0015-backup-da-casa-espera-a-memoria-de-gastos.md) (backup da casa adiado) e a D4 do design doc da Memória de gastos (fotos no Supabase Storage).

## Desenho global

Este é o diagrama de implantação (*deployment*) do [C4](arquitetura.md) para a nuvem, o ambiente de produção a partir da fase 2 ([ADR 0006](adr/0006-mvp-roda-no-pc-de-casa-antes-da-nuvem.md)). Cada caixa externa é um **nó**: um serviço, uma máquina ou um ambiente onde algo roda. Dentro dos nós ficam as **instâncias dos contêineres**, com os mesmos nomes do [nível 2](arquitetura.md#nível-2-contêineres). Nós de infraestrutura (filas, CI, observabilidade) aparecem sem contêiner dentro. Os outros ambientes têm diagrama próprio: [local](#ambiente-local) e [casa](#perfil-casa-a-família-usa-o-mvp-no-pc-antes-da-nuvem).

Cada peça aparece uma vez só, mesmo que vários módulos a usem. Os detalhes (filas, tópicos, buckets, coleções, fases) ficam na seção de cada módulo, em "Infraestrutura por módulo".

```mermaid
flowchart LR
  subgraph NAV["Chrome no celular ou no computador · [Nó: navegador]"]
    PWA["<b>PWA</b><br/>[Contêiner: React]"]
  end
  subgraph AND["Celulares dos responsáveis · [Nó: Android]"]
    CAP["<b>App de captura</b><br/>[Contêiner: Android]"]
  end

  subgraph VERCEL["Vercel · [Nó: hospedagem estática, grátis]"]
    EST["<b>Build do PWA</b><br/>[arquivos estáticos]"]
  end

  subgraph AWS["AWS · [Nó: único ambiente pago]"]
    subgraph LS["Lightsail 1 GB · [Nó: Linux com Docker]"]
      MONO["<b>Monólito modular</b><br/>[Contêiner: NestJS]"]
      NOTIF["<b>Notificações</b><br/>[Contêiner: Go, depois da extração]"]
    end
    SNS[["<b>SNS</b><br/>[Nó de infraestrutura]"]]
    SQS[["<b>SQS + DLQ</b><br/>[Nó de infraestrutura]"]]
    S3[("<b>S3</b><br/>[Nó: backups]")]
  end

  subgraph SUPA["Supabase · [Nó: grátis]"]
    PG[("<b>Banco transacional</b><br/>[Contêiner: PostgreSQL]")]
    ST[("<b>Armazenamento de objetos</b><br/>[Contêiner: Supabase Storage]")]
  end
  subgraph ATLAS["MongoDB Atlas · [Nó: grátis]"]
    MONGO[("<b>Banco de documentos</b><br/>[Contêiner: MongoDB]")]
  end
  subgraph UPS["Upstash · [Nó: grátis]"]
    REDIS[("<b>Cache</b><br/>[Contêiner: Redis]")]
  end

  GHA["<b>GitHub Actions</b><br/>[Nó de infraestrutura: CI/CD]"]
  OBS["<b>Grafana Cloud · Sentry · PostHog</b><br/>[Nó de infraestrutura: observabilidade]"]
  GCAL["<b>Google Calendar</b><br/>[Sistema externo]"]

  NAV -- "baixa o PWA [HTTPS]" --> EST
  PWA -- "REST e WebSocket [HTTPS]" --> MONO
  PWA -- "URL assinada [HTTPS]" --> ST
  CAP -- "compras capturadas [HTTPS]" --> MONO
  MONO -- "SQL [TLS]" --> PG
  MONO --> MONGO
  MONO --> REDIS
  MONO -- "publica" --> SNS
  SNS --> SQS
  MONO -- "comandos" --> SQS
  SQS -- "consome" --> MONO
  SQS -- "consome" --> NOTIF
  NOTIF -- "Web Push" --> PWA
  MONO <-- "API e webhooks" --> GCAL
  GHA -- "deploy" --> LS
  GHA -- "dump semanal, OIDC" --> S3
  MONO -.-> OBS
  PWA -.-> OBS

  classDef conteiner fill:#438DD5,stroke:#2E6295,color:#fff
  classDef infra fill:#ffffff,stroke:#666666,color:#000
  classDef externo fill:#999999,stroke:#6B6B6B,color:#fff
  class PWA,CAP,MONO,NOTIF,PG,ST,MONGO,REDIS conteiner
  class EST,SNS,SQS,S3,GHA,OBS infra
  class GCAL externo
  style NAV fill:#ffffff,stroke:#888888
  style AND fill:#ffffff,stroke:#888888
  style VERCEL fill:#ffffff,stroke:#888888
  style AWS fill:#ffffff,stroke:#888888
  style LS fill:#ffffff,stroke:#888888
  style SUPA fill:#ffffff,stroke:#888888
  style ATLAS fill:#ffffff,stroke:#888888
  style UPS fill:#ffffff,stroke:#888888
```

O banco próprio de Notificações (RNT-11) entra aqui quando o ADR da extração escolher onde ele roda.

### Peças

Cada linha é uma peça e cada coluna de ambiente diz como ela roda ali. O código e os adaptadores da aplicação são os mesmos nos três; mudam endereços, chaves e flags.

- **Nuvem:** a produção a partir da fase 2 ([ADR 0002](adr/0002-hospedagem-e-infraestrutura.md)).
- **Desenvolvimento:** a máquina do mantenedor, com dados fictícios ([ADR 0005](adr/0005-ambiente-local-espelha-a-nuvem.md)). Detalhe em [Ambiente local](#ambiente-local).
- **Casa:** o PC do mantenedor com os dados reais da família, só no MVP, até a mudança para a nuvem ([ADR 0006](adr/0006-mvp-roda-no-pc-de-casa-antes-da-nuvem.md)). Detalhe em [Perfil casa](#perfil-casa-a-família-usa-o-mvp-no-pc-antes-da-nuvem).

| Peça | Papel | Nuvem (produção) | Desenvolvimento | Casa | Módulos que usam |
| --- | --- | --- | --- | --- | --- |
| PWA | Telas, banco local e fila de envio offline | Vercel (grátis) | Vite em `localhost`, com recarga | Build do Vite servido pelo Caddy, em HTTPS pelo `tailscale serve` | Identidade e família, Memória de gastos |
| App de captura | Lê notificações de compra e envia à API | Celular Android, fora da loja (fase 2) | Ainda sem definição: o ADR 0005 não cobre | Não roda: a captura começa na nuvem | Memória de gastos |
| Monólito NestJS | Um módulo por bounded context, outbox, jobs | AWS Lightsail (pago) | `npm run start:dev` na máquina; a mesma imagem Docker do Lightsail no perfil `app` | A mesma imagem Docker do Lightsail, sempre ligada, com HTTPS pelo `tailscale serve` | Identidade e família, Memória de gastos |
| Notificações | Entrega de avisos por Web Push e e-mail | AWS Lightsail (módulo do monólito, depois container Go; fase 2) | Dentro do monólito; o Web Push funciona em `localhost` e o e-mail cai no Mailpit, perfil `fase2` | Não roda (fase 2) | Memória de gastos |
| SNS | Eventos públicos entre contextos | AWS (cota grátis; fase 2) | Floci (emulador), perfil `fase2` | Não roda (fase 2) | Memória de gastos |
| SQS + DLQ | Uma fila por consumidor e comandos para Notificações | AWS (cota grátis; fase 2) | Floci (emulador), perfil `fase2` | Não roda (fase 2) | Memória de gastos |
| S3 | Backups criptografados | AWS (pago, centavos) | Não roda: o dump semanal é só da produção | Ainda não existe: chega antes do primeiro gasto real, com destino a decidir ([ADR 0015](adr/0015-backup-da-casa-espera-a-memoria-de-gastos.md)) | Todos |
| Postgres | Banco transacional e outbox | Supabase (grátis) | CLI do Supabase, mesma versão da nuvem | Segunda pilha da CLI do Supabase (`ninho-casa`), com os dados da família e sem reset | Identidade e família, Memória de gastos |
| Auth (provedor de login) | Contas, link mágico e código, sessão | Supabase (grátis), com o SMTP de uma conta Gmail dedicada | Auth da CLI do Supabase; os e-mails caem na caixa de teste da CLI | Auth da pilha `ninho-casa`, com o mesmo SMTP do Gmail e a URL de retorno no endereço do Tailscale | Identidade e família |
| Storage | Arquivos dos usuários (fotos) | Supabase (grátis) | CLI do Supabase, mesma API da nuvem | Pilha `ninho-casa`; a URL assinada usa o endereço do Tailscale | Memória de gastos |
| MongoDB Atlas | Documentos com expiração | Atlas (grátis; fase 2) | Imagem `mongo`, perfil `fase2` | Não roda (fase 2) | Memória de gastos |
| Upstash Redis | Cache, placar e rate limit | Upstash (grátis; fase 2) | Imagem `redis`, perfil `fase2` | Não roda (fase 2) | Memória de gastos |
| GitHub Actions | CI, deploy e dump semanal | GitHub (grátis) | Não roda; os testes de integração usam na máquina as mesmas imagens do CI, pelo Testcontainers | Só o CI, no GitHub. No PC, o systemd sobe a pilha com `scripts/casa-up` e busca a `main` com o CI verde para instalar | Todos |
| Observabilidade | Traces, métricas, erros e eventos de produto | Grafana Cloud, Sentry, PostHog (grátis) | `grafana/otel-lgtm` no lugar do Grafana Cloud, perfil `obs` (opcional); Sentry e PostHog desligados | Desligada; logs no Docker. O PostHog entra se a medição do MVP precisar | Todos |

A coluna "Módulos que usam" cresce a cada design doc novo. Um componente novo só entra no desenho global se nenhum dos que já existem servir, e entra na tabela com os três ambientes preenchidos.

## Infraestrutura por módulo

### Memória de gastos

Fonte: [design doc da Memória de gastos](design/memoria-de-gastos-design-doc.md).

#### Desenho

Diagrama de implantação do recorte da Memória de gastos, na nuvem: os mesmos nós do desenho global, com o nome de cada fila, tópico e bucket e a fase em que entra.

```mermaid
flowchart LR
  subgraph NAV["Chrome dos responsáveis · [Nó: navegador]"]
    PWA["<b>PWA</b><br/>[Contêiner: React]<br/>banco local e fila de envio offline"]
  end
  subgraph AND["Celular Android · [Nó: Android] · fase 2"]
    CAP["<b>App de captura</b><br/>[Contêiner: Android]<br/>fila local"]
  end

  subgraph VERCEL["Vercel · [Nó: hospedagem estática, grátis]"]
    EST["<b>Build do PWA</b><br/>[arquivos estáticos]"]
  end

  subgraph AWS["AWS · [Nó: único ambiente pago, até US$ 10/mês]"]
    subgraph LS["Lightsail 1 GB · [Nó: Linux com Docker, ~US$ 7/mês]"]
      MONO["<b>Monólito modular</b><br/>[Contêiner: NestJS]<br/>módulos conciliacao e captura,<br/>relay da outbox, jobs"]
      NOTIF["<b>Notificações</b><br/>[Contêiner: módulo do monólito;<br/>Go depois da extração] · fase 2"]
    end
    SNS[["<b>SNS · tópico ninho-conciliacao</b><br/>[Nó de infraestrutura] · fase 2"]]
    SQSC[["<b>SQS · conciliacao-compras + DLQ</b><br/>[Nó de infraestrutura] · fase 2"]]
    SQSN[["<b>SQS · notificacoes-entregas + DLQ</b><br/>[Nó de infraestrutura] · fase 2"]]
    S3[("<b>S3 · backups criptografados</b><br/>[Nó] · 8 semanas")]
  end

  subgraph SUPA["Supabase · [Nó: grátis]"]
    PG[("<b>Banco transacional</b><br/>[Contêiner: PostgreSQL]<br/>anotações, meios de pagamento,<br/>fechamentos, capturas, outbox, auditoria")]
    ST[("<b>Armazenamento de objetos</b><br/>[Contêiner: Supabase Storage]<br/>bucket privado cupons, 30 dias")]
  end
  subgraph ATLAS["MongoDB Atlas · [Nó: grátis] · fase 2"]
    MONGO[("<b>Banco de documentos</b><br/>[Contêiner: MongoDB]<br/>texto bruto, TTL de 90 dias")]
  end
  subgraph UPS["Upstash · [Nó: grátis] · fase 2"]
    REDIS[("<b>Cache</b><br/>[Contêiner: Redis]<br/>rate limit da captura")]
  end

  GHA["<b>GitHub Actions</b><br/>[Nó de infraestrutura]<br/>CI, deploy, dump semanal"]
  OBS["<b>Grafana Cloud · Sentry · PostHog</b><br/>[Nó de infraestrutura, grátis]"]

  NAV -- "baixa o PWA [HTTPS]" --> EST
  PWA -- "REST [HTTPS]" --> MONO
  PWA -- "URL assinada [HTTPS]" --> ST
  CAP -. "compras capturadas [HTTPS]" .-> MONO
  MONO -- "SQL [TLS]" --> PG
  MONO -.-> MONGO
  MONO -.-> REDIS
  MONO -. "outbox: CompraCapturada" .-> SNS
  SNS -.-> SQSC
  SQSC -.-> MONO
  MONO -. "outbox: EnviarAviso" .-> SQSN
  SQSN -.-> NOTIF
  NOTIF -. "Web Push" .-> PWA
  GHA -- "deploy" --> LS
  GHA -- "dump semanal, OIDC" --> S3
  PG -.-> GHA
  MONO -.-> OBS
  PWA -.-> OBS

  classDef conteiner fill:#438DD5,stroke:#2E6295,color:#fff
  classDef conteinerDepois fill:#438DD5,stroke:#2E6295,color:#fff,stroke-dasharray:5 5
  classDef infra fill:#ffffff,stroke:#666666,color:#000
  classDef infraDepois fill:#ffffff,stroke:#666666,color:#000,stroke-dasharray:5 5
  class PWA,MONO,PG,ST conteiner
  class CAP,NOTIF,MONGO,REDIS conteinerDepois
  class EST,S3,GHA,OBS infra
  class SNS,SQSC,SQSN infraDepois
  style NAV fill:#ffffff,stroke:#888888
  style AND fill:#ffffff,stroke:#888888
  style VERCEL fill:#ffffff,stroke:#888888
  style AWS fill:#ffffff,stroke:#888888
  style LS fill:#ffffff,stroke:#888888
  style SUPA fill:#ffffff,stroke:#888888
  style ATLAS fill:#ffffff,stroke:#888888
  style UPS fill:#ffffff,stroke:#888888
```

Borda tracejada e "fase 2" entram com a captura automática; o MVP usa só PWA, monólito, Postgres e Storage. Setas tracejadas sem fase são leitura ou telemetria.

#### O que está onde

| Ambiente | Peça | Módulos que usam | Fase | Fonte |
| --- | --- | --- | --- | --- |
| Vercel (grátis) | PWA React, com banco local e fila de envio offline | Memória de gastos | MVP | ADR 0002 |
| AWS Lightsail (pago) | Monólito NestJS: módulo `conciliacao`, relay da outbox, job de retenção das fotos | Memória de gastos | MVP | ADR 0002 |
| AWS Lightsail (pago) | Notificações: módulo do monólito até a extração, depois container Go na mesma instância | Memória de gastos (pergunta "o que foi isso?") | Fase 2 | ADR 0002, ADR 0003 |
| AWS SNS (cota grátis) | Tópico `ninho-conciliacao` (`CompraCapturada`, `LancamentoConciliado`) | Memória de gastos | Fase 2 | ADR 0002, ADR 0003 |
| AWS SQS (cota grátis) | `conciliacao-compras` e `notificacoes-entregas`, cada uma com DLQ | Memória de gastos, Notificações | Fase 2 | ADR 0002, ADR 0003 |
| AWS S3 (pago, centavos) | Bucket privado de backups, dump criptografado, 8 semanas | Todos | MVP | ADR 0004 |
| Supabase (grátis) | Postgres: anotações, meios de pagamento, fechamentos, outbox, auditoria | Memória de gastos | MVP | ADR 0002 |
| Supabase (grátis) | Storage: bucket privado `cupons`, URL assinada, retenção de 30 dias | Memória de gastos | MVP (atrás da flag `foto-cupom`) | Design doc, D4 |
| MongoDB Atlas (grátis) | Texto bruto das notificações de compra, TTL de 90 dias | Memória de gastos | Fase 2 | Design doc, D5 |
| Upstash (grátis) | Redis para o rate limit da API de captura | Memória de gastos | Fase 2 | Design doc |
| Celular (fora da loja) | App Android de captura, com fila local | Memória de gastos | Fase 2 | Design doc |
| GitHub Actions (grátis) | CI, deploy no Lightsail, dump semanal para o S3 | Todos | Fundação | ADR 0002, ADR 0004 |
| Grafana Cloud, Sentry, PostHog (grátis) | Traces e métricas, erros, eventos de produto | Todos | MVP | ADR 0002 |
| Local | CLI do Supabase (Postgres, Storage) e Docker Compose; fase 2 com Floci (SNS e SQS), MongoDB, Redis e Mailpit | Memória de gastos | Desenvolvimento | ADR 0005 |

### Identidade e família

Fonte: [design doc da Identidade e família](design/identidade-e-familia-design-doc.md). O módulo não traz contêiner novo: usa o PWA, o monólito e o Postgres da fundação. O que ele acrescenta é o provedor de login e o SMTP do e-mail de entrada, os dois decididos no [ADR 0008](adr/0008-login-com-supabase-auth-atras-da-acl.md).

#### Desenho

Diagrama de implantação do recorte da Identidade e família, na nuvem. No perfil casa, o mesmo desenho roda no PC, como em "Perfil casa" abaixo.

```mermaid
flowchart LR
  subgraph NAV["Chrome dos três membros · [Nó: navegador]"]
    PWA["<b>PWA</b><br/>[Contêiner: React]<br/>guarda a sessão do provedor"]
  end
  subgraph VERCEL["Vercel · [Nó: hospedagem estática, grátis]"]
    EST["<b>Build do PWA</b><br/>[arquivos estáticos]"]
  end
  subgraph AWS["AWS · [Nó]"]
    subgraph LS["Lightsail 1 GB · [Nó: Linux com Docker]"]
      MONO["<b>Monólito modular</b><br/>[Contêiner: NestJS]<br/>módulo identidade, guarda global,<br/>job diário de limpeza"]
    end
  end
  subgraph SUPA["Supabase · [Nó: grátis]"]
    PG[("<b>Banco transacional</b><br/>[Contêiner: PostgreSQL]<br/>esquema identidade")]
    AUTH["<b>Provedor de login</b><br/>[Supabase Auth]<br/>contas, link mágico, código, sessão"]
  end
  SMTP["<b>SMTP do e-mail de entrada</b><br/>[Conta Gmail dedicada]"]
  MAIL["<b>Caixa de e-mail de cada pessoa</b><br/>[Sistema externo]"]

  NAV -- "baixa o PWA [HTTPS]" --> EST
  PWA -- "REST com o token [HTTPS]" --> MONO
  PWA -- "pede link ou código, renova a sessão [HTTPS]" --> AUTH
  MONO -- "SQL [TLS]" --> PG
  MONO -- "chaves públicas; API admin [HTTPS]" --> AUTH
  AUTH -- "envia [SMTP, TLS]" --> SMTP
  SMTP --> MAIL

  classDef conteiner fill:#438DD5,stroke:#2E6295,color:#fff
  classDef infra fill:#ffffff,stroke:#666666,color:#000
  classDef externo fill:#999999,stroke:#6B6B6B,color:#fff
  class PWA,MONO,PG conteiner
  class EST,AUTH,SMTP infra
  class MAIL externo
  style NAV fill:#ffffff,stroke:#888888
  style VERCEL fill:#ffffff,stroke:#888888
  style AWS fill:#ffffff,stroke:#888888
  style LS fill:#ffffff,stroke:#888888
  style SUPA fill:#ffffff,stroke:#888888
```

#### O que está onde

| Ambiente | Peça | Fase | Fonte |
| --- | --- | --- | --- |
| Vercel (grátis) | Telas Entrar, Criar família, Família, Convidar e Meu perfil | Walking skeleton | ADR 0002 |
| AWS Lightsail (pago) | Módulo `identidade`, guarda global de autorização, job diário (convites encerrados, contas sem família há 7 dias) | Walking skeleton | Design doc, seções 3 e 5 |
| Supabase (grátis) | Postgres: esquema `identidade` (famílias, membros, convites, histórico, acessos negados) | Walking skeleton | Design doc, seção 5 |
| Supabase (grátis) | Auth: contas, link mágico e código, sessão; chave de serviço só no Lightsail | Walking skeleton | ADR 0008 |
| Gmail (grátis) | Conta dedicada como SMTP do Auth, com senha de app como segredo | Walking skeleton | ADR 0008 |
| Local | Auth da CLI do Supabase; os e-mails caem na caixa de teste da CLI | Desenvolvimento | ADR 0005 |
| Casa | Auth da pilha `ninho-casa`, com o mesmo SMTP do Gmail e a URL de retorno no endereço `*.ts.net`; os três membros no Tailscale, inclusive o dependente | MVP | ADR 0006, ADR 0013 |

Custo do módulo: US$ 0.

### Rotina, Agenda e lembretes, Consumo e Despensa

Entram aqui, cada um com a sua seção, quando tiverem design doc.

## Ambiente local

Fonte: [ADR 0005](adr/0005-ambiente-local-espelha-a-nuvem.md). As mesmas peças da nuvem rodam em Docker na máquina do mantenedor, e só a configuração muda (endpoints, chaves e flags no `.env`). O adaptador é o mesmo de produção.

```mermaid
flowchart LR
  subgraph HOST["Máquina do mantenedor · [Nó: Ubuntu, Docker Engine]"]
    subgraph NAV["Navegador · [Nó: localhost]"]
      PWA["<b>PWA</b><br/>[Contêiner: React]"]
    end
    VITE["<b>Vite dev server</b><br/>[Nó: processo no host]<br/>serve o PWA"]
    MONO["<b>Monólito modular</b><br/>[Contêiner: NestJS]<br/>npm start:dev ou imagem do Lightsail"]

    subgraph SUPA["CLI do Supabase · [Nó: supabase start]"]
      PG[("<b>Banco transacional</b><br/>[Contêiner: PostgreSQL]")]
      ST[("<b>Armazenamento de objetos</b><br/>[Contêiner: Supabase Storage]<br/>bucket cupons")]
      AUTH["<b>Auth</b><br/>[provedor de login]"]
    end

    subgraph COMPOSE["Docker Compose · [Nó: perfis]"]
      OBS["<b>otel-lgtm</b><br/>[Nó de infraestrutura] · perfil obs"]
      FLOCI[["<b>Floci · SNS e SQS</b><br/>[Nó de infraestrutura] · perfil fase2"]]
      MONGO[("<b>Banco de documentos</b><br/>[Contêiner: MongoDB] · perfil fase2")]
      REDIS[("<b>Cache</b><br/>[Contêiner: Redis] · perfil fase2")]
      MAIL["<b>Mailpit</b><br/>[Nó de infraestrutura] · perfil fase2"]
    end
  end

  NAV -- "baixa o PWA" --> VITE
  PWA -- "REST" --> MONO
  PWA -- "URL assinada" --> ST
  MONO --> PG
  MONO --> ST
  MONO -.-> OBS
  MONO -.-> FLOCI
  MONO -.-> MONGO
  MONO -.-> REDIS
  MONO -.-> MAIL

  classDef conteiner fill:#438DD5,stroke:#2E6295,color:#fff
  classDef conteinerDepois fill:#438DD5,stroke:#2E6295,color:#fff,stroke-dasharray:5 5
  classDef infra fill:#ffffff,stroke:#666666,color:#000
  classDef infraDepois fill:#ffffff,stroke:#666666,color:#000,stroke-dasharray:5 5
  class PWA,MONO,PG,ST conteiner
  class MONGO,REDIS conteinerDepois
  class VITE,OBS,AUTH infra
  class FLOCI,MAIL infraDepois
  style HOST fill:#ffffff,stroke:#888888
  style NAV fill:#ffffff,stroke:#888888
  style SUPA fill:#ffffff,stroke:#888888
  style COMPOSE fill:#ffffff,stroke:#888888
```

| Peça na nuvem | Local | Fase |
| --- | --- | --- |
| Postgres, Auth e Storage (Supabase) | CLI do Supabase, mesmas imagens, com as portas presas ao próprio PC pelo `scripts/dev-up`. O Storage fica desligado até a Memória de gastos | MVP |
| Monólito (Lightsail) | Processo no host; a mesma imagem Docker no perfil `app` | MVP |
| PWA (Vercel) | Vite em `localhost` (service worker e Web Push funcionam sem HTTPS) | MVP |
| Grafana Cloud | `grafana/otel-lgtm`, perfil `obs`. Recebe também tokens e custo do Claude Code (RNT-24), sem conteúdo nem conta | MVP, opcional |
| Sentry e PostHog | Desligados (sem DSN nem chave) | MVP |
| SNS e SQS | Floci, perfil `fase2` (spike antes) | Fase 2 |
| MongoDB Atlas, Upstash Redis | Imagens `mongo` e `redis`, perfil `fase2` | Fase 2 |
| E-mail | Mailpit, perfil `fase2` | Fase 2 |
| S3 de backups | Não roda localmente | |

Custo: US$ 0. Nenhuma ferramenta local exige conta paga ou token.

### Perfil casa: a família usa o MVP no PC antes da nuvem

Fontes: [ADR 0006](adr/0006-mvp-roda-no-pc-de-casa-antes-da-nuvem.md), [ADR 0014](adr/0014-perfil-casa-roda-em-ubuntu.md) e [ADR 0015](adr/0015-backup-da-casa-espera-a-memoria-de-gastos.md). Uma segunda pilha, separada da de desenvolvimento, com os dados reais da família, até a mudança para a nuvem.

```mermaid
flowchart LR
  subgraph TS["Rede privada Tailscale · [Nó: grátis]"]
    subgraph CEL["Celulares dos responsáveis · [Nó: Chrome + Tailscale]"]
      PWA["<b>PWA</b><br/>[Contêiner: React]"]
    end
    subgraph PC["PC do mantenedor · [Nó: Ubuntu, Docker Engine]"]
      SERVE["<b>tailscale serve</b><br/>[Nó de infraestrutura]<br/>HTTPS *.ts.net"]
      CADDY["<b>Caddy</b><br/>[Nó de infraestrutura]<br/>serve o build do PWA"]
      MONO["<b>Monólito modular</b><br/>[Contêiner: NestJS]<br/>imagem do Lightsail"]
      subgraph SUPA["CLI do Supabase · [Nó: pilha ninho-casa]"]
        PG[("<b>Banco transacional</b><br/>[Contêiner: PostgreSQL]")]
        ST[("<b>Armazenamento de objetos</b><br/>[Contêiner: Supabase Storage]<br/>cupons")]
      end
      DEP["<b>Deploy</b><br/>[Nó de infraestrutura: timer do systemd]<br/>a cada 4 horas"]
    end
  end
  GH["<b>GitHub</b><br/>[Nó de infraestrutura: main e CI]"]

  PWA -- "HTTPS" --> SERVE
  SERVE --> CADDY
  SERVE --> MONO
  SERVE -- "URL assinada" --> ST
  MONO --> PG
  MONO --> ST
  DEP -- "busca a main com o CI verde [HTTPS]" --> GH
  DEP -- "instala" --> MONO
  DEP -- "instala" --> CADDY

  classDef conteiner fill:#438DD5,stroke:#2E6295,color:#fff
  classDef infra fill:#ffffff,stroke:#666666,color:#000
  class PWA,MONO,PG,ST conteiner
  class SERVE,CADDY,DEP,GH infra
  style TS fill:#ffffff,stroke:#888888
  style CEL fill:#ffffff,stroke:#888888
  style PC fill:#ffffff,stroke:#888888
  style SUPA fill:#ffffff,stroke:#888888
```

| Peça | No PC, perfil casa | Custo |
| --- | --- | --- |
| Postgres, Storage, Auth | Segunda pilha da CLI do Supabase (`ninho-casa`), sem reset; o Auth envia pelo SMTP do Gmail (ADR 0008). A chave de assinatura e os outros segredos do Auth são próprios, criados no PC pelo `scripts/casa-up` em `~/.config/ninho-casa`: os padrões da CLI são públicos e abririam a administração do Auth. O Auth recusa senha e exige confirmar o e-mail. O Storage fica desligado até a Memória de gastos | US$ 0 |
| Monólito | Imagem do Lightsail (`Dockerfile`), `restart: unless-stopped`, sem root e com o disco só para leitura | US$ 0 |
| PWA | Build do Vite servido pelo Caddy | US$ 0 |
| Entrada HTTPS | Tailscale Personal (`tailscale serve`), para os três membros da família, só nas portas publicadas ([ADR 0013](adr/0013-dependente-entra-no-tailscale-da-casa.md)) | US$ 0 |
| Backup | Ainda não existe. Nenhum gasto real entra antes de um backup automático restaurado com sucesso ([ADR 0015](adr/0015-backup-da-casa-espera-a-memoria-de-gastos.md)) | US$ 0 |
| Deploy | Timer do systemd que busca a `main` com o CI verde, copia o banco no próprio PC se houver migração, migra e troca a versão ([ADR 0014](adr/0014-perfil-casa-roda-em-ubuntu.md)) | US$ 0 |
| Fase 2 | Não roda na casa; começa na nuvem | |

**Inicialização:** o serviço `ninho-casa@<usuário>` do systemd roda o `scripts/casa-up` ao ligar o PC, a partir de `~/ninho-casa`, uma cópia do repositório separada da de desenvolvimento.

**Portas**, todas só em `127.0.0.1`, pela rede Docker `ninho-casa-local`, que troca o endereço padrão de publicação. O `scripts/casa-status` acusa a que abrir para fora do PC, e o `scripts/casa-portas` confere de outro aparelho.

| Porta | Peça |
| --- | --- |
| 15300 | Monólito |
| 15321 | API do Supabase, com o Auth. No Tailscale entra só o caminho `/auth/v1` (card #122) |
| 15322 | Postgres |
| 15380 | PWA |

A mudança para a nuvem acontece quando o critério de parada do PRD do módulo for avaliado e a fase 2 for começar, ou antes, se o PC atrapalhar o uso. O roteiro está no ADR 0006.

## Gastos estimados

Estimativa para uma família, com os preços de referência de dez/2026. Confira no console de cada serviço antes do primeiro deploy.

| Peça | Como cobra | Uso estimado | Custo por mês |
| --- | --- | --- | --- |
| AWS Lightsail 1 GB | Preço fixo, com IPv4, disco e cota de tráfego incluídos | Uma instância sempre ligada | Cerca de US$ 7 |
| Snapshots do Lightsail | Por GB guardado | Opcional; um snapshot antes de cada mudança grande, apagado depois | Centavos, se houver |
| AWS S3 (backups) | Por GB guardado e por requisição | Até 8 dumps semanais de poucas dezenas de MB | Centavos |
| AWS SNS | Cota gratuita permanente de 1 milhão de publicações | Algumas centenas de eventos por mês | US$ 0 |
| AWS SQS | Cota gratuita permanente de 1 milhão de requisições | Cerca de 260 mil (2 filas com long polling de 20 s) mais as mensagens | US$ 0 |
| Supabase (Postgres e Storage) | Plano gratuito, sem cartão: no limite, para ou pausa, não cobra | Poucos MB no banco; cerca de 5 MB de fotos por mês | US$ 0 |
| MongoDB Atlas, Upstash, Vercel | Plano gratuito, sem cartão | Muito abaixo dos limites | US$ 0 |
| Grafana Cloud, Sentry, PostHog | Plano gratuito, sem cartão | Abaixo dos limites, com amostragem se precisar | US$ 0 |
| GitHub Actions | Gratuito para repositório público | CI, deploy e dump semanal | US$ 0 |
| **Total** | | | **Cerca de US$ 7 a 8, com teto de US$ 10** |

**Fase 2 em diante:** as duas filas da Memória de gastos já estão na conta acima. Cada fila nova soma cerca de 130 mil requisições por mês de polling. Com 5 filas, o total fica perto de 650 mil, ainda dentro da cota.

**Fora desta conta:** os custos de IA da fase de IA (tokens por feature) têm orçamento e alerta próprios no RNT-23 e entram aqui quando houver design doc.

## Riscos de o custo sair do controle

O desenho de custo depende de duas coisas: a AWS é o único ambiente com cartão, e todo o resto fica em plano gratuito que para em vez de cobrar. Os riscos são o que quebra uma dessas duas premissas.

| Risco | Como acontece | Impacto | Mitigação |
| --- | --- | --- | --- |
| Credencial da AWS vazada | Chave de acesso no repositório público, num log ou no `.env` de um agente; alguém sobe máquinas para mineração | Alto: centenas ou milhares de dólares em horas | Nenhuma chave de longa duração: GitHub Actions entra por OIDC, e o Lightsail usa papel próprio. Conta raiz com MFA e sem chave de acesso. Usuário IAM do dia a dia com permissão mínima. Varredura de segredos ligada no GitHub. Ação do AWS Budgets em 100% que aplica uma política de negação para criar recursos |
| Credencial do Claude vazada | Quem consegue enviar uma branch muda o workflow do revisor de segurança e copia o token do environment `revisor-seguranca` | Baixo: gasta o limite do plano do mantenedor até a revogação; se o uso extra estiver ligado na conta, também cobra | Token só no environment, entregue só ao passo que revisa. PR de fork não roda. O mantenedor aprova cada execução ("Required reviewers") depois de conferir se o PR mexe em `.github/` ou `scripts/`. Se vazar, revogar o token na conta do Claude e criar outro |
| Recurso esquecido ligado | Instância, snapshot, IP fixo ou bucket criado num teste e não apagado | Médio: alguns dólares por mês, acumulando | Toda a AWS criada por infraestrutura como código (ADR 0002), sem nada criado à mão. Tag `projeto=ninho` em tudo. Revisão mensal do Cost Explorer no passo 13 (Operação) do processo |
| Loop de polling ou de retry | Consumidor sem long polling (polling curto em laço), ou mensagem envenenada que volta para a fila sem parar | Baixo a médio: estoura a cota da SQS; 1 milhão de requisições a mais custa cerca de US$ 0,40 | Long polling de 20 s obrigatório nos adaptadores. `maxReceiveCount` de 5 manda a mensagem envenenada para a DLQ. Alarme do CloudWatch no número de requisições por fila |
| Loop entre SNS e SQS | Um consumidor publica um evento que volta para a própria fila | Baixo a médio: mensagens multiplicando | Regra de desenho do ADR 0003: consumidor não republica o mesmo tipo de evento; filter policy por tipo. Teste de integração no emulador local (ADR 0005) para cada assinatura nova |
| Backups crescendo sem limite | Regra de ciclo de vida ausente ou apagada | Baixo: centavos por mês, crescendo | Regra de 8 semanas no código de infraestrutura (ADR 0004), com teste que confere a regra |
| Plano gratuito vira pago | Cartão cadastrado num terceiro, que faz upgrade automático no limite | Médio | Regra do ADR 0002: nenhum terceiro com cartão. No limite, o serviço para, o alerta de observabilidade avisa e a peça troca de plano gratuito ou de adaptador |
| Plano gratuito muda as regras | O fornecedor reduz a cota ou acaba com o plano | Médio: a peça para | Limites conferidos antes do deploy e monitorados; troca de adaptador pela porta (RNT-02); a AWS só entra se não houver outra opção gratuita, por ADR novo |
| Tráfego acima da cota do Lightsail | Download em massa de fotos ou abuso da API | Baixo para uma família | Fotos saem do Supabase, não da instância. Rate limit na API de captura. Alarme de tráfego do Lightsail |

**Alertas e limites que precisam existir antes do primeiro deploy**

- **AWS Budgets:** orçamento de US$ 10 por mês, com alertas por e-mail em 50%, 80% e 100% do gasto real e em 100% do gasto previsto para o mês.
- **Ação do AWS Budgets em 100%:** aplica uma política IAM que nega criar ou ligar recursos. O que já está rodando continua, e nada novo nasce até alguém olhar.
- **AWS Cost Anomaly Detection:** ligado, com aviso por e-mail para qualquer anomalia acima de US$ 2.
- **Alertas de cota gratuita da AWS:** ligados, com aviso quando o uso de SQS ou SNS passar de 85% da cota.
- **Alarmes no CloudWatch:** requisições por fila SQS acima de 50 mil por dia; mensagem na DLQ; tráfego do Lightsail acima de 80% da cota do plano.
- **Revisão mensal:** no passo 13 (Operação), o mantenedor olha o Cost Explorer e a lista de recursos com a tag `projeto=ninho`. Qualquer recurso sem fonte no código de infraestrutura é apagado ou entra no código.

## Como este arquivo cresce

- Os desenhos seguem a notação de implantação do C4: cada caixa externa é um nó (serviço, máquina ou ambiente), e dentro dela ficam as instâncias dos contêineres, com os nomes do nível 2 de [`arquitetura.md`](arquitetura.md). Contêiner novo entra primeiro lá.
- Cada design doc novo ganha uma seção em "Infraestrutura por módulo", com desenho e tabela detalhados, e acrescenta o módulo na coluna "Módulos que usam" do desenho global. Componente novo só entra no desenho global se nenhum dos existentes servir. Isso faz parte do passo 7 do [processo](processos.md).
- Cada ADR que muda onde uma peça roda atualiza este arquivo no mesmo PR.
- Uma peça nova só entra se tiver fonte (design doc ou ADR). Se não tiver, falta uma decisão, e ela vira ADR antes.
- Ao acrescentar filas SQS, refaça a conta da cota de polling do ADR 0002.
