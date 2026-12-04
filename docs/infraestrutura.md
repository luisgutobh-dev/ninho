# Infraestrutura do Ninho

03/12/2026 · Versão 0.1, com a Memória de gastos

Um desenho único de onde roda cada peça do Ninho, montado a partir dos design docs dos módulos e dos ADRs. Este arquivo não decide nada: ele junta o que os design docs e os ADRs já decidiram. Quando os dois divergirem, valem o ADR e o design doc, e este arquivo é corrigido.

**Módulos cobertos**

| Módulo | Design doc | Neste desenho |
| --- | --- | --- |
| Memória de gastos | [memoria-de-gastos-design-doc.md](design/memoria-de-gastos-design-doc.md) | Sim |
| Rotina | Ainda não tem | Entra quando o design doc existir |
| Agenda e lembretes | Ainda não tem | Entra quando o design doc existir |
| Consumo | Ainda não tem | Entra quando o design doc existir |
| Despensa | Ainda não tem | Entra quando o design doc existir |

As peças compartilhadas (Identidade, Notificações, observabilidade, CI/CD, backup) aparecem desde já, porque a Memória de gastos depende delas.

**Fontes:** [ADR 0002](adr/0002-hospedagem-e-infraestrutura.md) (hospedagem e mensageria), [ADR 0003](adr/0003-notificacoes-recebe-so-comandos.md) (Notificações recebe só comandos), [ADR 0004](adr/0004-backups-no-s3.md) (backups no S3) [ADR 0005](adr/0005-ambiente-local-espelha-a-nuvem.md) (ambiente local), [ADR 0006](adr/0006-mvp-roda-no-pc-de-casa-antes-da-nuvem.md) (MVP no PC de casa) e a D4 do design doc da Memória de gastos (fotos no Supabase Storage).

## Desenho global

Cada componente aparece uma vez só, mesmo que vários módulos o usem. Os detalhes (filas, tópicos, buckets, coleções, fases) ficam na seção de cada módulo, em "Infraestrutura por módulo".

```mermaid
flowchart LR
  USU[Família]
  CEL[App de captura<br/>Android]
  PWA[PWA<br/>Vercel]

  subgraph AWS["AWS · único ambiente pago"]
    subgraph LS["Lightsail"]
      MONO[Monólito NestJS]
      NOTIF[Notificações]
    end
    SNS[[SNS]]
    SQS[[SQS + DLQ]]
    S3[(S3 · backups)]
  end

  subgraph SUPA["Supabase"]
    PG[(Postgres)]
    ST[(Storage)]
  end

  ATLAS[(MongoDB Atlas)]
  UPS[(Upstash Redis)]
  GHA[GitHub Actions]
  OBS[Observabilidade<br/>Grafana Cloud · Sentry · PostHog]

  USU --> PWA
  USU --> CEL
  PWA --> MONO
  PWA --> ST
  CEL --> MONO
  MONO --> PG
  MONO --> ATLAS
  MONO --> UPS
  MONO --> SNS
  SNS --> SQS
  MONO --> SQS
  SQS --> MONO
  SQS --> NOTIF
  NOTIF --> PWA
  GHA --> LS
  GHA --> S3
  MONO -.-> OBS
  PWA -.-> OBS
```

### Componentes

| Componente | Ambiente | Papel | Módulos que usam |
| --- | --- | --- | --- |
| PWA | Vercel (grátis) | Telas, banco local e fila de envio offline | Memória de gastos |
| App de captura | Celular Android, fora da loja | Lê notificações de compra e envia à API | Memória de gastos |
| Monólito NestJS | AWS Lightsail (pago) | Um módulo por bounded context, outbox, jobs | Memória de gastos |
| Notificações | AWS Lightsail (módulo do monólito, depois container Go) | Entrega de avisos por Web Push e e-mail | Memória de gastos |
| SNS | AWS (cota grátis) | Eventos públicos entre contextos | Memória de gastos |
| SQS + DLQ | AWS (cota grátis) | Uma fila por consumidor e comandos para Notificações | Memória de gastos |
| S3 | AWS (pago, centavos) | Backups criptografados | Todos |
| Postgres | Supabase (grátis) | Banco transacional e outbox | Memória de gastos |
| Storage | Supabase (grátis) | Arquivos dos usuários (fotos) | Memória de gastos |
| MongoDB Atlas | Grátis | Documentos com expiração | Memória de gastos |
| Upstash Redis | Grátis | Cache, placar e rate limit | Memória de gastos |
| GitHub Actions | Grátis | CI, deploy e dump semanal | Todos |
| Observabilidade | Grafana Cloud, Sentry, PostHog (grátis) | Traces, métricas, erros e eventos de produto | Todos |
| Ambiente local | CLI do Supabase e Docker Compose com perfis; detalhe em "Ambiente local" | Desenvolvimento e testes de integração | Todos |

A coluna "Módulos que usam" cresce a cada design doc novo. Um componente novo só entra no desenho global se nenhum dos que já existem servir.

## Infraestrutura por módulo

### Memória de gastos

Fonte: [design doc da Memória de gastos](design/memoria-de-gastos-design-doc.md).

#### Desenho

```mermaid
flowchart LR
  subgraph USU["Família"]
    RESP[Responsáveis]
    CEL[Celular Android<br/>app de captura · fase 2]
  end

  subgraph VERCEL["Vercel · grátis"]
    PWA[PWA React]
  end

  subgraph AWS["AWS · único ambiente pago, até US$ 10/mês"]
    subgraph LS["Lightsail 1 GB · ~US$ 7/mês"]
      MONO["Monólito NestJS<br/>módulo conciliacao<br/>relay da outbox · jobs"]
      NOTIF["Notificações<br/>módulo do monólito; container Go depois da extração"]
    end
    SNS[["SNS · tópico ninho-conciliacao<br/>fase 2"]]
    SQSC[["SQS · conciliacao-compras + DLQ<br/>fase 2"]]
    SQSN[["SQS · notificacoes-entregas + DLQ<br/>fase 2"]]
    S3[("S3 · backups criptografados<br/>8 semanas")]
  end

  subgraph SUPA["Supabase · grátis"]
    PG[("Postgres<br/>anotações, meios de pagamento,<br/>fechamentos, outbox, auditoria")]
    ST[("Storage · bucket privado cupons<br/>fotos por 30 dias")]
  end

  ATLAS[("MongoDB Atlas · grátis<br/>texto bruto das notificações, TTL 90 dias · fase 2")]
  UPS[("Upstash Redis · grátis<br/>rate limit da captura · fase 2")]
  GHA[GitHub Actions<br/>CI, deploy, dump semanal]
  OBS[Grafana Cloud · Sentry · PostHog<br/>grátis]

  RESP --> PWA
  RESP -.-> CEL
  PWA -- REST --> MONO
  PWA -- URL assinada --> ST
  CEL -- compras capturadas --> MONO
  MONO --> PG
  MONO --> ATLAS
  MONO --> UPS
  MONO -- outbox: CompraCapturada --> SNS
  SNS --> SQSC
  SQSC --> MONO
  MONO -- outbox: EnviarAviso --> SQSN
  SQSN --> NOTIF
  NOTIF -- Web Push --> PWA
  GHA -- deploy --> LS
  GHA -- dump semanal, OIDC --> S3
  PG -.-> GHA
  MONO -.-> OBS
  PWA -.-> OBS
```

Linhas tracejadas são leitura ou telemetria. O que diz "fase 2" entra com a captura automática; o MVP usa só PWA, monólito, Postgres e Storage.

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

### Rotina, Agenda e lembretes, Consumo e Despensa

Entram aqui, cada um com a sua seção, quando tiverem design doc.

## Ambiente local

Fonte: [ADR 0005](adr/0005-ambiente-local-espelha-a-nuvem.md). As mesmas peças da nuvem rodam em Docker na máquina do mantenedor, e só a configuração muda (endpoints, chaves e flags no `.env`). O adaptador é o mesmo de produção.

```mermaid
flowchart LR
  DEV[Navegador<br/>localhost]

  subgraph HOST["Máquina do mantenedor · Windows + WSL 2"]
    PWA[PWA<br/>Vite dev server]
    MONO[Monólito NestJS<br/>npm start:dev ou imagem do Lightsail]

    subgraph SUPA["CLI do Supabase · supabase start"]
      PG[(Postgres)]
      ST[(Storage · bucket cupons)]
      AUTH[Auth · se o ADR do login escolher]
    end

    subgraph COMPOSE["Docker Compose · perfis"]
      OBS[otel-lgtm<br/>perfil obs]
      FLOCI[[Floci · SNS e SQS<br/>perfil fase2]]
      MONGO[(MongoDB<br/>perfil fase2)]
      REDIS[(Redis<br/>perfil fase2)]
      MAIL[Mailpit<br/>perfil fase2]
    end
  end

  DEV --> PWA
  PWA --> MONO
  PWA -- URL assinada --> ST
  MONO --> PG
  MONO --> ST
  MONO -.-> OBS
  MONO -.-> FLOCI
  MONO -.-> MONGO
  MONO -.-> REDIS
  MONO -.-> MAIL
```

| Peça na nuvem | Local | Fase |
| --- | --- | --- |
| Postgres e Storage (Supabase) | CLI do Supabase, mesmas imagens | MVP |
| Monólito (Lightsail) | Processo no host; a mesma imagem Docker no perfil `app` | MVP |
| PWA (Vercel) | Vite em `localhost` (service worker e Web Push funcionam sem HTTPS) | MVP |
| Grafana Cloud | `grafana/otel-lgtm`, perfil `obs` | MVP, opcional |
| Sentry e PostHog | Desligados (sem DSN nem chave) | MVP |
| SNS e SQS | Floci, perfil `fase2` (spike antes) | Fase 2 |
| MongoDB Atlas, Upstash Redis | Imagens `mongo` e `redis`, perfil `fase2` | Fase 2 |
| E-mail | Mailpit, perfil `fase2` | Fase 2 |
| S3 de backups | Não roda localmente | |

Custo: US$ 0. Nenhuma ferramenta local exige conta paga ou token.

### Perfil casa: a família usa o MVP no PC antes da nuvem

Fonte: [ADR 0006](adr/0006-mvp-roda-no-pc-de-casa-antes-da-nuvem.md). Uma segunda pilha, separada da de desenvolvimento, com os dados reais da família, até a mudança para a nuvem.

```mermaid
flowchart LR
  subgraph TS["Rede privada Tailscale · grátis"]
    CEL[Celulares dos responsáveis<br/>Chrome + Tailscale]
    subgraph PC["PC do mantenedor · Windows + WSL 2"]
      SERVE[tailscale serve<br/>HTTPS *.ts.net]
      CADDY[Caddy<br/>build do PWA]
      MONO[Monólito<br/>imagem do Lightsail]
      subgraph SUPA["CLI do Supabase · ninho-casa"]
        PG[(Postgres)]
        ST[(Storage · cupons)]
      end
      BK[Backup diário<br/>Agendador de Tarefas]
    end
  end
  OD[(OneDrive<br/>dumps criptografados, 8 semanas)]

  CEL --> SERVE
  SERVE --> CADDY
  SERVE --> MONO
  SERVE -- URL assinada --> ST
  MONO --> PG
  MONO --> ST
  BK --> PG
  BK --> ST
  BK --> OD
```

| Peça | No PC, perfil casa | Custo |
| --- | --- | --- |
| Postgres, Storage, Auth | Segunda pilha da CLI do Supabase (`ninho-casa`), sem reset | US$ 0 |
| Monólito | Imagem do Lightsail, `restart: unless-stopped` | US$ 0 |
| PWA | Build do Vite servido pelo Caddy | US$ 0 |
| Entrada HTTPS | Tailscale Personal (`tailscale serve`), só os responsáveis | US$ 0 |
| Backup | Dump diário criptografado numa pasta do OneDrive, 8 semanas | US$ 0 |
| Fase 2 | Não roda na casa; começa na nuvem | |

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
| Recurso esquecido ligado | Instância, snapshot, IP fixo ou bucket criado num teste e não apagado | Médio: alguns dólares por mês, acumulando | Toda a AWS criada por infraestrutura como código (ADR 0002), sem nada criado à mão. Tag `projeto=ninho` em tudo. Revisão mensal do Cost Explorer no passo 14 (Operação) do processo |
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
- **Revisão mensal:** no passo 14 (Operação), o mantenedor olha o Cost Explorer e a lista de recursos com a tag `projeto=ninho`. Qualquer recurso sem fonte no código de infraestrutura é apagado ou entra no código.

## Como este arquivo cresce

- Cada design doc novo ganha uma seção em "Infraestrutura por módulo", com desenho e tabela detalhados, e acrescenta o módulo na coluna "Módulos que usam" do desenho global. Componente novo só entra no desenho global se nenhum dos existentes servir. Isso faz parte do passo 7 do [processo](processos.md).
- Cada ADR que muda onde uma peça roda atualiza este arquivo no mesmo PR.
- Uma peça nova só entra se tiver fonte (design doc ou ADR). Se não tiver, falta uma decisão, e ela vira ADR antes.
- Ao acrescentar filas SQS, refaça a conta da cota de polling do ADR 0002.
